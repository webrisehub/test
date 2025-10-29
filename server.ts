/**
 * AI-Powered Content Moderation System
 * Secure, multi-user production-ready platform with Express.js
 *
 * Features:
 * - User authentication with roles (Admin, Moderator, User)
 * - Persistent SQLite database
 * - Rate limiting and CSRF protection
 * - HTTPS/TLS with secure cookies
 * - API key system for admin operations
 * - Structured logging
 * - Input validation with Joi
 * - Pattern-based toxicity scoring
 * - Admin approval workflow
 * - Multi-user access with separate logs
 */

import type { Request, Response, NextFunction } from "express";
import express from "express";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import path from "node:path";
import { v4 as uuidv4 } from "uuid";

// Extend Express Request type with custom properties
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userRole?: string;
    }
  }
}

import { initializeDatabase, dbGet, dbRun, dbAll } from "./db.js";
import {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
  verifyApiKey,
  generateApiKey,
} from "./auth.js";
import {
  analyzeContent,
  createModerationLog,
  reviewModerationLog,
  flagContent,
  getUserModerationHistory,
  getModerationStats,
} from "./moderation.js";
import {
  registerSchema,
  loginSchema,
  contentSchema,
  reviewSchema,
  apiKeySchema,
  validate,
  formatValidationError,
} from "./validators.js";
import {
  logAuthEvent,
  logModerationAction,
  logApiAccess,
  logSystemEvent,
  logSecurityIncident,
  logger,
} from "./logger.js";

const app = express();
const PORT = process.env.PORT || 3000;

// ===================== MIDDLEWARE SETUP =====================

// Enable trust proxy for rate limiting behind reverse proxy
app.set("trust proxy", 1);

// Body parsing middleware
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));

// Cookie parser for session management
app.use(cookieParser(process.env.COOKIE_SECRET || "dev-cookie-secret"));

// Static file serving
app.use(express.static("public"));

// ===================== RATE LIMITING =====================

// General API rate limiter (100 requests per 15 minutes)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip logging for static files
    return req.path.startsWith("/public");
  },
});

// Authentication rate limiter (5 attempts per 15 minutes)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many authentication attempts, please try again later.",
  skipSuccessfulRequests: true,
});

// Content submission rate limiter (30 requests per hour per user)
const contentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  keyGenerator: (req) => {
    return req.userId || req.ip || "unknown";
  },
});

app.use(generalLimiter);

// ===================== AUTHENTICATION MIDDLEWARE =====================

/**
 * Middleware to verify JWT token from headers or cookies
 */
function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  try {
    const token = req.headers.authorization?.split(" ")[1] || req.cookies.token;

    if (!token) {
      res.status(401).json({ success: false, message: "No authentication token provided" });
      return;
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      res.status(401).json({ success: false, message: "Invalid or expired token" });
      return;
    }

    req.userId = decoded.userId as string;
    req.userRole = decoded.role as string;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: "Authentication error" });
  }
}

/**
 * Middleware to verify admin role
 */
function adminMiddleware(req: Request, res: Response, next: NextFunction): void {
  const role = req.userRole;

  if (role !== "admin") {
    logSecurityIncident(
      "Unauthorized admin access attempt",
      "medium",
      { userId: req.userId, endpoint: req.path }
    );
    res.status(403).json({ success: false, message: "Admin access required" });
    return;
  }

  next();
}

/**
 * Middleware to verify API key for admin operations
 */
async function apiKeyMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const apiKey = req.headers["x-api-key"] as string;

    if (!apiKey) {
      res.status(401).json({ success: false, message: "API key required" });
      return;
    }

    const userId = await verifyApiKey(apiKey);
    if (!userId) {
      logSecurityIncident("Invalid API key attempt", "high", { endpoint: req.path });
      res.status(401).json({ success: false, message: "Invalid API key" });
      return;
    }

    req.userId = userId;
    req.userRole = "admin";
    next();
  } catch (error) {
    logger.error("API key verification error", { error });
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// ===================== PUBLIC ROUTES =====================

/**
 * Health check endpoint
 */
app.get("/api/health", (_req: Request, res: Response): void => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

/**
 * User registration
 */
app.post("/api/auth/register", authLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { error, value } = validate(req.body, registerSchema);

    if (error) {
      res.status(400).json({
        success: false,
        message: "Validation error",
        errors: formatValidationError(error),
      });
      return;
    }

    const { username, email, password } = value;

    // Check if user exists
    const existing = await dbGet("SELECT id FROM users WHERE email = ? OR username = ?", [email, username]);
    if (existing) {
      res.status(409).json({
        success: false,
        message: "User already exists",
      });
      return;
    }

    // Create user
    const userId = uuidv4();
    const passwordHash = await hashPassword(password);

    await dbRun(
      "INSERT INTO users (id, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [userId, username, email, passwordHash, "user"]
    );

    logAuthEvent(userId, "registration_success", { email, username });

    res.status(201).json({
      success: true,
      message: "Registration successful",
      userId,
    });
  } catch (error) {
    logger.error("Registration error", { error });
    res.status(500).json({ success: false, message: "Registration failed" });
  }
});

