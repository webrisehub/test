// Monitoring system for collecting and aggregating metrics
import type { ServiceSimulator, ServiceMetrics } from "./service-simulator.ts";

export interface SystemMetrics {
  timestamp: string;
  cpuUsagePercent: number;
  memoryUsageMb: number;
  totalServices: number;
  healthyServices: number;
  degradedServices: number;
  downServices: number;
  averageResponseTimeMs: number;
  totalRequestsPerSecond: number;
  systemErrorRate: number;
  services: ServiceMetrics[];
}

export class MonitoringSystem {
  private serviceSimulator: ServiceSimulator;
  private metricsHistory: SystemMetrics[] = [];

  constructor(serviceSimulator: ServiceSimulator) {
    this.serviceSimulator = serviceSimulator;
  }

  public async gatherMetrics(): Promise<SystemMetrics> {
    const services = this.serviceSimulator.getServicesStatus();

    const cpuUsagePercent =
      services.reduce((sum, s) => sum + s.cpuUsagePercent, 0) / services.length;
    const memoryUsageMb =
      services.reduce((sum, s) => sum + s.memoryUsageMb, 0) / services.length;
    const averageResponseTimeMs =
      services.reduce((sum, s) => sum + s.responseTimeMs, 0) / services.length;
    const totalRequestsPerSecond = services.reduce(
      (sum, s) => sum + s.requestsPerSecond,
      0
    );
    const systemErrorRate =
      services.reduce((sum, s) => sum + s.errorRate, 0) / services.length;

    const healthyServices = services.filter(
      (s) => s.status === "healthy"
    ).length;
    const degradedServices = services.filter(
      (s) => s.status === "degraded"
    ).length;
    const downServices = services.filter((s) => s.status === "down").length;

    const metrics: SystemMetrics = {
      timestamp: new Date().toISOString(),
      cpuUsagePercent,
      memoryUsageMb,
      totalServices: services.length,
      healthyServices,
      degradedServices,
      downServices,
      averageResponseTimeMs,
      totalRequestsPerSecond,
      systemErrorRate,
      services,
    };

    // Keep last 1000 metrics
    this.metricsHistory.push(metrics);
    if (this.metricsHistory.length > 1000) {
      this.metricsHistory.shift();
    }

    return metrics;
  }

  public getMetricsHistory(limit = 100): SystemMetrics[] {
    return this.metricsHistory.slice(-limit);
  }

  public getAverageMetrics(timeWindowMs = 300000): Partial<SystemMetrics> {
    const now = Date.now();
    const recentMetrics = this.metricsHistory.filter((m) => {
      const metricTime = new Date(m.timestamp).getTime();
      return now - metricTime <= timeWindowMs;
    });

    if (recentMetrics.length === 0) {
      return {};
    }

    return {
      cpuUsagePercent:
        recentMetrics.reduce((sum, m) => sum + m.cpuUsagePercent, 0) /
        recentMetrics.length,
      memoryUsageMb:
        recentMetrics.reduce((sum, m) => sum + m.memoryUsageMb, 0) /
        recentMetrics.length,
      averageResponseTimeMs:
        recentMetrics.reduce((sum, m) => sum + m.averageResponseTimeMs, 0) /
        recentMetrics.length,
      systemErrorRate:
        recentMetrics.reduce((sum, m) => sum + m.systemErrorRate, 0) /
        recentMetrics.length,
    };
  }
}
