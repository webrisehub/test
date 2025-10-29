// Automated healing and recovery engine
import type { ServiceSimulator } from "./service-simulator.ts";
import type { DatabaseManager } from "./database.ts";

export interface RepairAction {
  action: string;
  success: boolean;
  message: string;
  recoveryTime: number; // in milliseconds
}

export class HealingEngine {
  private serviceSimulator: ServiceSimulator;
  private dbManager: DatabaseManager;
  private recoveryStrategies: Map<string, (serviceId: string) => RepairAction> =
    new Map();

  constructor(
    serviceSimulator: ServiceSimulator,
    dbManager: DatabaseManager
  ) {
    this.serviceSimulator = serviceSimulator;
    this.dbManager = dbManager;
    this.registerRecoveryStrategies();
  }

  private registerRecoveryStrategies() {
    // Strategy 1: Service restart (most aggressive)
    this.recoveryStrategies.set(
      "restart",
      (serviceId: string): RepairAction => {
        const startTime = Date.now();
        const success = this.serviceSimulator.restartService(serviceId);
        const recoveryTime = Date.now() - startTime;

        return {
          action: "restart",
          success,
          message: success
            ? `Service ${serviceId} restarted successfully`
            : `Failed to restart service ${serviceId}`,
          recoveryTime,
        };
      }
    );

    // Strategy 2: Clear memory cache
    this.recoveryStrategies.set(
      "clear-memory",
      (serviceId: string): RepairAction => {
        const startTime = Date.now();
        const success = this.serviceSimulator.clearMemoryCache(serviceId);
        const recoveryTime = Date.now() - startTime;

        return {
          action: "clear-memory",
          success,
          message: success
            ? `Memory cache cleared for ${serviceId}`
            : `Failed to clear memory for ${serviceId}`,
          recoveryTime,
        };
      }
    );

    // Strategy 3: Scale up service
    this.recoveryStrategies.set(
      "scale-up",
      (serviceId: string): RepairAction => {
        const startTime = Date.now();
        const success = this.serviceSimulator.scaleUpService(serviceId);
        const recoveryTime = Date.now() - startTime;

        return {
          action: "scale-up",
          success,
          message: success
            ? `Service ${serviceId} scaled up successfully`
            : `Failed to scale up ${serviceId}`,
          recoveryTime,
        };
      }
    );
  }

  public repairService(serviceId: string): RepairAction {
    const service = this.serviceSimulator.getServiceStatus(serviceId);

    if (!service) {
      return {
        action: "none",
        success: false,
        message: `Service ${serviceId} not found`,
        recoveryTime: 0,
      };
    }

    // Determine best healing strategy based on service status
    let action: RepairAction;

    if (service.status === "down") {
      // Service is down - need aggressive restart
      action = this.executeRecoveryStrategy("restart", serviceId);
    } else if (service.memoryUsageMb > 1200) {
      // High memory usage - clear cache first
      action = this.executeRecoveryStrategy("clear-memory", serviceId);

      // If still problematic, restart
      const updatedService =
        this.serviceSimulator.getServiceStatus(serviceId);
      if (updatedService && updatedService.memoryUsageMb > 1000) {
        const restartAction = this.executeRecoveryStrategy(
          "restart",
          serviceId
        );
        action.message += `; ${restartAction.message}`;
        action.success = action.success && restartAction.success;
      }
    } else if (service.cpuUsagePercent > 85) {
      // High CPU - try scaling up
      action = this.executeRecoveryStrategy("scale-up", serviceId);
    } else if (service.errorRate > 20) {
      // High error rate - restart service
      action = this.executeRecoveryStrategy("restart", serviceId);
    } else {
      // Degraded but stable - try memory clear
      action = this.executeRecoveryStrategy("clear-memory", serviceId);
    }

    return action;
  }

  private executeRecoveryStrategy(
    strategyName: string,
    serviceId: string
  ): RepairAction {
    const strategy = this.recoveryStrategies.get(strategyName);

    if (!strategy) {
      return {
        action: strategyName,
        success: false,
        message: `Unknown recovery strategy: ${strategyName}`,
        recoveryTime: 0,
      };
    }

    try {
      return strategy(serviceId);
    } catch (error) {
      return {
        action: strategyName,
        success: false,
        message: `Error executing ${strategyName}: ${String(error)}`,
        recoveryTime: 0,
      };
    }
  }

  public executePrimaryStrategy(serviceId: string): RepairAction {
    return this.executeRecoveryStrategy("restart", serviceId);
  }

  public executeSecondaryStrategy(serviceId: string): RepairAction {
    return this.executeRecoveryStrategy("clear-memory", serviceId);
  }

  public executeTertiaryStrategy(serviceId: string): RepairAction {
    return this.executeRecoveryStrategy("scale-up", serviceId);
  }

  public getAvailableStrategies(): string[] {
    return Array.from(this.recoveryStrategies.keys());
  }

  public executeCustomStrategy(
    strategyName: string,
    serviceId: string
  ): RepairAction {
    if (!this.recoveryStrategies.has(strategyName)) {
      return {
        action: strategyName,
        success: false,
        message: `Unknown strategy: ${strategyName}`,
        recoveryTime: 0,
      };
    }

    return this.executeRecoveryStrategy(strategyName, serviceId);
  }
}
