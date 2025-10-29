/**
 * Content Moderation System - Client-Side JavaScript
 * Handles all UI interactions, API calls, and client-side logic
 */

// ===================== CONFIGURATION =====================
const API_BASE_URL = "/api";
let currentUser = null;
let currentToken = null;

// ===================== INITIALIZATION =====================
document.addEventListener("DOMContentLoaded", () => {
  // Restore session if available
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (token) {
    currentToken = token;
    loadUserProfile();
  } else {
    showPage("home");
    updateNavbar();
  }
});

// ===================== PAGE NAVIGATION =====================
function showPage(pageName) {
  // Hide all pages
  for (const page of document.querySelectorAll(".page")) {
    page.classList.remove("active");
  }

  // Show selected page
  const pageElement = document.getElementById(`${pageName}Page`);
  if (pageElement) {
    pageElement.classList.add("active");
  }

  // Load page-specific data
  switch (pageName) {
    case "history":
      loadHistory();
      break;
    case "moderation":
      loadPendingModeration();
      break;
    case "admin":
      loadModerationStats();
      break;
    case "profile":
      loadUserProfile();
      break;
  }
}

// ===================== MESSAGE DISPLAY =====================
function showMessage(message, type = "info") {
  const messageDiv = document.getElementById("message");
  messageDiv.textContent = message;
  messageDiv.className = `message-toast ${type}`;

  // Auto-hide after 4 seconds
  setTimeout(() => {
    messageDiv.className = "message-toast";
  }, 4000);
}

// ===================== API CALLS =====================
async function apiCall(endpoint, method = "GET", data = null) {
  const options = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
  };

  if (currentToken) {
    options.headers.Authorization = `Bearer ${currentToken}`;
  }

  if (data) {
    options.body = JSON.stringify(data);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "API error");
    }

    return result;
  } catch (error) {
    showMessage(`Error: ${error.message}`, "error");
    throw error;
  }
}

// ===================== AUTHENTICATION HANDLERS =====================
async function handleLogin(event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;

  try {
    const result = await apiCall("/auth/login", "POST", { email, password });

    // Store token
    currentToken = result.token;
    currentUser = result.user;
    localStorage.setItem("token", currentToken);

    showMessage("✓ Login successful!", "success");
    updateNavbar();
    showPage("submit");
  } catch (error) {
    showMessage("✗ Login failed", "error");
  }
}

async function handleRegister(event) {
  event.preventDefault();

  const username = document.getElementById("regUsername").value;
  const email = document.getElementById("regEmail").value;
  const password = document.getElementById("regPassword").value;

  try {
    const result = await apiCall("/auth/register", "POST", { username, email, password });

    showMessage("✓ Registration successful! Please login.", "success");
    showPage("login");
  } catch (error) {
    showMessage("✗ Registration failed", "error");
  }
}

async function logout() {
  try {
    await apiCall("/auth/logout", "POST");
  } catch {
    // Continue logout even if API call fails
  }

  currentToken = null;
   currentUser = null;
  localStorage.removeItem("token");
  sessionStorage.removeItem("token");

  showMessage("✓ Logged out successfully", "success");
  updateNavbar();
  showPage("home");
}

// ===================== CONTENT SUBMISSION =====================
async function handleSubmitContent(event) {
  event.preventDefault();

  const content = document.getElementById("contentInput").value;
  const context = document.getElementById("contextInput").value;

  try {
    const result = await apiCall("/content/submit", "POST", { content, context });

    const resultDiv = document.getElementById("submitResult");
    const toxicity = result.analysis.toxicity_score;
    const status = toxicity > 0.7 ? "🚩 FLAGGED" : "✓ APPROVED";

    resultDiv.innerHTML = `
      <h3>${status}</h3>
      <p>Toxicity Score: ${(toxicity * 100).toFixed(1)}%</p>
      <p>Flags: ${result.analysis.flags.join(", ") || "None"}</p>
      <p>Log ID: ${result.logId}</p>
    `;
    resultDiv.style.display = "block";
    resultDiv.className = `message show ${toxicity > 0.7 ? "warning" : "success"}`;

    document.getElementById("submitForm").reset();
  } catch (error) {
    showMessage("✗ Failed to submit content", "error");
  }
}

