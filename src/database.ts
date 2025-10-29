// Database manager for logging alerts and repair actions
import type { Database } from "bun:sqlite";

export interface Alert {
  id?: number;
  timestamp: string;
  severity: string;
  service: string;
  message: string;
  metric: string;
  value: number;
}

export interface Repair {
  id?: number;
  timestamp: string;
  serviceId: string;
  action: string;
  success: boolean;
  issue: string;
}

export interface AuditReport {
  generatedAt: string;
  uptimePercent: number;
  totalAlerts: number;
  criticalAlerts: number;
  repairsSummary: {
    total: number;
    successful: number;
    failed: number;
  };
  serviceMetrics: {
    totalServices: number;
    averageUptime: number;
  };
  performanceMetrics: {
    averageRepairTime: number;
    repairSuccessRate: number;
    meanTimeToRecovery: number;
  };
}

export class DatabaseManager {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  public initializeDatabase() {
    // Create alerts table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        severity TEXT NOT NULL,
        service TEXT NOT NULL,
        message TEXT NOT NULL,
        metric TEXT NOT NULL,
        value REAL NOT NULL
      )
    `);

    // Create repairs table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS repairs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        serviceId TEXT NOT NULL,
        action TEXT NOT NULL,
        success INTEGER NOT NULL,
        issue TEXT NOT NULL
      )
    `);

    // Create service uptime tracking table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS service_uptime (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        service TEXT NOT NULL,
        uptime_seconds INTEGER NOT NULL,
        timestamp TEXT NOT NULL
      )
    `);
  }

  public logAlert(alert: Omit<Alert, "id" | "timestamp">) {
    const timestamp = new Date().toISOString();

    const stmt = this.db.prepare(`
      INSERT INTO alerts (timestamp, severity, service, message, metric, value)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      timestamp,
      alert.severity,
      alert.service,
      alert.message,
      alert.metric,
      alert.value
    );
  }

  public logRepair(repair: Omit<Repair, "id" | "timestamp">) {
    const timestamp = new Date().toISOString();

    const stmt = this.db.prepare(`
      INSERT INTO repairs (timestamp, serviceId, action, success, issue)
      VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(
      timestamp,
      repair.serviceId,
      repair.action,
      repair.success ? 1 : 0,
      repair.issue
    );
  }

  public getAlerts(limit = 100): Alert[] {
    const stmt = this.db.prepare(`
      SELECT id, timestamp, severity, service, message, metric, value
      FROM alerts
      ORDER BY timestamp DESC
      LIMIT ?
    `);

    const results = stmt.all(limit) as unknown as Array<Alert>;
    return results.reverse();
  }

  public getRepairs(limit = 100): Repair[] {
    const stmt = this.db.prepare(`
      SELECT id, timestamp, serviceId, action, success, issue
      FROM repairs
      ORDER BY timestamp DESC
      LIMIT ?
    `);

    const results = stmt.all(limit) as unknown as Array<Record<string, unknown>>;
    return results.map((r) => ({
      id: r.id as number,
      timestamp: r.timestamp as string,
      serviceId: r.serviceId as string,
      action: r.action as string,
      success: Boolean(r.success),
      issue: r.issue as string,
    })).reverse();
  }

  public getAlertsBySeverity(severity: string): Alert[] {
    const stmt = this.db.prepare(`
      SELECT id, timestamp, severity, service, message, metric, value
      FROM alerts
      WHERE severity = ?
      ORDER BY timestamp DESC
      LIMIT 100
    `);

    return stmt.all(severity) as Alert[];
  }

  public getRepairsByService(serviceId: string): Repair[] {
    const stmt = this.db.prepare(`
      SELECT id, timestamp, serviceId, action, success, issue
      FROM repairs
      WHERE serviceId = ?
      ORDER BY timestamp DESC
      LIMIT 100
    `);

    const results = stmt.all(serviceId) as unknown as Array<Record<string, unknown>>;
    return results.map((r) => ({
      id: r.id as number,
      timestamp: r.timestamp as string,
      serviceId: r.serviceId as string,
      action: r.action as string,
      success: Boolean(r.success),
      issue: r.issue as string,
    }));
  }

  public generateAuditReport(): AuditReport {
    // Get total alerts
    const alertsResult = this.db
      .prepare("SELECT COUNT(*) as count FROM alerts")
      .get() as { count: number };
    const totalAlerts = alertsResult.count;

    // Get critical alerts
    const criticalResult = this.db
      .prepare(
        "SELECT COUNT(*) as count FROM alerts WHERE severity IN ('critical', 'high')"
      )
      .get() as { count: number };
    const criticalAlerts = criticalResult.count;

    // Get repair statistics
    const repairsResult = this.db
      .prepare("SELECT COUNT(*) as total, SUM(success) as successful FROM repairs")
      .get() as { total: number; successful: number };
    const totalRepairs = repairsResult.total || 0;
    const successfulRepairs = repairsResult.successful || 0;
    const failedRepairs = totalRepairs - successfulRepairs;

    // Get average repair time
    const repairTimeResult = this.db
      .prepare(`
        SELECT
          AVG(CAST((julianday(repairs.timestamp) -
                   (SELECT julianday(MAX(alerts.timestamp))
                    FROM alerts
                    WHERE alerts.service = repairs.serviceId
                    LIMIT 1)) * 86400000 AS REAL)) as avg_time
        FROM repairs
      `)
      .get() as { avg_time: number | null };
    const avgRepairTime = repairTimeResult.avg_time || 0;

    // Calculate uptime percentage
    const downAlertsResult = this.db
      .prepare(
        "SELECT COUNT(*) as count FROM alerts WHERE metric = 'status' AND message LIKE '%down%'"
      )
      .get() as { count: number };
    const downAlerts = downAlertsResult.count;
    const uptimePercent = Math.max(0, 100 - (downAlerts / Math.max(totalAlerts, 1)) * 100);

    // Repair success rate
    const repairSuccessRate =
      totalRepairs > 0 ? (successfulRepairs / totalRepairs) * 100 : 100;

    // Mean time to recovery (simplified)
    const meanTimeToRecovery = avgRepairTime > 0 ? avgRepairTime : 5000;

    return {
      generatedAt: new Date().toISOString(),
      uptimePercent,
      totalAlerts,
      criticalAlerts,
      repairsSummary: {
        total: totalRepairs,
        successful: successfulRepairs,
        failed: failedRepairs,
      },
      serviceMetrics: {
        totalServices: 6,
        averageUptime: uptimePercent,
      },
      performanceMetrics: {
        averageRepairTime: avgRepairTime,
        repairSuccessRate,
        meanTimeToRecovery,
      },
    };
  }

  public clearOldData(daysToKeep = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    const isoDate = cutoffDate.toISOString();

    const alertsStmt = this.db.prepare(
      "DELETE FROM alerts WHERE timestamp < ?"
    );
    const repairsStmt = this.db.prepare(
      "DELETE FROM repairs WHERE timestamp < ?"
    );

    alertsStmt.run(isoDate);
    repairsStmt.run(isoDate);
  }
}
