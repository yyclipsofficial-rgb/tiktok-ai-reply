import "dotenv/config";
import express from "express";
import { makeReply } from "./reply-engine.js";

const app = express();
app.use(express.json({ limit: "256kb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, mode: process.env.APP_MODE ?? "dry-run" });
});

// Local test endpoint. It generates a suggested reply but never posts to TikTok.
app.post("/test/reply", (req, res) => {
  const { comment } = req.body ?? {};
  if (typeof comment !== "string") {
    return res.status(400).json({ error: "comment must be a string" });
  }
  return res.json({ ...makeReply(comment), posted: false });
});

// TikTok webhook integration is intentionally not activated until an authorized,
// documented API integration and its signature verification are configured.
app.post("/webhook/tiktok", (_req, res) => {
  return res.status(501).json({
    accepted: false,
    message: "TikTok integration is not configured. Use an authorized API adapter."
  });
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`Reply service listening on port ${port}`));
