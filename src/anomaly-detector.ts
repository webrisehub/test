// Lightweight AI anomaly detection using statistical analysis
import type { SystemMetrics } from "./monitoring.ts";

export interface Anomaly {
  service: string;
  metric: string;
  value: number;
  threshold: number;
  severity: "low" | "medium" | "high" | "critical";
  message: string;
  timestamp: string;
}

export class AnomalyDetector {
  // Thresholds for anomaly detection
  private readonly CPU_WARNING = 70;
  private readonly CPU_CRITICAL = 90;
  private readonly MEMORY_WARNING = 1000; // MB
  private readonly MEMORY_CRITICAL = 1500; // MB
  private readonly ERROR_RATE_WARNING = 10; // %
  private readonly ERROR_RATE_CRITICAL = 25; // %
  private readonly RESPONSE_TIME_WARNING = 500; // ms
  private readonly RESPONSE_TIME_CRITICAL = 1000; // ms
  private readonly SERVICE_DOWN_THRESHOLD = 1; // Any service down is critical

  private metricsHistory: SystemMetrics[] = [];
  private baselineMetrics: Partial<SystemMetrics> | null = null;

  public detectAnomalies(metrics: SystemMetrics): Anomaly[] {
    const anomalies: Anomaly[] = [];

    // Store metrics for baseline calculation
    this.metricsHistory.push(metrics);
    if (this.metricsHistory.length > 100) {
      this.metricsHistory.shift();
    }

    // Calculate baseline if not done
    if (!this.baselineMetrics && this.metricsHistory.length >= 10) {
      this.calculateBaseline();
    }

    // Check system-level metrics
    if (metrics.cpuUsagePercent > this.CPU_CRITICAL) {
      anomalies.push({
        service: "system",
        metric: "cpu",
        value: metrics.cpuUsagePercent,
        threshold: this.CPU_CRITICAL,
        severity: "critical",
        message: `Critical CPU usage: ${metrics.cpuUsagePercent.toFixed(2)}%`,
        timestamp: metrics.timestamp,
      });
    } else if (metrics.cpuUsagePercent > this.CPU_WARNING) {
      anomalies.push({
        service: "system",
        metric: "cpu",
        value: metrics.cpuUsagePercent,
        threshold: this.CPU_WARNING,
        severity: "high",
        message: `High CPU usage: ${metrics.cpuUsagePercent.toFixed(2)}%`,
        timestamp: metrics.timestamp,
      });
    }

    if (metrics.memoryUsageMb > this.MEMORY_CRITICAL) {
      anomalies.push({
        service: "system",
        metric: "memory",
        value: metrics.memoryUsageMb,
        threshold: this.MEMORY_CRITICAL,
        severity: "critical",
        message: `Critical memory usage: ${metrics.memoryUsageMb.toFixed(2)}MB`,
        timestamp: metrics.timestamp,
      });
    } else if (metrics.memoryUsageMb > this.MEMORY_WARNING) {
      anomalies.push({
        service: "system",
        metric: "memory",
        value: metrics.memoryUsageMb,
        threshold: this.MEMORY_WARNING,
        severity: "high",
        message: `High memory usage: ${metrics.memoryUsageMb.toFixed(2)}MB`,
        timestamp: metrics.timestamp,
      });
    }

    if (metrics.systemErrorRate > this.ERROR_RATE_CRITICAL) {
      anomalies.push({
        service: "system",
        metric: "error_rate",
        value: metrics.systemErrorRate,
        threshold: this.ERROR_RATE_CRITICAL,
        severity: "critical",
        message: `Critical error rate: ${metrics.systemErrorRate.toFixed(2)}%`,
        timestamp: metrics.timestamp,
      });
    } else if (metrics.systemErrorRate > this.ERROR_RATE_WARNING) {
      anomalies.push({
        service: "system",
        metric: "error_rate",
        value: metrics.systemErrorRate,
        threshold: this.ERROR_RATE_WARNING,
        severity: "high",
        message: `High error rate: ${metrics.systemErrorRate.toFixed(2)}%`,
        timestamp: metrics.timestamp,
      });
    }

    if (metrics.averageResponseTimeMs > this.RESPONSE_TIME_CRITICAL) {
      anomalies.push({
        service: "system",
        metric: "response_time",
        value: metrics.averageResponseTimeMs,
        threshold: this.RESPONSE_TIME_CRITICAL,
        severity: "high",
        message: `High response time: ${metrics.averageResponseTimeMs.toFixed(2)}ms`,
        timestamp: metrics.timestamp,
      });
    }

    // Check service-level metrics
    for (const service of metrics.services) {
      if (service.status === "down") {
        anomalies.push({
          service: service.serviceId,
          metric: "status",
          value: 0,
          threshold: 1,
          severity: "critical",
          message: `Service ${service.name} is down`,
          timestamp: metrics.timestamp,
        });
      } else if (service.status === "degraded") {
        anomalies.push({
          service: service.serviceId,
          metric: "status",
          value: 0.5,
          threshold: 1,
          severity: "high",
          message: `Service ${service.name} is degraded`,
          timestamp: metrics.timestamp,
        });
      }

      if (service.cpuUsagePercent > this.CPU_CRITICAL) {
        anomalies.push({
          service: service.serviceId,
          metric: "cpu",
          value: service.cpuUsagePercent,
          threshold: this.CPU_CRITICAL,
          severity: "critical",
          message: `Critical CPU in ${service.name}: ${service.cpuUsagePercent.toFixed(2)}%`,
          timestamp: metrics.timestamp,
        });
      }

      if (service.memoryUsageMb > this.MEMORY_CRITICAL) {
        anomalies.push({
          service: service.serviceId,
          metric: "memory",
          value: service.memoryUsageMb,
          threshold: this.MEMORY_CRITICAL,
          severity: "critical",
          message: `Critical memory in ${service.name}: ${service.memoryUsageMb.toFixed(2)}MB`,
          timestamp: metrics.timestamp,
        });
      }

      if (service.errorRate > this.ERROR_RATE_CRITICAL) {
        anomalies.push({
          service: service.serviceId,
          metric: "error_rate",
          value: service.errorRate,
          threshold: this.ERROR_RATE_CRITICAL,
          severity: "critical",
          message: `Critical error rate in ${service.name}: ${service.errorRate.toFixed(2)}%`,
          timestamp: metrics.timestamp,
        });
      }
    }

    // Remove duplicates
    return Array.from(
      new Map(anomalies.map((a) => [
        `${a.service}-${a.metric}`,
        a,
      ])).values()
    );
  }

  private calculateBaseline() {
    const avgCpu =
      this.metricsHistory.reduce((sum, m) => sum + m.cpuUsagePercent, 0) /
      this.metricsHistory.length;
    const avgMemory =
      this.metricsHistory.reduce((sum, m) => sum + m.memoryUsageMb, 0) /
      this.metricsHistory.length;
    const avgErrorRate =
      this.metricsHistory.reduce((sum, m) => sum + m.systemErrorRate, 0) /
      this.metricsHistory.length;

    this.baselineMetrics = {
      cpuUsagePercent: avgCpu,
      memoryUsageMb: avgMemory,
      systemErrorRate: avgErrorRate,
    };
  }

  public getBaselineMetrics(): Partial<SystemMetrics> | null {
    return this.baselineMetrics;
  }

  public reset() {
    this.metricsHistory = [];
    this.baselineMetrics = null;
  }
}
