/**
 * Content Moderation Engine
 * Analyzes content for offensive language and toxicity
 * Uses pattern-based scoring and offensive word database
 */

import { v4 as uuidv4 } from "uuid";
import { dbRun, dbGet, dbAll } from "./db.js";

// Expanded offensive word database with various patterns
const OFFENSIVE_WORDS = new Set([
  // Common offensive terms (sample - expand as needed)
  "badword", "offensive", "insult", "derogatory",
  "hate", "violence", "threat", "slur",
  // Add more words as needed for production
]);

// Pattern-based toxicity indicators
const TOXICITY_PATTERNS = [
  { pattern: /!!!+/g, score: 0.1, name: "excessive_exclamation" },
  { pattern: /\?\?+/g, score: 0.1, name: "excessive_question" },
  { pattern: /[A-Z]{5,}/g, score: 0.15, name: "excessive_caps" },
  { pattern: /[*@#$%^&]+/g, score: 0.1, name: "special_characters" },
  { pattern: /\b(?:hate|kill|die|destroy)\b/gi, score: 0.3, name: "violent_language" },
  { pattern: /\b(?:stupid|idiot|moron|fool)\b/gi, score: 0.25, name: "personal_attacks" },
  { pattern: /\b(?:racist|sexist|bigot)\b/gi, score: 0.4, name: "discriminatory_language" },
];

export interface ModerationResult {
  id: string;
  content: string;
  toxicity_score: number;
  flags: string[];
  requires_review: boolean;
  status: "approved" | "flagged" | "requires_review";
  timestamp: string;
}

export interface ToxicityAnalysis {
  score: number;
  flags: string[];
  details: Record<string, number>;
}

/**
 * Analyze content for toxicity
 * @param content - Content to analyze
 * @returns Toxicity analysis with score and flags
 */
export function analyzeContent(content: string): ToxicityAnalysis {
  let score = 0;
  const flags: string[] = [];
  const details: Record<string, number> = {};

  const lowerContent = content.toLowerCase();

  // Check for offensive words
  for (const word of OFFENSIVE_WORDS) {
    const regex = new RegExp(`\\b${word}\\b`, "gi");
    const matches = lowerContent.match(regex);
    if (matches && matches.length > 0) {
      score += 0.2 * matches.length;
      flags.push(`offensive_word: ${word}`);
      details[`offensive_word_${word}`] = matches.length;
    }
  }

  // Apply pattern-based scoring
  for (const { pattern, score: patternScore, name } of TOXICITY_PATTERNS) {
    const matches = content.match(pattern);
    if (matches && matches.length > 0) {
      const increment = patternScore * Math.min(matches.length, 3);
      score += increment;
      flags.push(`${name} (${matches.length})`);
      details[name] = increment;
    }
  }

  // Normalize score to 0-1 range
  score = Math.min(score, 1);

  return { score, flags, details };
}

/**
 * Create moderation log entry
 * @param userId - User ID of content author
 * @param content - Content being moderated
 * @param analysis - Toxicity analysis result
 * @returns Moderation log entry ID
 */
export async function createModerationLog(
  userId: string,
  content: string,
  analysis: ToxicityAnalysis
): Promise<string> {
  const id = uuidv4();
  const status = analysis.score > 0.7 ? "flagged" : "approved";

  await dbRun(
    `INSERT INTO moderation_logs
    (id, user_id, content, toxicity_score, status)
    VALUES (?, ?, ?, ?, ?)`,
    [id, userId, content, analysis.score, status]
  );

  return id;
}

/**
 * Review flagged content (admin only)
 * @param logId - Moderation log ID
 * @param reviewedBy - Admin user ID
 * @param action - approve, reject, or escalate
 * @param reason - Reason for action
 * @returns Updated log entry
 */
export async function reviewModerationLog(
  logId: string,
  reviewedBy: string,
  action: "approve" | "reject" | "escalate",
  reason: string
): Promise<Record<string, unknown> | undefined> {
  await dbRun(
    `UPDATE moderation_logs
    SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, action = ?, reason = ?
    WHERE id = ?`,
    [action === "approve" ? "approved" : action === "reject" ? "rejected" : "escalated", reviewedBy, action, reason, logId]
  );

  return dbGet("SELECT * FROM moderation_logs WHERE id = ?", [logId]);
}

/**
 * Flag content for manual review
 * @param userId - User ID of content author
 * @param content - Content to flag
 * @param reason - Reason for flagging
 * @param toxicityScore - Calculated toxicity score
 * @param flaggedBy - User ID who flagged
 * @returns Flagged content ID
 */
export async function flagContent(
  userId: string,
  content: string,
  reason: string,
  toxicityScore: number,
  flaggedBy: string
): Promise<string> {
  const id = uuidv4();

  await dbRun(
    `INSERT INTO flagged_content
    (id, user_id, content, reason, toxicity_score, flagged_by, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, userId, content, reason, toxicityScore, flaggedBy, "pending"]
  );

  return id;
}

/**
 * Get pending moderation items
 * @param limit - Number of items to return
 * @returns List of pending moderation logs
 */
export async function getPendingModerations(limit = 20): Promise<Record<string, unknown>[]> {
  return dbAll(
    `SELECT * FROM moderation_logs
    WHERE status = 'flagged'
    ORDER BY created_at DESC
    LIMIT ?`,
    [limit]
  );
}

/**
 * Get moderation history for user
 * @param userId - User ID
 * @param limit - Number of items to return
 * @returns Moderation history for user
 */
export async function getUserModerationHistory(
  userId: string,
  limit = 50
): Promise<Record<string, unknown>[]> {
  return dbAll(
    `SELECT * FROM moderation_logs
    WHERE user_id = ?
    ORDER BY created_at DESC
    LIMIT ?`,
    [userId, limit]
  );
}

/**
 * Get moderation statistics
 * @returns Statistics about moderation system
 */
export async function getModerationStats(): Promise<Record<string, unknown>> {
  const total = await dbGet("SELECT COUNT(*) as count FROM moderation_logs");
  const flagged = await dbGet("SELECT COUNT(*) as count FROM moderation_logs WHERE status = 'flagged'");
  const approved = await dbGet("SELECT COUNT(*) as count FROM moderation_logs WHERE status = 'approved'");
  const avgToxicity = await dbGet("SELECT AVG(toxicity_score) as avg FROM moderation_logs WHERE toxicity_score IS NOT NULL");

  return {
    total: total?.count || 0,
    flagged: flagged?.count || 0,
    approved: approved?.count || 0,
    avg_toxicity: avgToxicity?.avg || 0,
  };
}
