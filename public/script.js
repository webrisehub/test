/**
 * Content Moderation Dashboard - Frontend JavaScript
 * Handles comment submission, real-time filtering, and moderation log management
 * Uses localStorage for persistence across page refreshes
 */

// ==========================================
// STATE & CONFIGURATION
// ==========================================

const STORAGE_KEY = "moderation_comments";
const API_BASE = "/api";

let allComments = [];
let currentFilter = "all";
let hiddenComments = new Set();

// ==========================================
// DOM ELEMENTS
// ==========================================

const commentForm = document.getElementById("commentForm");
const commentInput = document.getElementById("commentInput");
const charCount = document.getElementById("charCount");
const submitMessage = document.getElementById("submitMessage");
const totalCommentsDisplay = document.getElementById("totalComments");
const flaggedCommentsDisplay = document.getElementById("flaggedComments");
const approvedCommentsDisplay = document.getElementById("approvedComments");
const flagRateDisplay = document.getElementById("flagRate");
const moderationLog = document.getElementById("moderationLog");
const refreshStatsBtn = document.getElementById("refreshStats");
const filterButtons = document.querySelectorAll(".filter-btn");
const serverStatus = document.getElementById("serverStatus");
const logItemTemplate = document.getElementById("logItemTemplate");

// ==========================================
// INITIALIZATION
// ==========================================

/**
 * Initialize the application when DOM is loaded
 */
document.addEventListener("DOMContentLoaded", () => {
  initializeEventListeners();
  loadLocalData();
  fetchComments();
  checkServerStatus();
  setInterval(checkServerStatus, 5000); // Check server status every 5 seconds
});

/**
 * Set up event listeners for all interactive elements
 */
function initializeEventListeners() {
  // Comment form submission
  commentForm.addEventListener("submit", handleCommentSubmit);

  // Character count tracking
  commentInput.addEventListener("input", updateCharCount);

  // Statistics refresh button
  refreshStatsBtn.addEventListener("click", fetchComments);

  // Filter buttons
  for (const btn of filterButtons) {
    btn.addEventListener("click", handleFilterChange);
  }
}

// ==========================================
// CHARACTER COUNT
// ==========================================

/**
 * Update the character count display as user types
 */
function updateCharCount() {
  const count = commentInput.value.length;
  charCount.textContent = count;

  // Change color based on usage
  if (count > 800) {
    charCount.parentElement.style.color = "#dc3545";
  } else if (count > 500) {
    charCount.parentElement.style.color = "#ffc107";
  } else {
    charCount.parentElement.style.color = "#999";
  }
}

// ==========================================
// COMMENT SUBMISSION
// ==========================================

/**
 * Handle comment form submission
 * @param {Event} e - Form submit event
 */
