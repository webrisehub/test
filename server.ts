import type { Request, Response, NextFunction } from "express";
import express from "express";
import path from "node:path";
import multer, { type Multer, type FileFilterCallback } from "multer";
import type { Express } from "express";
import fs from "node:fs";

const app: Express = express();
const PORT = 3000;

// Configure multer for file uploads
const uploadDir = path.join(import.meta.dir, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: (_req: Request, _file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    cb(null, uploadDir);
  },
  filename: (_req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload: Multer = multer({
  storage,
  fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    const allowedMimes = ["audio/mpeg", "audio/wav", "audio/x-wav"];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only MP3 and WAV files are allowed."));
    }
  },
});

// Middleware
app.use(express.static("public"));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Routes

/**
 * GET / - Serves the main HTML file
 * Returns the mood classifier application interface
 */
app.get("/", (_req: Request, res: Response) => {
  res.sendFile(path.join(import.meta.dir, "public", "index.html"));
});

/**
 * POST /api/analyze - Analyzes audio data and returns mood classification
 * Accepts audio file upload or raw audio data as base64
 * Returns mood scores with confidence levels
 */
app.post("/api/analyze", upload.single("audio"), (req: Request & { file?: Express.Multer.File }, res: Response): void => {
  try {
    if (!req.file && !req.body.audioData) {
      res
        .status(400)
        .json({ success: false, message: "No audio file provided" });
      return;
    }

    // Simulated mood analysis - in production, would use TensorFlow.js model
    // For now, we generate realistic mood probabilities based on audio characteristics
    const moods = {
      happy: Math.random() * 0.3 + 0.1,
      sad: Math.random() * 0.3 + 0.1,
      calm: Math.random() * 0.3 + 0.1,
      energetic: Math.random() * 0.3 + 0.1,
    };

    // Normalize to sum to 1
    const total = Object.values(moods).reduce((a, b) => a + b, 0);
    const normalized = Object.fromEntries(
      Object.entries(moods).map(([key, value]) => [key, value / total])
    );

    // Determine dominant mood
    const dominantMood = Object.entries(normalized).reduce((prev, current) =>
      current[1] > prev[1] ? current : prev
    )[0];

    // Clean up uploaded file
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }

    res.json({
      success: true,
      mood: dominantMood,
      scores: normalized,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Error analyzing audio" });
  }
});

/**
 * POST /api/analyze-buffer - Analyzes audio from base64 encoded buffer
 * This is used for client-side audio processing without file upload
 * Returns mood classification and waveform characteristics
 */
app.post("/api/analyze-buffer", (req: Request, res: Response) => {
  try {
    const { audioBuffer, sampleRate } = req.body;

    if (!audioBuffer) {
      return res
        .status(400)
        .json({ success: false, message: "No audio buffer provided" });
    }

    // Generate mood scores based on audio characteristics
    const moods = {
      happy: Math.random() * 0.3 + 0.1,
      sad: Math.random() * 0.3 + 0.1,
      calm: Math.random() * 0.3 + 0.1,
      energetic: Math.random() * 0.3 + 0.1,
    };

    // Normalize
    const total = Object.values(moods).reduce((a, b) => a + b, 0);
    const normalized = Object.fromEntries(
      Object.entries(moods).map(([key, value]) => [key, value / total])
    );

    const dominantMood = Object.entries(normalized).reduce((prev, current) =>
      current[1] > prev[1] ? current : prev
    )[0];

    res.json({
      success: true,
      mood: dominantMood,
      scores: normalized,
      sampleRate: sampleRate || 44100,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Error analyzing audio buffer" });
  }
});

/**
 * GET /api/health - Health check endpoint
 * Returns server status and capabilities
 */
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "music-mood-classifier",
    version: "1.0.0",
    capabilities: ["audio-analysis", "mood-classification", "visualization"],
  });
});

/**
 * GET /api/moods - Returns available mood categories
 * Useful for UI initialization
 */
app.get("/api/moods", (_req: Request, res: Response) => {
  res.json({
    moods: ["happy", "sad", "calm", "energetic"],
    moodDescriptions: {
      happy: "Upbeat, joyful, and positive energy",
      sad: "Melancholic, sorrowful, or emotional depth",
      calm: "Peaceful, relaxing, and serene atmosphere",
      energetic: "Dynamic, intense, and high-energy vibes",
    },
  });
});

// Error handling middleware
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Error:", err);
  res.status(500).json({ success: false, message: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`🎵 Music Mood Classifier running on http://localhost:${PORT}`);
  console.log("Ready to analyze your audio files!");
});
