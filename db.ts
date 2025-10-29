/**
 * Database Module
 * Handles SQLite3 database initialization and schema setup
 * Supports users, roles, API keys, moderation logs, and flagged content
 */

import sqlite3 from "sqlite3";

const db = new sqlite3.Database(":memory:");

// Promisified database operations for async/await support
export function dbAll(sql: string, params?: unknown[]): Promise<Record<string, unknown>[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, params || [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

export function dbGet(sql: string, params?: unknown[]): Promise<Record<string, unknown> | undefined> {
  return new Promise((resolve, reject) => {
    db.get(sql, params || [], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

export function dbRun(sql: string, params?: unknown[]): Promise<void> {
  return new Promise((resolve, reject) => {
    db.run(sql, params || [], (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

/**
 * Initialize database schema
 * Creates tables for users, roles, API keys, and moderation logs
 */
export async function initializeDatabase(): Promise<void> {
  try {
    // Users table with authentication support
    await dbRun(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        api_key TEXT UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Moderation logs table for tracking all moderation activities
    await dbRun(`
      CREATE TABLE IF NOT EXISTS moderation_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        content TEXT NOT NULL,
        toxicity_score REAL,
        status TEXT DEFAULT 'pending',
        reviewed_by TEXT,
        reviewed_at DATETIME,
        action TEXT,
        reason TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (reviewed_by) REFERENCES users(id)
      )
    `);

    // API keys table for admin-level operations
    await dbRun(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        key_hash TEXT NOT NULL,
        name TEXT,
        last_used DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Flagged content table for content requiring review
    await dbRun(`
      CREATE TABLE IF NOT EXISTS flagged_content (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        content TEXT NOT NULL,
        reason TEXT,
        toxicity_score REAL,
        flagged_by TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        admin_notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (flagged_by) REFERENCES users(id)
      )
    `);

    // Session management table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    console.log("✓ Database initialized successfully");
  } catch (error) {
    console.error("✗ Database initialization error:", error);
    throw error;
  }
}

/**
 * Close database connection
 */
export function closeDatabase(): void {
  db.close();
}

export default db;
