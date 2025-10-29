/**
 * Music Mood Classifier - Client-side JavaScript
 * Handles audio file upload, analysis, visualization, and history management
 */

// ============================================================================
// DOM Elements
// ============================================================================

const uploadArea = document.getElementById("uploadArea");
const audioInput = document.getElementById("audioInput");
const browseBtn = document.getElementById("browseBtn");
const analyzeBtn = document.getElementById("analyzeBtn");
const resetBtn = document.getElementById("resetBtn");
const historyToggleBtn = document.getElementById("historyToggleBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const fileInfo = document.getElementById("fileName");
const audioPlayer = document.getElementById("audioPlayer");
const playbackSection = document.getElementById("playbackSection");
const statsPanel = document.getElementById("statsPanel");
const historySection = document.getElementById("historySection");
const loadingOverlay = document.getElementById("loadingOverlay");
const statusText = document.getElementById("statusText");
const waveformCanvas = document.getElementById("waveformCanvas");
const particleCanvas = document.getElementById("particleCanvas");
const moodArc = document.getElementById("moodArc");
const moodText = document.getElementById("moodText");

// ============================================================================
// Application State
// ============================================================================

/**
 * Stores the current application state including selected file and analysis results
 */
const state = {
  selectedFile: null,
  audioBuffer: null,
  audioContext: null,
  analysisResults: null,
  analysisDone: false,
  history: JSON.parse(localStorage.getItem("moodAnalysisHistory")) || [],
  isAnimating: false,
};

// ============================================================================
// Canvas Visualization Objects
// ============================================================================

/**
 * Waveform Visualizer - Draws audio waveform using Canvas
 * Features real-time animation with color gradients
 */
const waveformVisualizer = {
  canvas: waveformCanvas,
  ctx: waveformCanvas.getContext("2d"),
  analyser: null,
  dataArray: null,
  animationId: null,

  /**
   * Initializes waveform analyzer from audio context
   */
  init(analyser) {
    this.analyser = analyser;
    this.dataArray = new Uint8Array(analyser.frequencyBinCount);
    this.resize();
    this.draw();
  },

  /**
   * Resizes canvas to match container dimensions
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * window.devicePixelRatio;
    this.canvas.height = rect.height * window.devicePixelRatio;
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
  },

  /**
   * Animates waveform visualization with mood-based colors
   */
  draw() {
    if (!this.analyser) return;

    this.analyser.getByteFrequencyData(this.dataArray);
    const width = this.canvas.width / window.devicePixelRatio;
    const height = this.canvas.height / window.devicePixelRatio;

    // Clear canvas with dark background
    this.ctx.fillStyle = "rgba(15, 15, 30, 0.1)";
    this.ctx.fillRect(0, 0, width, height);

    // Draw waveform bars
    const barWidth = width / this.dataArray.length * 2.5;
    let barHeight;
    let x = 0;

    const mood = state.analysisResults?.mood || "calm";
    const colors = {
      happy: "#ffbe0b",
      sad: "#ff006e",
      calm: "#06ffa5",
      energetic: "#ff4444",
    };

    const gradient = this.ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, colors[mood] || "#00d4ff");
    gradient.addColorStop(1, "#ff006e");
    this.ctx.fillStyle = gradient;

    for (let i = 0; i < this.dataArray.length; i++) {
      barHeight = this.dataArray[i] / 255 * height * 0.8;
      this.ctx.fillRect(x, height - barHeight, barWidth - 1, barHeight);
      x += barWidth;
    }

    this.animationId = requestAnimationFrame(() => this.draw());
  },

  /**
   * Stops waveform animation
   */
  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  },
};

/**
 * Particle Visualizer - Creates dynamic particle effects based on mood
 * Uses Canvas 2D for 3D-like particle animation
 */