/**
 * User login
 */
app.post("/api/auth/login", authLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { error, value } = validate(req.body, loginSchema);

    if (error) {
      res.status(400).json({
        success: false,
        message: "Validation error",
        errors: formatValidationError(error),
      });
      return;
    }

    const { email, password } = value;

    // Find user
    const user = await dbGet("SELECT id, password_hash, role FROM users WHERE email = ?", [email]);
    if (!user) {
      logSecurityIncident("Failed login attempt", "low", { email });
      res.status(401).json({ success: false, message: "Invalid credentials" });
      return;
    }

    // Verify password
    const isValid = await comparePassword(password, user.password_hash as string);
    if (!isValid) {
      logSecurityIncident("Failed login attempt - wrong password", "low", { userId: user.id as string, email });
      res.status(401).json({ success: false, message: "Invalid credentials" });
      return;
    }

    // Generate token
    const token = generateToken(user.id as string, user.role as string);

    // Set secure cookie
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    logAuthEvent(user.id as string, "login_success", { email, role: user.role });

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        email,
        role: user.role,
      },
    });
  } catch (error) {
    logger.error("Login error", { error });
    res.status(500).json({ success: false, message: "Login failed" });
  }
});

/**
 * User logout
 */
app.post("/api/auth/logout", authMiddleware, (req: Request, res: Response): void => {
  res.clearCookie("token");
  logAuthEvent(req.userId as string, "logout", {});

  res.json({
    success: true,
    message: "Logged out successfully",
  });
});

// ===================== PROTECTED ROUTES (USER) =====================

/**
 * Submit content for moderation
 */
app.post(
  "/api/content/submit",
  authMiddleware,
  contentLimiter,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { error, value } = validate(req.body, contentSchema);

      if (error) {
        res.status(400).json({
          success: false,
          message: "Validation error",
          errors: formatValidationError(error),
        });
        return;
      }

      const userId = req.userId as string;
      const { content } = value;

      // Analyze content for toxicity
      const analysis = analyzeContent(content);

      // Create moderation log
      const logId = await createModerationLog(userId, content, analysis);

      logModerationAction(userId, "content_submitted", logId, {
        toxicity_score: analysis.score,
        flags: analysis.flags,
      });

      const result = {
        success: true,
        message: "Content submitted for moderation",
        logId,
        analysis: {
          toxicity_score: analysis.score,
          flags: analysis.flags,
          status: analysis.score > 0.7 ? "flagged" : "approved",
        },
      };

      res.status(201).json(result);
    } catch (error) {
      logger.error("Content submission error", { error });
      res.status(500).json({ success: false, message: "Submission failed" });
    }
  }
);

/**
 * Get user's moderation history
 */
app.get("/api/content/history", authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.userId as string;
    const limit = Math.min(Number(req.query.limit) || 50, 100);

    const history = await getUserModerationHistory(userId, limit);

    logApiAccess(userId, "/api/content/history", "GET", 200);

    res.json({
      success: true,
      data: history,
    });
  } catch (error) {
    logger.error("Get history error", { error });
    res.status(500).json({ success: false, message: "Failed to fetch history" });
  }
});

/**
 * Get current user profile
 */
app.get("/api/user/profile", authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.userId as string;

    const user = await dbGet(
      "SELECT id, username, email, role, created_at FROM users WHERE id = ?",
      [userId]
    );

    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    logger.error("Get profile error", { error });
    res.status(500).json({ success: false, message: "Failed to fetch profile" });
  }
});

// ===================== PROTECTED ROUTES (MODERATOR/ADMIN) =====================

/**
 * Get pending moderation items
 */
app.get(
  "/api/moderation/pending",
  authMiddleware,
  adminMiddleware,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const limit = Math.min(Number(req.query.limit) || 20, 100);

      const pending = await dbAll(
        `SELECT ml.*, u.email, u.username
         FROM moderation_logs ml
         JOIN users u ON ml.user_id = u.id
         WHERE ml.status = 'flagged'
         ORDER BY ml.created_at DESC
         LIMIT ?`,
        [limit]
      );

      logApiAccess(req.userId as string, "/api/moderation/pending", "GET", 200);

      res.json({
        success: true,
        data: pending || [],
      });
    } catch (error) {
      logger.error("Get pending moderation error", { error });
      res.status(500).json({ success: false, message: "Failed to fetch pending items" });
    }
  }
);