// ===================== HISTORY & MODERATION =====================
async function loadHistory() {
  try {
    const result = await apiCall("/content/history?limit=50", "GET");

    const historyList = document.getElementById("historyList");
    if (!result.data || result.data.length === 0) {
      historyList.innerHTML = '<div class="empty-state"><p>No moderation history yet</p></div>';
      return;
    }

    historyList.innerHTML = result.data
      .map(
        (item) => `
        <div class="list-item">
          <h4>Content ID: ${item.id.substring(0, 8)}...</h4>
          <p><strong>Status:</strong> ${item.status}</p>
          <p><strong>Content:</strong> ${item.content.substring(0, 100)}...</p>
          <span class="toxicity-score ${getToxicityLevel(item.toxicity_score)}">
            ${(item.toxicity_score * 100).toFixed(1)}% Toxicity
          </span>
          <p style="color: #666; font-size: 0.875rem; margin-top: 0.5rem;">
            ${new Date(item.created_at).toLocaleDateString()}
          </p>
        </div>
      `
      )
      .join("");
  } catch (error) {
    document.getElementById("historyList").innerHTML = '<div class="empty-state"><p>Failed to load history</p></div>';
  }
}

async function loadPendingModeration() {
  try {
    const result = await apiCall("/moderation/pending?limit=50", "GET");

    const moderationList = document.getElementById("moderationList");
    if (!result.data || result.data.length === 0) {
      moderationList.innerHTML = '<div class="empty-state"><p>No pending items</p></div>';
      return;
    }

    moderationList.innerHTML = result.data
      .map(
        (item) => `
        <div class="list-item">
          <h4>From: ${item.username} (${item.email})</h4>
          <p><strong>Content:</strong> ${item.content.substring(0, 150)}...</p>
          <span class="toxicity-score ${getToxicityLevel(item.toxicity_score)}">
            ${(item.toxicity_score * 100).toFixed(1)}% Toxicity
          </span>
          <div style="margin-top: 1rem; display: flex; gap: 0.5rem;">
            <button class="btn-secondary btn-small" onclick="approveContent('${item.id}')">✓ Approve</button>
            <button class="btn-secondary btn-small" onclick="rejectContent('${item.id}')">✗ Reject</button>
          </div>
        </div>
      `
      )
      .join("");
  } catch (error) {
    document.getElementById("moderationList").innerHTML = '<div class="empty-state"><p>Failed to load moderation queue</p></div>';
  }
}

async function approveContent(logId) {
  try {
    await apiCall("/moderation/review", "POST", { log_id: logId, action: "approve" });
    showMessage("✓ Content approved", "success");
    loadPendingModeration();
  } catch (error) {
    showMessage("✗ Failed to approve content", "error");
  }
}

async function rejectContent(logId) {
  try {
    await apiCall("/moderation/review", "POST", { log_id: logId, action: "reject" });
    showMessage("✓ Content rejected", "success");
    loadPendingModeration();
  } catch (error) {
    showMessage("✗ Failed to reject content", "error");
  }
}

// ===================== ADMIN FUNCTIONS =====================
async function loadModerationStats() {
  try {
    const result = await apiCall("/moderation/stats", "GET");

    const statsDisplay = document.getElementById("statsDisplay");
    statsDisplay.innerHTML = `
      <div class="stat-card">
        <div class="stat-value">${result.data.total}</div>
        <div class="stat-label">Total Moderated</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${result.data.flagged}</div>
        <div class="stat-label">Flagged Items</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${result.data.approved}</div>
        <div class="stat-label">Approved Items</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${(result.data.avg_toxicity * 100).toFixed(1)}%</div>
        <div class="stat-label">Avg Toxicity</div>
      </div>
    `;
  } catch (error) {
    document.getElementById("statsDisplay").innerHTML = '<p>Failed to load statistics</p>';
  }
}

async function loadAllUsers() {
  try {
    const result = await apiCall("/admin/users", "GET");

    const usersList = document.getElementById("usersList");
    if (!result.data || result.data.length === 0) {
      usersList.innerHTML = '<div class="empty-state"><p>No users found</p></div>';
      return;
    }

    usersList.innerHTML = result.data
      .map(
        (user) => `
        <div class="list-item">
          <h4>${user.username}</h4>
          <p><strong>Email:</strong> ${user.email}</p>
          <p><strong>Role:</strong> <span style="text-transform: uppercase;">${user.role}</span></p>
          <p><strong>Joined:</strong> ${new Date(user.created_at).toLocaleDateString()}</p>
          <div style="margin-top: 1rem; display: flex; gap: 0.5rem;">
            <select onchange="changeUserRole('${user.id}', this.value)" style="padding: 0.5rem;">
              <option value="">Change Role</option>
              <option value="user">User</option>
              <option value="moderator">Moderator</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>
      `
      )
      .join("");
  } catch (error) {
    document.getElementById("usersList").innerHTML = '<p>Failed to load users</p>';
  }
}

