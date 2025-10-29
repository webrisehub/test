import type { Request, Response } from "express";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const PORT = 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(__dirname, "..");

// Middleware
app.use(express.static(path.join(packageRoot, "public")));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get("/", (_req: Request, res: Response) => {
  res.sendFile(path.join(packageRoot, "public", "index.html"));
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
  console.log(`Server running on http://localhost:${PORT}`);
});