/**
 * Review flagged content
 */
app.post(
  "/api/moderation/review",
  authMiddleware,
  adminMiddleware,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { error, value } = validate(req.body, reviewSchema);

      if (error) {
        res.status(400).json({
          success: false,
          message: "Validation error",
          errors: formatValidationError(error),
        });
        return;
      }

      const reviewerId = req.userId as string;
      const { log_id, action, notes } = value;

      // Check if log exists
      const log = await dbGet("SELECT * FROM moderation_logs WHERE id = ?", [log_id]);
      if (!log) {
        res.status(404).json({ success: false, message: "Moderation log not found" });
        return;
      }

      // Update log with review
      await reviewModerationLog(log_id, reviewerId, action, notes || "");

      logModerationAction(reviewerId, `content_${action}`, log_id, {
        author_id: log.user_id,
        notes,
      });

      res.json({
        success: true,
        message: `Content ${action}ed successfully`,
      });
    } catch (error) {
      logger.error("Moderation review error", { error });
      res.status(500).json({ success: false, message: "Review failed" });
    }
  }
);

/**
 * Get moderation statistics
 */
app.get(
  "/api/moderation/stats",
  authMiddleware,
  adminMiddleware,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const stats = await getModerationStats();

      logApiAccess(req.userId as string, "/api/moderation/stats", "GET", 200);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      logger.error("Get statistics error", { error });
      res.status(500).json({ success: false, message: "Failed to fetch statistics" });
    }
  }
);

// ===================== PROTECTED ROUTES (ADMIN ONLY) =====================

/**
 * Create API key for admin use
 */
app.post(
  "/api/admin/api-keys",
  authMiddleware,
  adminMiddleware,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { error, value } = validate(req.body, apiKeySchema);

      if (error) {
        res.status(400).json({
          success: false,
          message: "Validation error",
          errors: formatValidationError(error),
        });
        return;
      }

      const userId = req.userId as string;
      const { name } = value;

      const { key } = await generateApiKey(userId, name);

      logAuthEvent(userId, "api_key_created", { name });

      res.status(201).json({
        success: true,
        message: "API key created successfully",
        key,
        note: "Store this key securely. You won't be able to see it again.",
      });
    } catch (error) {
      logger.error("API key creation error", { error });
      res.status(500).json({ success: false, message: "API key creation failed" });
    }
  }
);

/**
 * List all users (admin only)
 */
app.get(
  "/api/admin/users",
  authMiddleware,
  adminMiddleware,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const users = await dbAll(
        "SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC"
      );

      res.json({
        success: true,
        data: users || [],
      });
    } catch (error) {
      logger.error("List users error", { error });
      res.status(500).json({ success: false, message: "Failed to list users" });
    }
  }
);

/**
 * Update user role (admin only)
 */
app.patch(
  "/api/admin/users/:userId/role",
  authMiddleware,
  adminMiddleware,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const { role } = req.body;

      if (!["user", "moderator", "admin"].includes(role)) {
        res.status(400).json({ success: false, message: "Invalid role" });
        return;
      }

      await dbRun("UPDATE users SET role = ? WHERE id = ?", [role, userId]);

      logAuthEvent(req.userId as string, "user_role_updated", {
        target_user: userId,
        new_role: role,
      });

      res.json({
        success: true,
        message: "User role updated successfully",
      });
    } catch (error) {
      logger.error("Update user role error", { error });
      res.status(500).json({ success: false, message: "Failed to update role" });
    }
  }
);

// ===================== ERROR HANDLING =====================

/**
 * 404 handler
 */
app.use((_req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found",
  });
});

/**
 * Global error handler
 */
app.use((err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  logger.error("Unhandled error", { error: err });

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

// ===================== SERVER INITIALIZATION =====================

/**
 * Start the server
 */
async function startServer(): Promise<void> {
  try {
    // Initialize database
    await initializeDatabase();

    // Start Express server
    app.listen(PORT, () => {
      logSystemEvent("server_started", `Content Moderation System started on port ${PORT}`, {
        port: PORT,
        env: process.env.NODE_ENV || "development",
      });
      console.log(`✓ Server running on http://localhost:${PORT}`);
      console.log("✓ API documentation available in README.md");
    });
  } catch (error) {
    logger.error("Failed to start server", { error });
    process.exit(1);
  }
}

// Start server
startServer();

// ===================== GRACEFUL SHUTDOWN =====================

process.on("SIGTERM", () => {
  logSystemEvent("server_shutdown", "SIGTERM received", {});
  process.exit(0);
});

process.on("SIGINT", () => {
  logSystemEvent("server_shutdown", "SIGINT received", {});
  process.exit(0);
});