const particleVisualizer = {
  canvas: particleCanvas,
  ctx: particleCanvas.getContext("2d"),
  particles: [],
  animationId: null,

  /**
   * Initializes particle visualizer
   */
  init() {
    this.resize();
    this.createParticles(50);
    this.draw();
  },

  /**
   * Resizes canvas to match container
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * window.devicePixelRatio;
    this.canvas.height = rect.height * window.devicePixelRatio;
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
  },

  /**
   * Creates particle objects with random properties
   */
  createParticles(count) {
    const width = this.canvas.width / window.devicePixelRatio;
    const height = this.canvas.height / window.devicePixelRatio;
    this.particles = [];

    const mood = state.analysisResults?.mood || "calm";
    const colors = {
      happy: "#ffbe0b",
      sad: "#ff006e",
      calm: "#06ffa5",
      energetic: "#ff4444",
    };

    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        size: Math.random() * 2 + 1,
        color: colors[mood] || "#00d4ff",
        opacity: Math.random() * 0.5 + 0.2,
      });
    }
  },

  /**
   * Animates particles with movement and collision
   */
  draw() {
    const width = this.canvas.width / window.devicePixelRatio;
    const height = this.canvas.height / window.devicePixelRatio;

    // Clear with fade effect
    this.ctx.fillStyle = "rgba(15, 15, 30, 0.1)";
    this.ctx.fillRect(0, 0, width, height);

    // Update and draw particles
    for (const particle of this.particles) {
      particle.x += particle.vx;
      particle.y += particle.vy;

      // Bounce off walls
      if (particle.x < 0 || particle.x > width) particle.vx *= -1;
      if (particle.y < 0 || particle.y > height) particle.vy *= -1;

      // Keep particles in bounds
      particle.x = Math.max(0, Math.min(width, particle.x));
      particle.y = Math.max(0, Math.min(height, particle.y));

      // Draw particle
      this.ctx.fillStyle = particle.color;
      this.ctx.globalAlpha = particle.opacity;
      this.ctx.beginPath();
      this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.globalAlpha = 1;
    }

    this.animationId = requestAnimationFrame(() => this.draw());
  },

  /**
   * Stops particle animation
   */
  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  },
};

// ============================================================================
// File Handling
// ============================================================================

/**
 * Sets up drag and drop listeners for audio file upload
 */
function setupDragAndDrop() {
  uploadArea.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadArea.classList.add("drag-over");
  });

  uploadArea.addEventListener("dragleave", () => {
    uploadArea.classList.remove("drag-over");
  });

  uploadArea.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadArea.classList.remove("drag-over");
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  });

  uploadArea.addEventListener("click", () => {
    audioInput.click();
  });

  browseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    audioInput.click();
  });

  audioInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  });
}

/**
 * Handles selected audio file
 * Validates file type and prepares for analysis
 */