async function handleCommentSubmit(e) {
  e.preventDefault();

  const text = commentInput.value.trim();

  if (!text) {
    showMessage("Please enter a comment", "error");
    return;
  }

  showMessage("Posting comment...", "loading");

  try {
    const response = await fetch(`${API_BASE}/comments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      const message = data.comment.isFlagged
        ? "⚠️ Comment flagged as inappropriate"
        : "✅ Comment posted successfully";
      showMessage(message, data.comment.isFlagged ? "error" : "success");

      // Clear form
      commentInput.value = "";
      charCount.textContent = "0";

      // Add to local state
      allComments.push(data.comment);
      saveLocalData();

      // Refresh display
      await fetchComments();
    } else {
      showMessage(data.message || "Failed to post comment", "error");
    }
  } catch (error) {
    console.error("Error posting comment:", error);
    showMessage("Error posting comment. Please try again.", "error");
  }
}

/**
 * Show a temporary message to the user
 * @param {string} message - Message text
 * @param {string} type - Message type: 'success', 'error', 'loading'
 */
function showMessage(message, type = "success") {
  submitMessage.textContent = message;
  submitMessage.className = `message ${type}`;

  if (type !== "loading") {
    setTimeout(() => {
      submitMessage.className = "message";
      submitMessage.textContent = "";
    }, 3000);
  }
}

// ==========================================
// FETCHING & LOADING DATA
// ==========================================

/**
 * Fetch comments and statistics from the server
 */
async function fetchComments() {
  try {
    const response = await fetch(`${API_BASE}/stats`);
    const data = await response.json();

    if (data.success) {
      allComments = data.moderationLog || [];
      saveLocalData();
      updateDisplay();
    }
  } catch (error) {
    console.error("Error fetching comments:", error);
  }
}

/**
 * Load comments from localStorage if server is unavailable
 */
function loadLocalData() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const data = JSON.parse(stored);
      allComments = data.comments || [];
      hiddenComments = new Set(data.hidden || []);
    } catch (e) {
      console.error("Error loading local data:", e);
    }
  }
}

/**
 * Save comments to localStorage for persistence
 */
function saveLocalData() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      comments: allComments,
      hidden: Array.from(hiddenComments),
      timestamp: Date.now(),
    })
  );
}

// ==========================================
// STATISTICS
// ==========================================

/**
 * Update the statistics display
 */
function updateDisplay() {
  const filtered = getFilteredComments();

  // Update statistics
  const total = allComments.length;
  const flagged = allComments.filter((c) => c.isFlagged).length;
  const approved = total - flagged;
  const flagRate = total > 0 ? Math.round((flagged / total) * 100) : 0;

  totalCommentsDisplay.textContent = total;
  flaggedCommentsDisplay.textContent = flagged;
  approvedCommentsDisplay.textContent = approved;
  flagRateDisplay.textContent = `${flagRate}%`;

  // Update moderation log
  updateModerationLog(filtered);
}

/**
 * Get comments filtered by current filter selection
 * @returns {Array} Filtered comments
 */
function getFilteredComments() {
  let filtered = allComments;

  if (currentFilter === "flagged") {
    filtered = allComments.filter((c) => c.isFlagged);
  } else if (currentFilter === "approved") {
    filtered = allComments.filter((c) => !c.isFlagged);
  }

  return filtered;
}

// ==========================================
// FILTERING
// ==========================================

/**
 * Handle filter button clicks
 * @param {Event} e - Click event
 */
function handleFilterChange(e) {
  // Update active state
  for (const btn of filterButtons) {
    btn.classList.remove("active");
  }
  e.target.classList.add("active");

  // Update filter and display
  currentFilter = e.target.dataset.filter;
  updateDisplay();
}

// ==========================================
// MODERATION LOG
// ==========================================

/**
 * Update the moderation log display with comment items
 * @param {Array} comments - Comments to display
 */
function updateModerationLog(comments) {
  if (comments.length === 0) {
    moderationLog.innerHTML = `<div class="empty-state">
      ${currentFilter === "all" ? "No comments yet. Be the first to post!" : `No ${currentFilter} comments yet.`}
    </div>`;
    return;
  }

  moderationLog.innerHTML = "";

  // Display comments in reverse chronological order (newest first)
  const reversedComments = comments.reverse();
  for (const comment of reversedComments) {
    if (!hiddenComments.has(comment.id)) {
      const item = createLogItem(comment);
      moderationLog.appendChild(item);
    }
  }

  // Reverse back for consistency
  comments.reverse();
}

/**
 * Create a log item element for a comment
 * @param {Object} comment - Comment object
 * @returns {Element} Log item element
 */
function createLogItem(comment) {
  const clone = logItemTemplate.content.cloneNode(true);
  const logItem = clone.querySelector(".log-item");

  // Set data ID
  logItem.dataset.id = comment.id;

  // Add status classes
  if (comment.isFlagged) {
    logItem.classList.add("flagged");
  } else {
    logItem.classList.add("approved");
  }

  // Set comment ID
  clone.querySelector(".log-item-id").textContent = comment.id;

  // Set timestamp
  const date = new Date(comment.timestamp);
  clone.querySelector(".log-item-time").textContent = formatTime(date);

  // Set comment text
  clone.querySelector(".log-item-text").textContent = comment.text;

  // Set status badge
  const badge = clone.querySelector(".status-badge");
  badge.className = `status-badge ${comment.isFlagged ? "flagged" : "approved"}`;
  badge.textContent = comment.isFlagged ? "🚩 Flagged" : "✅ Approved";

  // Set up action buttons
  const toggleFlagBtn = clone.querySelector(".btn-toggle-flag");
  const deleteBtn = clone.querySelector(".btn-delete");

  toggleFlagBtn.addEventListener("click", () => toggleFlag(comment.id));
  deleteBtn.addEventListener("click", () => deleteComment(comment.id));

  return clone;
}

/**
 * Format timestamp for display
 * @param {Date} date - Date object
 * @returns {string} Formatted time string
 */
function formatTime(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}

// ==========================================
// MODERATION ACTIONS
// ==========================================

/**
 * Toggle the flag status of a comment
 * @param {string} commentId - Comment ID to toggle
 */
async function toggleFlag(commentId) {
  try {
    const response = await fetch(`${API_BASE}/comments/${commentId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (response.ok && data.success) {
      // Update local state
      const comment = allComments.find((c) => c.id === commentId);
      if (comment) {
        comment.isFlagged = !comment.isFlagged;
        saveLocalData();
        updateDisplay();
      }
    }
  } catch (error) {
    console.error("Error toggling flag:", error);
  }
}

/**
 * Delete a comment
 * @param {string} commentId - Comment ID to delete
 */
async function deleteComment(commentId) {
  if (!confirm("Are you sure you want to delete this comment?")) {
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/comments/${commentId}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (response.ok && data.success) {
      // Remove from local state
      allComments = allComments.filter((c) => c.id !== commentId);
      hiddenComments.add(commentId);
      saveLocalData();
      updateDisplay();
    }
  } catch (error) {
    console.error("Error deleting comment:", error);
  }
}

// ==========================================
// SERVER STATUS
// ==========================================

/**
 * Check server status and update display
 */
async function checkServerStatus() {
  try {
    const response = await fetch(`${API_BASE}/health`);
    const data = await response.json();

    if (response.ok && data.status === "ok") {
      serverStatus.textContent = "✅ Online";
      serverStatus.style.color = "#28a745";
    } else {
      serverStatus.textContent = "⚠️ Offline";
      serverStatus.style.color = "#dc3545";
    }
  } catch (error) {
    serverStatus.textContent = "⚠️ Offline";
    serverStatus.style.color = "#dc3545";
  }
}
