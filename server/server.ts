import type { Request, Response } from "express";
import express from "express";
import cors from "cors";
import "dotenv/config";

// Load environment variables
const PORT = Number.parseInt(process.env.PORT || "5000", 10);
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

const app = express();

// Middleware
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get("/", (_req: Request, res: Response) => {
  res.json({ message: "Backend API server is running" });
});

app.post("/api/login", (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Simple validation
  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "Email and password are required" });
  }

  // Simple authentication (in production, use proper database and hashing)
  if (email === "user@example.com" && password === "password123") {
    return res.json({
      success: true,
      message: "Login successful",
      token: "jwt-token-here",
    });
  }

  res.status(401).json({ success: false, message: "Invalid credentials" });
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
