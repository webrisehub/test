import type { Request, Response } from "express";
import express from "express";
import path from "node:path";
import { Database } from "bun:sqlite";
import { MonitoringSystem } from "./src/monitoring.ts";
import { AnomalyDetector } from "./src/anomaly-detector.ts";
import { HealingEngine } from "./src/healing-engine.ts";
import { DatabaseManager } from "./src/database.ts";
import { ServiceSimulator } from "./src/service-simulator.ts";

const app = express();
const PORT = 3000;

// Initialize components
const db = new Database(":memory:");
const dbManager = new DatabaseManager(db);
const serviceSimulator = new ServiceSimulator();
const monitoring = new MonitoringSystem(serviceSimulator);
const detector = new AnomalyDetector();
const healingEngine = new HealingEngine(serviceSimulator, dbManager);

// Middleware
app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize database schema
dbManager.initializeDatabase();

// API Routes

// Health check endpoint
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

// Get current system metrics
app.get("/api/metrics", async (_req: Request, res: Response) => {
  try {
    const metrics = await monitoring.gatherMetrics();
    res.json(metrics);
  } catch (error) {
    res.status(500).json({ error: "Failed to gather metrics" });
  }
});

// Get all services status
app.get("/api/services", (_req: Request, res: Response) => {
  try {
    const services = serviceSimulator.getServicesStatus();
    res.json(services);
  } catch (error) {
    res.status(500).json({ error: "Failed to get services status" });
  }
});

// Get alerts history
app.get("/api/alerts", (_req: Request, res: Response) => {
  try {
    const alerts = dbManager.getAlerts(100);
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: "Failed to get alerts" });
  }
});

// Get repair history
app.get("/api/repairs", (_req: Request, res: Response) => {
  try {
    const repairs = dbManager.getRepairs(100);
    res.json(repairs);
  } catch (error) {
    res.status(500).json({ error: "Failed to get repairs" });
  }
});

// Get audit report
app.get("/api/audit-report", (_req: Request, res: Response) => {
  try {
    const report = dbManager.generateAuditReport();
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: "Failed to generate audit report" });
  }
});

// Get dashboard data
app.get("/api/dashboard", async (_req: Request, res: Response) => {
  try {
    const metrics = await monitoring.gatherMetrics();
    const services = serviceSimulator.getServicesStatus();
    const alerts = dbManager.getAlerts(20);
    const repairs = dbManager.getRepairs(10);
    const report = dbManager.generateAuditReport();

    res.json({
      metrics,
      services,
      alerts,
      repairs,
      report,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to get dashboard data" });
  }
});

// Manual repair trigger
app.post("/api/repair/:serviceId", (req: Request, res: Response) => {
  try {
    const { serviceId } = req.params;
    const result = healingEngine.repairService(serviceId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "Failed to repair service" });
  }
});

// Serve main dashboard
app.get("/", (_req: Request, res: Response) => {
  res.sendFile(path.join(import.meta.dir, "public", "index.html"));
});

// Start monitoring and healing loops
function startAutomatedHealing() {
  // Check for anomalies every 5 seconds
  setInterval(async () => {
    try {
      const metrics = await monitoring.gatherMetrics();

      // Detect anomalies
      const anomalies = detector.detectAnomalies(metrics);

      // Log anomalies as alerts
      for (const anomaly of anomalies) {
        dbManager.logAlert({
          severity: anomaly.severity,
          service: anomaly.service,
          message: anomaly.message,
          metric: anomaly.metric,
          value: anomaly.value,
        });
      }

      // Trigger healing for critical issues
      for (const anomaly of anomalies) {
        if (
          anomaly.severity === "critical" ||
          anomaly.severity === "high"
        ) {
          const result = healingEngine.repairService(anomaly.service);
          dbManager.logRepair({
            serviceId: anomaly.service,
            action: result.action,
            success: result.success,
            issue: anomaly.message,
          });
        }
      }
    } catch (error) {
      console.error("Error in automated healing loop:", error);
    }
  }, 5000);

  // Generate hourly reports
  setInterval(() => {
    try {
      const report = dbManager.generateAuditReport();
      console.log("📊 Hourly Audit Report:", report);
    } catch (error) {
      console.error("Error generating report:", error);
    }
  }, 3600000); // Every hour
}

app.listen(PORT, () => {
  console.log(`🚀 Self-Healing Infrastructure Manager running on http://localhost:${PORT}`);
  console.log("📊 Dashboard available at http://localhost:3000");
  console.log("🔄 Starting automated monitoring and healing...");
  startAutomatedHealing();
});
