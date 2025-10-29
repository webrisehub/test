// Self-Healing Infrastructure Manager Dashboard
document.addEventListener("DOMContentLoaded", () => {
  let refreshInterval;

  // Initialize dashboard
  initializeDashboard();

  async function initializeDashboard() {
    // Start auto-refresh every 3 seconds
    refreshInterval = setInterval(updateDashboard, 3000);

    // Initial update
    await updateDashboard();
  }

  async function updateDashboard() {
    try {
      const response = await fetch("/api/dashboard");
      const data = await response.json();

      if (response.ok) {
        updateMetrics(data.metrics);
        updateServices(data.services);
        updateAlerts(data.alerts);
        updateRepairs(data.repairs);
        updateAuditReport(data.report);
        updateTimestamp(data.timestamp);
      }
    } catch (error) {
      console.error("Error updating dashboard:", error);
      updateSystemStatus("error");
    }
  }

  function updateMetrics(metrics) {
    // CPU Usage
    const cpuPercent = metrics.cpuUsagePercent.toFixed(1);
    document.getElementById("cpuUsage").textContent = cpuPercent;
    updateMetricBar("cpuBar", cpuPercent, 100);

    // Memory Usage
    const memoryMb = metrics.memoryUsageMb.toFixed(0);
    document.getElementById("memoryUsage").textContent = memoryMb;
    updateMetricBar("memoryBar", memoryMb, 2000);

    // Error Rate
    const errorRate = metrics.systemErrorRate.toFixed(2);
    document.getElementById("errorRate").textContent = errorRate;
    updateMetricBar("errorBar", errorRate, 100);

    // Response Time
    const responseTime = metrics.averageResponseTimeMs.toFixed(0);
    document.getElementById("responseTime").textContent = responseTime;
    updateMetricBar("responseBar", responseTime, 1000);

    // Update system status
    updateSystemStatus(metrics);
  }

  function updateMetricBar(elementId, value, maxValue) {
    const percentage = Math.min((value / maxValue) * 100, 100);
    const bar = document.getElementById(elementId);
    bar.style.width = `${percentage}%`;

    // Change color based on value
    if (percentage > 85) {
      bar.style.background = "linear-gradient(90deg, #dc3545 0%, #c82333 100%)";
    } else if (percentage > 60) {
      bar.style.background = "linear-gradient(90deg, #fd7e14 0%, #e0630c 100%)";
    } else {
      bar.style.background = "linear-gradient(90deg, #667eea 0%, #764ba2 100%)";
    }
  }

  function updateSystemStatus(metrics) {
    const statusBadge = document.getElementById("systemStatus");

    if (metrics === "error") {
      statusBadge.textContent = "🔴 Connection Error";
      statusBadge.style.background = "rgba(220, 53, 69, 0.8)";
    } else if (metrics.downServices > 0) {
      statusBadge.textContent = `🔴 ${metrics.downServices} Service(s) Down`;
      statusBadge.style.background = "rgba(220, 53, 69, 0.8)";
    } else if (metrics.degradedServices > 0) {
      statusBadge.textContent = `🟡 ${metrics.degradedServices} Service(s) Degraded`;
      statusBadge.style.background = "rgba(253, 126, 20, 0.8)";
    } else if (
      metrics.cpuUsagePercent > 80 ||
      metrics.memoryUsageMb > 1200 ||
      metrics.systemErrorRate > 10
    ) {
      statusBadge.textContent = "🟡 Performance Issues";
      statusBadge.style.background = "rgba(253, 126, 20, 0.8)";
    } else {
      statusBadge.textContent = "🟢 Healthy";
      statusBadge.style.background = "rgba(40, 167, 69, 0.8)";
    }
  }

  function updateServices(services) {
    const servicesList = document.getElementById("servicesList");
    servicesList.innerHTML = "";

    for (const service of services) {
      const serviceCard = document.createElement("div");
      serviceCard.className = "service-card";

      const statusClass = service.status;
      const repairBtn = `<button onclick="repairService('${service.serviceId}')" style="margin-top: 10px; padding: 6px 12px; background: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 600;">Repair</button>`;

      serviceCard.innerHTML = `
        <div class="service-name">
          <span>${service.name}</span>
          <span class="service-status ${statusClass}">${service.status.toUpperCase()}</span>
        </div>
        <div class="service-metrics">
          <div class="service-metric-row">
            <span class="metric-label-small">CPU:</span>
            <span class="metric-value-small">${service.cpuUsagePercent.toFixed(1)}%</span>
          </div>
          <div class="service-metric-row">
            <span class="metric-label-small">Memory:</span>
            <span class="metric-value-small">${service.memoryUsageMb.toFixed(0)}MB</span>
          </div>
          <div class="service-metric-row">
            <span class="metric-label-small">Response Time:</span>
            <span class="metric-value-small">${service.responseTimeMs.toFixed(0)}ms</span>
          </div>
          <div class="service-metric-row">
            <span class="metric-label-small">Error Rate:</span>
            <span class="metric-value-small">${service.errorRate.toFixed(2)}%</span>
          </div>
          <div class="service-metric-row">
            <span class="metric-label-small">RPS:</span>
            <span class="metric-value-small">${service.requestsPerSecond.toFixed(0)}</span>
          </div>
        </div>
        ${repairBtn}
      `;

      servicesList.appendChild(serviceCard);
    }
  }

  function updateAlerts(alerts) {
    const alertsList = document.getElementById("alertsList");
    const alertCount = document.getElementById("alertCount");

    alertsList.innerHTML = "";
    alertCount.textContent = alerts.length;

    if (alerts.length === 0) {
      alertsList.innerHTML = '<div class="empty-state"><p>No alerts</p></div>';
      return;
    }

    for (const alert of alerts.slice(0, 20)) {
      const alertItem = document.createElement("div");
      alertItem.className = "alert-item";

      const time = new Date(alert.timestamp).toLocaleTimeString();

      alertItem.innerHTML = `
        <div class="alert-header">
          <span class="alert-service">${alert.service}</span>
          <span class="alert-time">${time}</span>
          <span class="alert-severity ${alert.severity.toLowerCase()}">${alert.severity}</span>
        </div>
        <div class="alert-message">${alert.message}</div>
        <small>Metric: ${alert.metric} = ${alert.value.toFixed(2)}</small>
      `;

      alertsList.appendChild(alertItem);
    }
  }

  function updateRepairs(repairs) {
    const repairsList = document.getElementById("repairsList");
    const repairCount = document.getElementById("repairCount");

    repairsList.innerHTML = "";
    repairCount.textContent = repairs.length;

    if (repairs.length === 0) {
      repairsList.innerHTML = '<div class="empty-state"><p>No repairs yet</p></div>';
      return;
    }

    for (const repair of repairs.slice(0, 10)) {
      const repairItem = document.createElement("div");
      repairItem.className = "repair-item";

      const time = new Date(repair.timestamp).toLocaleTimeString();
      const statusClass = repair.success ? "success" : "failed";
      const statusText = repair.success ? "SUCCESS" : "FAILED";

      repairItem.innerHTML = `
        <div class="repair-header">
          <span class="repair-service">${repair.serviceId}</span>
          <span class="repair-time">${time}</span>
          <span class="repair-status ${statusClass}">${statusText}</span>
        </div>
        <div class="repair-message">Action: <strong>${repair.action}</strong></div>
        <small>Issue: ${repair.issue}</small>
      `;

      repairsList.appendChild(repairItem);
    }
  }

  function updateAuditReport(report) {
    const auditReport = document.getElementById("auditReport");
    auditReport.innerHTML = `
      <div class="audit-item">
        <div class="audit-label">Uptime</div>
        <div class="audit-value">${report.uptimePercent.toFixed(1)}</div>
        <div class="audit-unit">%</div>
      </div>
      <div class="audit-item">
        <div class="audit-label">Total Alerts</div>
        <div class="audit-value">${report.totalAlerts}</div>
        <div class="audit-unit">alerts</div>
      </div>
      <div class="audit-item">
        <div class="audit-label">Critical Alerts</div>
        <div class="audit-value">${report.criticalAlerts}</div>
        <div class="audit-unit">critical</div>
      </div>
      <div class="audit-item">
        <div class="audit-label">Repairs</div>
        <div class="audit-value">${report.repairsSummary.successful}</div>
        <div class="audit-unit">successful</div>
      </div>
      <div class="audit-item">
        <div class="audit-label">Success Rate</div>
        <div class="audit-value">${report.performanceMetrics.repairSuccessRate.toFixed(1)}</div>
        <div class="audit-unit">%</div>
      </div>
      <div class="audit-item">
        <div class="audit-label">MTTR</div>
        <div class="audit-value">${(report.performanceMetrics.meanTimeToRecovery / 1000).toFixed(1)}</div>
        <div class="audit-unit">seconds</div>
      </div>
    `;
  }

  function updateTimestamp(timestamp) {
    const time = new Date(timestamp).toLocaleTimeString();
    document.getElementById("lastUpdate").textContent = time;
    document.getElementById("generationTime").textContent = `Generated: ${new Date(timestamp).toLocaleString()}`;
  }

  // Global repair function
  window.repairService = async (serviceId) => {
    try {
      const response = await fetch(`/api/repair/${serviceId}`, {
        method: "POST",
      });

      const result = await response.json();
      alert(`Repair initiated for ${serviceId}: ${result.message}`);
      await updateDashboard();
    } catch (error) {
      alert(`Error repairing service: ${error.message}`);
    }
  };
});
