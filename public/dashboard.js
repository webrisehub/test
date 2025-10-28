// Theme Management
const themeToggle = document.getElementById("themeToggle");
const htmlElement = document.documentElement;
const body = document.body;

// Initialize theme from localStorage
function initializeTheme() {
  const savedTheme = localStorage.getItem("theme") || "light";
  if (savedTheme === "dark") {
    body.classList.add("dark-mode");
  }
}

// Toggle theme
themeToggle.addEventListener("click", () => {
  body.classList.toggle("dark-mode");
  const isDarkMode = body.classList.contains("dark-mode");
  localStorage.setItem("theme", isDarkMode ? "dark" : "light");
});

// Initialize theme on page load
initializeTheme();

// Statistics Update
const successCountEl = document.getElementById("successCount");
const failureCountEl = document.getElementById("failureCount");
const totalAttemptsEl = document.getElementById("totalAttempts");
const successRateEl = document.getElementById("successRate");
const recentSuccessEl = document.getElementById("recentSuccess");
const recentFailureEl = document.getElementById("recentFailure");
const lastUpdateEl = document.getElementById("lastUpdate");
const chartEl = document.getElementById("chart");

// Store historical data for chart
const chartData = [];

// Fetch and update statistics
async function updateStatistics() {
  try {
    const response = await fetch("/api/statistics");
    if (!response.ok) throw new Error("Failed to fetch statistics");

    const data = await response.json();

    // Update stat cards
    successCountEl.textContent = data.successLogins;
    failureCountEl.textContent = data.failedLogins;
    totalAttemptsEl.textContent = data.totalAttempts;

    // Calculate success rate
    const successRate =
      data.totalAttempts > 0 ? Math.round((data.successLogins / data.totalAttempts) * 100) : 0;
    successRateEl.textContent = `${successRate}%`;

    // Update recent activity
    recentSuccessEl.textContent = data.recentSuccess;
    recentFailureEl.textContent = data.recentFailure;

    // Update last updated time
    const now = new Date();
    lastUpdateEl.textContent = now.toLocaleTimeString();

    // Add to chart data
    chartData.push({
      timestamp: now.getTime(),
      success: data.successLogins,
      failure: data.failedLogins,
    });

    // Keep only last 12 data points for chart
    if (chartData.length > 12) {
      chartData.shift();
    }

    // Update chart
    updateChart();
  } catch (error) {
    console.error("Error updating statistics:", error);
  }
}

// Update chart display
function updateChart() {
  chartEl.innerHTML = "";

  if (chartData.length === 0) {
    chartEl.innerHTML =
      '<p style="text-align: center; color: var(--text-secondary);">No data yet</p>';
    return;
  }

  // Find max value for scaling
  const maxValue = Math.max(...chartData.map((d) => Math.max(d.success, d.failure)));
  const chartMaxValue = maxValue > 0 ? maxValue : 1;

  // Create bars for each data point
  chartData.forEach((data, index) => {
    const barGroup = document.createElement("div");
    barGroup.className = "chart-bar";

    // Calculate heights as percentages
    const successHeight = (data.success / chartMaxValue) * 100;
    const failureHeight = (data.failure / chartMaxValue) * 100;

    // Create combined column
    const column = document.createElement("div");
    column.className = "chart-column";

    const combinedHeight = Math.max(successHeight, failureHeight, 5);
    column.style.height = `${combinedHeight}%`;

    // Add tooltip value
    const totalValue = data.success + data.failure;
    const valueLabel = document.createElement("div");
    valueLabel.className = "chart-value";
    valueLabel.textContent = totalValue > 0 ? totalValue : "0";
    column.appendChild(valueLabel);

    barGroup.appendChild(column);

    // Add label
    const label = document.createElement("div");
    label.className = "chart-label";
    const time = new Date(data.timestamp);
    label.textContent = time.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    barGroup.appendChild(label);

    chartEl.appendChild(barGroup);
  });
}

// Format timestamp
function getFormattedTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Initial update and set interval
updateStatistics();

// Update every 5 seconds
setInterval(updateStatistics, 5000);

// Also update on page visibility change
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    updateStatistics();
  }
});