async function changeUserRole(userId, role) {
  if (!role) return;

  try {
    await apiCall(`/admin/users/${userId}/role`, "PATCH", { role });
    showMessage("✓ User role updated", "success");
    loadAllUsers();
  } catch (error) {
    showMessage("✗ Failed to update user role", "error");
  }
}

async function handleCreateApiKey(event) {
  event.preventDefault();

  const name = document.getElementById("apiKeyName").value;

  try {
    const result = await apiCall("/admin/api-keys", "POST", { name });

    const resultDiv = document.getElementById("apiKeyResult");
    resultDiv.innerHTML = `
      <h3>API Key Created</h3>
      <p style="word-break: break-all; font-family: monospace; background: #f0f0f0; padding: 1rem; border-radius: 0.5rem;">
        ${result.key}
      </p>
      <p style="color: #ff6b6b; font-weight: bold;">⚠️ Store this key securely. You won't be able to see it again!</p>
    `;
    resultDiv.style.display = "block";
    resultDiv.className = "message show warning";

    document.getElementById("apiKeyForm").reset();
  } catch (error) {
    showMessage("✗ Failed to create API key", "error");
  }
}

// ===================== ADMIN TABS =====================
function switchAdminTab(tabName) {
  // Hide all tabs
  for (const tab of document.querySelectorAll(".tab-content")) {
    tab.classList.remove("active");
  }

  for (const btn of document.querySelectorAll(".tab-btn")) {
    btn.classList.remove("active");
  }

  // Show selected tab
  document.getElementById(`${tabName}Tab`).classList.add("active");
  event.target.classList.add("active");

  // Load tab data
  switch (tabName) {
    case "users":
      loadAllUsers();
      break;
    case "stats":
      loadModerationStats();
      break;
  }
}

// ===================== USER PROFILE =====================
async function loadUserProfile() {
  try {
    if (!currentToken) {
      showPage("login");
      return;
    }

    const result = await apiCall("/user/profile", "GET");
    currentUser = result.data;

    const profileDisplay = document.getElementById("profileDisplay");
    profileDisplay.innerHTML = `
      <div class="profile-field">
        <label>Username</label>
        <p>${currentUser.username}</p>
      </div>
      <div class="profile-field">
        <label>Email</label>
        <p>${currentUser.email}</p>
      </div>
      <div class="profile-field">
        <label>Role</label>
        <p style="text-transform: uppercase;">${currentUser.role}</p>
      </div>
      <div class="profile-field">
        <label>Member Since</label>
        <p>${new Date(currentUser.created_at).toLocaleDateString()}</p>
      </div>
    `;

    updateNavbar();
  } catch (error) {
    showPage("login");
  }
}

// ===================== NAVBAR UPDATE =====================
function updateNavbar() {
  const navHome = document.getElementById("navHome");
  const navSubmit = document.getElementById("navSubmit");
  const navHistory = document.getElementById("navHistory");
  const navModerator = document.getElementById("navModerator");
  const navAdmin = document.getElementById("navAdmin");
  const navProfile = document.getElementById("navProfile");
  const navLogin = document.getElementById("navLogin");

  if (currentUser && currentToken) {
    navLogin.style.display = "none";
    navProfile.style.display = "block";
    navSubmit.style.display = "block";
    navHistory.style.display = "block";

    if (currentUser.role === "admin" || currentUser.role === "moderator") {
      navModerator.style.display = "block";
    }

    if (currentUser.role === "admin") {
      navAdmin.style.display = "block";
    }
  } else {
    navLogin.style.display = "block";
    navProfile.style.display = "none";
    navSubmit.style.display = "none";
    navHistory.style.display = "none";
    navModerator.style.display = "none";
    navAdmin.style.display = "none";
  }
}

function showUserMenu() {
  const menu = document.getElementById("userMenu");
  menu.style.display = menu.style.display === "none" ? "block" : "none";
}

function hideUserMenu() {
  document.getElementById("userMenu").style.display = "none";
}

// Close menu when clicking outside
document.addEventListener("click", (e) => {
  const userMenu = document.getElementById("userMenu");
  const profileBtn = event.target.closest(".nav-links button");
  if (userMenu && !profileBtn) {
    hideUserMenu();
  }
});

// ===================== UTILITY FUNCTIONS =====================
function getToxicityLevel(score) {
  if (score < 0.4) return "low";
  if (score < 0.7) return "medium";
  return "high";
}

// Add small button style
const style = document.createElement("style");
style.textContent = `
  .btn-small {
    padding: 0.5rem 1rem;
    font-size: 0.875rem;
  }
`;
document.head.appendChild(style);
