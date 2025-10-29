// Simulates containerized microservices with various metrics
export interface ServiceMetrics {
  serviceId: string;
  name: string;
  status: "healthy" | "degraded" | "down";
  memoryUsageMb: number;
  cpuUsagePercent: number;
  responseTimeMs: number;
  requestsPerSecond: number;
  errorRate: number;
  uptime: number; // in seconds
  lastRestart?: Date;
}

export class ServiceSimulator {
  private services: Map<string, ServiceMetrics> = new Map();
  private simulationState: Map<string, number> = new Map();

  constructor() {
    this.initializeServices();
  }

  private initializeServices() {
    const serviceNames = [
      "api-gateway",
      "auth-service",
      "user-service",
      "payment-service",
      "notification-service",
      "database-service",
    ];

    for (const name of serviceNames) {
      const service: ServiceMetrics = {
        serviceId: name,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        status: "healthy",
        memoryUsageMb: Math.random() * 500 + 100,
        cpuUsagePercent: Math.random() * 50,
        responseTimeMs: Math.random() * 200 + 50,
        requestsPerSecond: Math.random() * 1000 + 100,
        errorRate: Math.random() * 2,
        uptime: Math.floor(Date.now() / 1000),
      };
      this.services.set(name, service);
      this.simulationState.set(name, 0);
    }
  }

  public simulateMetrics() {
    // Simulate various failure scenarios
    for (const [serviceId, service] of this.services.entries()) {
      const state = this.simulationState.get(serviceId) || 0;

      // Randomly introduce anomalies
      const anomalyChance = Math.random();

      if (anomalyChance < 0.05) {
        // Memory leak
        service.memoryUsageMb = Math.min(service.memoryUsageMb + 150, 2000);
      } else if (anomalyChance < 0.08) {
        // CPU spike
        service.cpuUsagePercent = Math.min(service.cpuUsagePercent + 45, 100);
      } else if (anomalyChance < 0.10) {
        // Service down
        service.status = "down";
        service.errorRate = 100;
      } else if (anomalyChance < 0.15) {
        // Increased error rate
        service.errorRate = Math.min(service.errorRate + 5, 50);
        service.status = "degraded";
      } else {
        // Normal state - recovery
        service.memoryUsageMb = Math.max(
          service.memoryUsageMb - 20,
          Math.random() * 500 + 100
        );
        service.cpuUsagePercent = Math.max(
          service.cpuUsagePercent - 10,
          Math.random() * 50
        );
        service.errorRate = Math.max(service.errorRate - 1, Math.random() * 2);

        if (service.errorRate < 5 && service.memoryUsageMb < 1000) {
          service.status = "healthy";
        }
      }

      // Simulate response time variations
      service.responseTimeMs = Math.random() * 300 + 50;

      // Simulate request rate
      service.requestsPerSecond = Math.random() * 1500 + 100;

      // Update uptime
      service.uptime = Math.floor(Date.now() / 1000);
    }
  }

  public getServicesStatus(): ServiceMetrics[] {
    this.simulateMetrics();
    return Array.from(this.services.values());
  }

  public getServiceStatus(serviceId: string): ServiceMetrics | undefined {
    return this.services.get(serviceId);
  }

  public restartService(serviceId: string): boolean {
    const service = this.services.get(serviceId);
    if (!service) return false;

    service.status = "healthy";
    service.memoryUsageMb = Math.random() * 500 + 100;
    service.cpuUsagePercent = Math.random() * 50;
    service.errorRate = Math.random() * 1;
    service.responseTimeMs = Math.random() * 150 + 50;
    service.lastRestart = new Date();

    return true;
  }

  public clearMemoryCache(serviceId: string): boolean {
    const service = this.services.get(serviceId);
    if (!service) return false;

    service.memoryUsageMb = Math.random() * 300 + 50;
    return true;
  }

  public scaleUpService(serviceId: string): boolean {
    const service = this.services.get(serviceId);
    if (!service) return false;

    // Simulate better performance with scaling
    service.cpuUsagePercent = Math.random() * 30;
    service.responseTimeMs = Math.random() * 100 + 30;
    service.requestsPerSecond *= 1.5;

    return true;
  }
}
