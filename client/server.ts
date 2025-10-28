import express from "express";
import path from "node:path";
import type { Request, Response } from "express";
import "dotenv/config";

const app = express();
const PORT = Number.parseInt(process.env.CLIENT_PORT || "3000", 10);

// Serve static files from the client directory
app.use(express.static(import.meta.dir));

// Serve index.html for all routes (SPA)
app.get("*", (_req: Request, res: Response) => {
  res.sendFile(path.join(import.meta.dir, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Client server running on http://localhost:${PORT}`);
});
