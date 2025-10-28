import type { Request, Response } from "express";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const PORT = 3000;

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// In-memory statistics storage
const statistics = {
  successLogins: 0,
  failedLogins: 0,
  history: [] as Array<{ timestamp: number; type: "success" | "failure" }>,
};

// Routes
app.get("/", (_req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/dashboard", (_req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

app.post("/api/login", (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Simple validation
  if (!email || !password) {
    statistics.failedLogins++;
    statistics.history.push({ timestamp: Date.now(), type: "failure" });
    return res.status(400).json({ success: false, message: "Email and password are required" });
  }

  // Simple authentication (in production, use proper database and hashing)
  if (email === "user@example.com" && password === "password123") {
    statistics.successLogins++;
    statistics.history.push({ timestamp: Date.now(), type: "success" });
    return res.json({
      success: true,
      message: "Login successful",
      token: "jwt-token-here",
    });
  }

  statistics.failedLogins++;
  statistics.history.push({ timestamp: Date.now(), type: "failure" });
  res.status(401).json({ success: false, message: "Invalid credentials" });
});

app.get("/api/statistics", (_req: Request, res: Response) => {
  // Calculate statistics for the last 24 hours
  const now = Date.now();
  const twentyFourHoursAgo = now - 24 * 60 * 60 * 1000;

  const recentHistory = statistics.history.filter((item) => item.timestamp > twentyFourHoursAgo);

  const successCount = recentHistory.filter((item) => item.type === "success").length;
  const failureCount = recentHistory.filter((item) => item.type === "failure").length;

  res.json({
    successLogins: statistics.successLogins,
    failedLogins: statistics.failedLogins,
    recentSuccess: successCount,
    recentFailure: failureCount,
    totalAttempts: statistics.history.length,
  });
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
