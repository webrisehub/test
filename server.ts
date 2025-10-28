import type { Request, Response } from "express";
import express from "express";
import path from "node:path";

const app = express();
const PORT = 3000;

// ==========================================
// CONTENT MODERATION SYSTEM
// ==========================================

/**
 * Lightweight AI filter for content moderation
 * Uses pattern matching and keyword detection to identify inappropriate content
 */
class ContentModerator {
  // Offensive words and patterns to detect
  private offensivePatterns: RegExp[] = [];
  private offensiveWords: Set<string> = new Set();

  constructor() {
    this.initializeOffensiveDatabase();
  }

  /**
   * Initialize offensive word database
   * This simulates a local AI filter without external APIs
   */
  private initializeOffensiveDatabase(): void {
    // Add offensive words to detection set
    const offensiveTerms = [
      "badword",
      "offensive",
      "inappropriate",
      "toxic",
      "insult",
      "spam",
      "abuse",
      "hate",
      "violence",
      "harassment",
    ];
    this.offensiveWords = new Set(
      offensiveTerms.map((word) => word.toLowerCase())
    );

    // Add regex patterns for more complex detection
    this.offensivePatterns = [
      /\b(badword|offensive|inappropriate|toxic|insult|spam|abuse|hate|violence|harassment)\b/gi,
      /[!@#$%]{3,}/g, // Multiple special characters (spam indicator)
      /(.)\1{4,}/g, // Repeated characters (spam indicator)
      /\b(http|https|www)\b/gi, // Links in comments (spam indicator)
    ];
  }

  /**
   * Detect if content is inappropriate or toxic
   * @param content - The comment content to analyze
   * @returns boolean - true if content is flagged as inappropriate
   */
  isContentInappropriate(content: string): boolean {
    const lowerContent = content.toLowerCase();

    // Check against offensive words
    for (const word of this.offensiveWords) {
      if (lowerContent.includes(word)) {
        return true;
      }
    }

    // Check against regex patterns
    for (const pattern of this.offensivePatterns) {
      if (pattern.test(content)) {
        return true;
      }
    }

    // Check for excessive caps (shouting)
    const capsRatio =
      (content.match(/[A-Z]/g) || []).length / content.length;
    if (capsRatio > 0.5 && content.length > 10) {
      return true;
    }

    return false;
  }
}

// Initialize the content moderator
const moderator = new ContentModerator();

/**
 * In-memory storage for comments and moderation data
 * In production, this would use a database
 */
interface Comment {
  id: string;
  text: string;
  timestamp: number;
  isFlagged: boolean;
}

const comments: Comment[] = [];
let commentIdCounter = 0;

/**
 * Get or create moderation statistics
 */
function getModerationStats() {
  const totalComments = comments.length;
  const flaggedComments = comments.filter((c) => c.isFlagged).length;
  const moderationLog = comments.map((c) => ({
    id: c.id,
    text: c.text,
    timestamp: c.timestamp,
    isFlagged: c.isFlagged,
  }));

  return {
    totalComments,
    flaggedComments,
    moderationLog,
  };
}

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// API ROUTES
// ==========================================

/**
 * Main page - serves the moderation dashboard
 */
app.get("/", (_req: Request, res: Response) => {
  res.sendFile(path.join(import.meta.dir, "public", "index.html"));
});

/**
 * POST /api/comments - Submit a new comment for moderation
 * The comment is automatically flagged if it contains inappropriate content
 */
app.post("/api/comments", (req: Request, res: Response) => {
  const { text } = req.body;

  // Validate input
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return res
      .status(400)
      .json({ success: false, message: "Comment text is required" });
  }

  // Check if comment exceeds reasonable length
  if (text.length > 1000) {
    return res
      .status(400)
      .json({ success: false, message: "Comment exceeds maximum length" });
  }

  // Analyze content with moderation filter
  const isFlagged = moderator.isContentInappropriate(text);

  // Create new comment object
  const comment: Comment = {
    id: `comment-${++commentIdCounter}`,
    text,
    timestamp: Date.now(),
    isFlagged,
  };

  // Store comment
  comments.push(comment);

  // Return response with moderation status
  res.status(201).json({
    success: true,
    message: isFlagged
      ? "Comment flagged as inappropriate"
      : "Comment posted successfully",
    comment,
  });
});

/**
 * GET /api/comments - Retrieve all comments
 */
app.get("/api/comments", (_req: Request, res: Response) => {
  res.json({ success: true, comments });
});

/**
 * GET /api/stats - Get moderation statistics and dashboard data
 */
app.get("/api/stats", (_req: Request, res: Response) => {
  const stats = getModerationStats();
  res.json({ success: true, ...stats });
});

/**
 * DELETE /api/comments/:id - Delete a comment
 */
app.delete("/api/comments/:id", (req: Request, res: Response) => {
  const { id } = req.params;
  const index = comments.findIndex((c) => c.id === id);

  if (index === -1) {
    return res.status(404).json({ success: false, message: "Comment not found" });
  }

  const deletedComment = comments.splice(index, 1)[0];
  res.json({
    success: true,
    message: "Comment deleted successfully",
    comment: deletedComment,
  });
});

/**
 * PATCH /api/comments/:id - Toggle flag status of a comment
 */
app.patch("/api/comments/:id", (req: Request, res: Response) => {
  const { id } = req.params;
  const comment = comments.find((c) => c.id === id);

  if (!comment) {
    return res.status(404).json({ success: false, message: "Comment not found" });
  }

  comment.isFlagged = !comment.isFlagged;
  res.json({
    success: true,
    message: "Comment flag status updated",
    comment,
  });
});

/**
 * GET /api/health - Health check endpoint
 */
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "content-moderation" });
});

app.listen(PORT, () => {
  console.log(`🚀 Content Moderation Server running on http://localhost:${PORT}`);
  console.log(`📊 Dashboard available at http://localhost:${PORT}`);
  console.log("📝 API Documentation available at /api/docs");
});
