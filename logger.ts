/**
 * Structured Logging Module
 * Provides comprehensive logging for all system events and moderation activities
 */

import winston from "winston";
import fs from "node:fs";
import path from "node:path";

// Ensure logs directory exists
const logsDir = "./logs";
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log levels
const logLevels = {
  fatal: 0,
  error: 1,
  warn: 2,
  info: 3,
  debug: 4,
};

// Create logger instance with multiple transports
export const logger = winston.createLogger({
  levels: logLevels,
  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.errors({ stack: true }),
    winston.format.metadata(),
    winston.format.json()
  ),
  defaultMeta: { service: "content-moderation" },
  transports: [
    // Error logs
    new winston.transports.File({
      filename: path.join(logsDir, "error.log"),
      level: "error",
      maxsize: 10485760, // 10MB
      maxFiles: 5,
    }),
    // Combined logs
    new winston.transports.File({
      filename: path.join(logsDir, "combined.log"),
      maxsize: 10485760, // 10MB
      maxFiles: 10,
    }),
  ],
});

// Add console transport in development
if (process.env.NODE_ENV !== "production") {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : "";
          return `[${timestamp}] ${level}: ${message} ${metaStr}`;
        })
      ),
    })
  );
}

/**
 * Log authentication event
 * @param userId - User ID
 * @param event - Event type (login, logout, failed_login, etc.)
 * @param metadata - Additional metadata
 */
export function logAuthEvent(
  userId: string,
  event: string,
  metadata?: Record<string, unknown>
): void {
  logger.info(`Authentication event: ${event}`, {
    userId,
    event,
    ...metadata,
  });
}

/**
 * Log moderation action
 * @param userId - Content author ID
 * @param action - Moderation action (flag, approve, reject, etc.)
 * @param contentId - ID of flagged content
 * @param metadata - Additional metadata
 */
export function logModerationAction(
  userId: string,
  action: string,
  contentId: string,
  metadata?: Record<string, unknown>
): void {
  logger.info(`Moderation action: ${action}`, {
    userId,
    contentId,
    action,
    ...metadata,
  });
}

/**
 * Log API access
 * @param userId - User ID or 'anonymous'
 * @param endpoint - API endpoint
 * @param method - HTTP method
 * @param statusCode - Response status code
 * @param metadata - Additional metadata
 */
export function logApiAccess(
  userId: string,
  endpoint: string,
  method: string,
  statusCode: number,
  metadata?: Record<string, unknown>
): void {
  logger.info(`API access: ${method} ${endpoint}`, {
    userId,
    endpoint,
    method,
    statusCode,
    ...metadata,
  });
}

/**
 * Log system event
 * @param event - Event type
 * @param message - Event message
 * @param metadata - Additional metadata
 */
export function logSystemEvent(
  event: string,
  message: string,
  metadata?: Record<string, unknown>
): void {
  logger.info(`System event: ${event}`, {
    event,
    message,
    ...metadata,
  });
}

/**
 * Log security incident
 * @param incident - Incident type
 * @param severity - Severity level (low, medium, high, critical)
 * @param metadata - Additional metadata
 */
export function logSecurityIncident(
  incident: string,
  severity: "low" | "medium" | "high" | "critical",
  metadata?: Record<string, unknown>
): void {
  const logLevel = severity === "critical" ? "fatal" : severity === "high" ? "error" : "warn";
  logger[logLevel as keyof typeof logger](`Security incident: ${incident}`, {
    incident,
    severity,
    ...metadata,
  });
}

/**
 * Log database operation
 * @param operation - Operation type (create, read, update, delete)
 * @param table - Table name
 * @param metadata - Additional metadata
 */
export function logDatabaseOperation(
  operation: string,
  table: string,
  metadata?: Record<string, unknown>
): void {
  logger.debug(`Database operation: ${operation} on ${table}`, {
    operation,
    table,
    ...metadata,
  });
}

export default logger;
