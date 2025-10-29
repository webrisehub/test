/**
 * Authentication & Security Module
 * Handles password hashing, JWT token generation, and session management
 */

import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { dbGet, dbRun } from "./db.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-key-change-in-production";
const JWT_EXPIRY = "7d";
const SALT_ROUNDS = 10;

/**
 * Hash password using bcryptjs
 * @param password - Plain text password
 * @returns Promise of hashed password
 */
export async function hashPassword(password: string): Promise<string> {
  return bcryptjs.hash(password, SALT_ROUNDS);
}

/**
 * Compare password with hash
 * @param password - Plain text password
 * @param hash - Hashed password
 * @returns Promise of boolean indicating match
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcryptjs.compare(password, hash);
}

/**
 * Generate JWT token
 * @param userId - User ID
 * @param role - User role
 * @returns JWT token string
 */
export function generateToken(userId: string, role: string): string {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

/**
 * Verify JWT token
 * @param token - JWT token string
 * @returns Decoded token or null if invalid
 */
export function verifyToken(token: string): Record<string, unknown> | null {
  try {
    return jwt.verify(token, JWT_SECRET) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Generate API key for admin operations
 * @param userId - User ID
 * @returns API key hash and plain key
 */
export async function generateApiKey(userId: string, name: string): Promise<{ key: string; keyHash: string }> {
  const key = `${uuidv4()}-${Date.now()}`;
  const keyHash = await hashPassword(key);

  const id = uuidv4();
  await dbRun(
    "INSERT INTO api_keys (id, user_id, key_hash, name) VALUES (?, ?, ?, ?)",
    [id, userId, keyHash, name]
  );

  return { key, keyHash };
}

/**
 * Verify API key
 * @param key - API key string
 * @returns User ID if valid, null otherwise
 */
export async function verifyApiKey(key: string): Promise<string | null> {
  const apiKeyEntry = await dbGet(
    "SELECT user_id, key_hash FROM api_keys WHERE user_id IN (SELECT id FROM users WHERE role = ?)",
    ["admin"]
  );

  if (!apiKeyEntry) {
    return null;
  }

  const isValid = await comparePassword(key, apiKeyEntry.key_hash as string);
  if (isValid) {
    // Update last used timestamp
    await dbRun(
      "UPDATE api_keys SET last_used = CURRENT_TIMESTAMP WHERE key_hash = ?",
      [apiKeyEntry.key_hash]
    );
    return apiKeyEntry.user_id as string | null;
  }

  return null;
}

/**
 * Generate secure session token
 * @returns Session token string
 */
export function generateSessionToken(): string {
  return uuidv4();
}