function handleFileSelect(file) {
  const validTypes = ["audio/mpeg", "audio/wav", "audio/x-wav"];

  if (!validTypes.includes(file.type)) {
    updateStatus("Invalid file type. Please select MP3 or WAV.", "error");
    return;
  }

  state.selectedFile = file;
  fileInfo.textContent = `📄 Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
  fileInfo.classList.add("show");

  // Load audio file for playback and analysis
  const reader = new FileReader();
  reader.onload = (e) => {
    const arrayBuffer = e.target.result;
    audioPlayer.src = URL.createObjectURL(new Blob([arrayBuffer], { type: file.type }));
    playbackSection.style.display = "block";
    analyzeBtn.style.display = "inline-flex";

    // Decode audio for analysis
    if (!state.audioContext) {
      state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    state.audioContext.decodeAudioData(arrayBuffer, (buffer) => {
      state.audioBuffer = buffer;
    });
  };
  reader.readAsArrayBuffer(file);
}

// ============================================================================
// Audio Analysis
// ============================================================================

/**
 * Analyzes audio file and generates mood classification
 * Sends audio data to server for analysis
 */
async function analyzeAudio() {
  if (!state.selectedFile) {
    updateStatus("Please select an audio file first", "error");
    return;
  }

  showLoading(true);
  updateStatus("Analyzing audio...", "loading");

  try {
    const formData = new FormData();
    formData.append("audio", state.selectedFile);

    const response = await fetch("/api/analyze", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Analysis failed");
    }

    const result = await response.json();
    state.analysisResults = result;
    state.analysisDone = true;

    displayResults(result);
    addToHistory(result);
    startVisualizations();

    updateStatus("Analysis complete!", "success");
  } catch (error) {
    console.error("Error analyzing audio:", error);
    updateStatus("Error analyzing audio. Please try again.", "error");
  } finally {
    showLoading(false);
  }
}

// ============================================================================
// Results Display
// ============================================================================

/**
 * Displays analysis results in the statistics panel
 */
function displayResults(result) {
  statsPanel.style.display = "block";

  // Update mood arc
  const scores = result.scores || {};
  const maxScore = Math.max(...Object.values(scores));
  const arcLength = (maxScore / 1) * 565;
  moodArc.style.strokeDashoffset = 565 - arcLength;
  moodText.textContent = result.mood.toUpperCase().substring(0, 3);

  // Update statistics
  document.getElementById("dominantMood").textContent = result.mood.toUpperCase();
  document.getElementById("analysisTime").textContent = new Date(result.timestamp).toLocaleTimeString();
  document.getElementById("confidence").textContent = `${(maxScore * 100).toFixed(1)}%`;

  // Update mood bars
  const moodMap = {
    happy: { fill: "happyFill", percent: "happyPercent" },
    sad: { fill: "sadFill", percent: "sadPercent" },
    calm: { fill: "calmFill", percent: "calmPercent" },
    energetic: { fill: "energeticFill", percent: "energeticPercent" },
  };

  for (const [mood, ids] of Object.entries(moodMap)) {
    const percentage = ((scores[mood] || 0) * 100).toFixed(1);
    document.getElementById(ids.fill).style.width = `${percentage}%`;
    document.getElementById(ids.percent).textContent = `${percentage}%`;
  }
}

// ============================================================================
// Visualization
// ============================================================================

/**
 * Starts audio visualization with waveform and particles
 */
function startVisualizations() {
  if (!state.audioContext || !state.audioBuffer) return;

  // Create audio source and analyser
  const source = state.audioContext.createBufferSource();
  source.buffer = state.audioBuffer;

  const analyser = state.audioContext.createAnalyser();
  analyser.fftSize = 256;
  source.connect(analyser);
  analyser.connect(state.audioContext.destination);

  // Start visualizers
  waveformVisualizer.init(analyser);
  particleVisualizer.init();

  source.start(0);

  // Update mood-based colors as audio plays
  const updateColors = setInterval(() => {
    if (state.audioContext.currentTime >= state.audioBuffer.duration) {
      clearInterval(updateColors);
      waveformVisualizer.stop();
      particleVisualizer.stop();
    }
  }, 100);
}

// ============================================================================
// History Management
// ============================================================================

/**
 * Adds analysis result to localStorage history
 */
function addToHistory(result) {
  const historyEntry = {
    id: Date.now(),
    mood: result.mood,
    scores: result.scores,
    fileName: state.selectedFile?.name || "Unknown",
    timestamp: result.timestamp,
    confidence: Math.max(...Object.values(result.scores || {})),
  };

  state.history.unshift(historyEntry);
  if (state.history.length > 20) {
    state.history.pop();
  }

  localStorage.setItem("moodAnalysisHistory", JSON.stringify(state.history));
  updateHistoryDisplay();
}

/**
 * Updates the history section display
 */
function updateHistoryDisplay() {
  const historyList = document.getElementById("historyList");
  historyList.innerHTML = "";

  if (state.history.length === 0) {
    historyList.innerHTML = "<p style=\"color: #aaa; text-align: center; padding: 20px;\">No analysis history yet</p>";
    return;
  }

  for (const entry of state.history) {
    const date = new Date(entry.timestamp).toLocaleString();
    const historyItem = document.createElement("div");
    historyItem.className = "history-item";
    historyItem.innerHTML = `
      <span>${entry.fileName} - ${entry.mood.toUpperCase()}</span>
      <span>${(entry.confidence * 100).toFixed(1)}% • ${date}</span>
    `;
    historyList.appendChild(historyItem);
  }
}

// ============================================================================
// UI Controls
// ============================================================================

/**
 * Updates application status indicator
 */
function updateStatus(message, type = "info") {
  statusText.textContent = message;
}

/**
 * Shows/hides loading overlay
 */
function showLoading(show) {
  if (show) {
    loadingOverlay.classList.add("show");
  } else {
    loadingOverlay.classList.remove("show");
  }
}

/**
 * Resets the application to initial state
 */
function reset() {
  state.selectedFile = null;
  state.audioBuffer = null;
  state.analysisResults = null;
  state.analysisDone = false;

  fileInfo.textContent = "";
  fileInfo.classList.remove("show");
  audioPlayer.src = "";
  playbackSection.style.display = "none";
  analyzeBtn.style.display = "none";
  statsPanel.style.display = "none";
  historySection.style.display = "none";

  audioInput.value = "";
  waveformVisualizer.stop();
  particleVisualizer.stop();

  updateStatus("Ready");
}

/**
 * Toggles history panel visibility
 */
function toggleHistory() {
  if (historySection.style.display === "none") {
    historySection.style.display = "block";
    updateHistoryDisplay();
    historyToggleBtn.textContent = "📊 Hide History";
  } else {
    historySection.style.display = "none";
    historyToggleBtn.textContent = "📊 View History";
  }
}

/**
 * Clears entire analysis history
 */
function clearHistory() {
  if (confirm("Are you sure you want to clear all history? This cannot be undone.")) {
    state.history = [];
    localStorage.removeItem("moodAnalysisHistory");
    updateHistoryDisplay();
    updateStatus("History cleared");
  }
}

// ============================================================================
// Event Listeners
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  setupDragAndDrop();
  updateHistoryDisplay();

  analyzeBtn.addEventListener("click", analyzeAudio);
  resetBtn.addEventListener("click", reset);
  historyToggleBtn.addEventListener("click", toggleHistory);
  clearHistoryBtn.addEventListener("click", clearHistory);

  // Window resize handling
  window.addEventListener("resize", () => {
    waveformVisualizer.resize();
    particleVisualizer.resize();
  });

  updateStatus("Ready");
});
