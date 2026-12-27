import "dotenv/config";
import express from "express";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { makeReply, classifyComment } from "./reply-engine.js";

const dashboardUser = process.env.DASHBOARD_USER;
const dashboardPassword = process.env.DASHBOARD_PASSWORD;
if (!dashboardUser || !dashboardPassword || dashboardPassword.length < 24) {
  throw new Error("DASHBOARD_USER and a strong DASHBOARD_PASSWORD (24+ characters) are required.");
}

const app = express();
app.disable("x-powered-by");
const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || path.join(here, "../data");
const dataFile = path.join(dataDir, "comments.json");
fs.mkdirSync(dataDir, { recursive: true });
let saved = [];
try {
  saved = JSON.parse(fs.readFileSync(dataFile, "utf8"));
  if (!Array.isArray(saved)) saved = [];
} catch {}
const comments = new Map(saved.map((x) => [x.id, x]));
function persist() {
  fs.writeFileSync(dataFile, JSON.stringify([...comments.values()], null, 2), "utf8");
}
function safeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

// Keep the health endpoint public for Railway; protect the dashboard and every data/API route.
app.get("/health", (_req, res) => res.json({ ok: true, mode: "dry-run", integration: "disabled" }));
app.use((req, res, next) => {
  const header = req.headers.authorization || "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
      const split = decoded.indexOf(":");
      if (split >= 0) {
        const user = decoded.slice(0, split);
        const password = decoded.slice(split + 1);
        if (safeEqual(user, dashboardUser) && safeEqual(password, dashboardPassword)) return next();
      }
    } catch {}
  }
  res.set("WWW-Authenticate", 'Basic realm="TikTok AI Reply", charset="UTF-8"');
  res.set("Cache-Control", "no-store");
  return res.status(401).send("Authentication required");
});

app.use(express.json({ limit: "256kb" }));
app.use(express.static(path.join(here, "../public")));
app.get("/api/comments", (_req, res) =>
  res.json([...comments.values()].sort((a, b) => b.createdAt - a.createdAt))
);
app.get("/api/stats", (_req, res) => {
  const all = [...comments.values()];
  res.json({
    total: all.length,
    pending: all.filter((x) => x.status === "pending").length,
    approved: all.filter((x) => x.status === "approved").length,
    moderated: all.filter((x) => x.status === "moderated").length
  });
});
app.post("/api/comments", (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) return res.status(400).json({ error: "اكتب التعليق الأول." });
  if (text.length > 2000) return res.status(400).json({ error: "التعليق طويل جدًا." });
  const id = String(req.body?.id || `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  if (comments.has(id)) return res.status(409).json({ error: "التعليق موجود بالفعل." });
  const result = makeReply(text, { dedupe: false });
  const item = {
    id,
    text,
    reply: result.reply || "",
    category: result.category || classifyComment(text),
    status: result.action === "moderate" ? "moderated" : result.action === "ignore" ? "ignored" : "pending",
    createdAt: Date.now()
  };
  comments.set(id, item);
  persist();
  return res.status(201).json(item);
});
app.post("/api/comments/:id/:action", (req, res) => {
  const item = comments.get(req.params.id);
  if (!item) return res.status(404).json({ error: "التعليق غير موجود." });
  if (req.params.action === "approve") {
    if (item.status !== "pending") return res.status(409).json({ error: "التعليق ليس قيد المراجعة." });
    item.status = "approved";
    item.note = "موافقة محلية فقط؛ لم يتم النشر على TikTok.";
  } else if (req.params.action === "reject") {
    item.status = "rejected";
  } else if (req.params.action === "regenerate") {
    const result = makeReply(item.text, { dedupe: false });
    if (result.action !== "reply") return res.status(422).json({ error: "لا يمكن اقتراح رد." });
    item.reply = result.reply;
    item.status = "pending";
  } else {
    return res.status(404).json({ error: "إجراء غير معروف." });
  }
  persist();
  return res.json(item);
});
app.post("/webhook/tiktok", (_req, res) =>
  res.status(501).json({ accepted: false, message: "Integration disabled pending a permitted provider and webhook verification." })
);

const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => console.log(`Dashboard listening on port ${port}`));
