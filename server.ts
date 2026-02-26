import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const db = new Database("branding.db");

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS persona (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    uvp TEXT,
    expertise TEXT,
    strengths TEXT,
    positioning TEXT,
    target_audience TEXT,
    tone_description TEXT,
    keywords TEXT
  );

  CREATE TABLE IF NOT EXISTS training_content (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT,
    type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS content_drafts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    body TEXT,
    type TEXT,
    status TEXT,
    scheduled_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS interactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_name TEXT,
    platform TEXT,
    content TEXT,
    sentiment TEXT,
    response TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS competitors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    strengths TEXT,
    weaknesses TEXT,
    strategy TEXT
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.get("/api/persona", (req, res) => {
    const persona = db.prepare("SELECT * FROM persona ORDER BY id DESC LIMIT 1").get();
    res.json(persona || {});
  });

  app.post("/api/persona", (req, res) => {
    const { name, uvp, expertise, strengths, positioning, target_audience, tone_description, keywords } = req.body;
    const existing = db.prepare("SELECT id FROM persona LIMIT 1").get() as { id: number } | undefined;
    
    if (existing) {
      db.prepare(`
        UPDATE persona SET 
        name = ?, uvp = ?, expertise = ?, strengths = ?, positioning = ?, target_audience = ?, tone_description = ?, keywords = ?
        WHERE id = ?
      `).run(name, uvp, expertise, strengths, positioning, target_audience, tone_description, keywords, existing.id);
      db.prepare("INSERT INTO audit_logs (action, details) VALUES (?, ?)").run("Update Persona", `Updated persona for ${name}`);
    } else {
      db.prepare(`
        INSERT INTO persona (name, uvp, expertise, strengths, positioning, target_audience, tone_description, keywords)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(name, uvp, expertise, strengths, positioning, target_audience, tone_description, keywords);
      db.prepare("INSERT INTO audit_logs (action, details) VALUES (?, ?)").run("Create Persona", `Created initial persona for ${name}`);
    }
    res.json({ success: true });
  });

  app.get("/api/training", (req, res) => {
    const content = db.prepare("SELECT * FROM training_content ORDER BY created_at DESC").all();
    res.json(content);
  });

  app.post("/api/training", (req, res) => {
    const { content, type } = req.body;
    db.prepare("INSERT INTO training_content (content, type) VALUES (?, ?)").run(content, type);
    db.prepare("INSERT INTO audit_logs (action, details) VALUES (?, ?)").run("Add Training", `Added ${type} content`);
    res.json({ success: true });
  });

  app.get("/api/drafts", (req, res) => {
    const { type, search } = req.query;
    let query = "SELECT * FROM content_drafts";
    const params: any[] = [];
    const conditions: string[] = [];

    if (type) {
      conditions.push("type = ?");
      params.push(type);
    }
    if (search) {
      conditions.push("(title LIKE ? OR body LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }
    query += " ORDER BY created_at DESC";

    const drafts = db.prepare(query).all(...params);
    res.json(drafts);
  });

  app.post("/api/drafts", (req, res) => {
    const { title, body, type, status, scheduled_at } = req.body;
    db.prepare("INSERT INTO content_drafts (title, body, type, status, scheduled_at) VALUES (?, ?, ?, ?, ?)").run(title, body, type, status, scheduled_at);
    db.prepare("INSERT INTO audit_logs (action, details) VALUES (?, ?)").run("Create Draft", `Created ${type} draft: ${title}`);
    res.json({ success: true });
  });

  app.delete("/api/drafts/:id", (req, res) => {
    db.prepare("DELETE FROM content_drafts WHERE id = ?").run(req.params.id);
    db.prepare("INSERT INTO audit_logs (action, details) VALUES (?, ?)").run("Delete Draft", `Deleted draft ID ${req.params.id}`);
    res.json({ success: true });
  });

  app.get("/api/analytics", (req, res) => {
    const draftCount = db.prepare("SELECT COUNT(*) as count FROM content_drafts").get() as any;
    const trainingCount = db.prepare("SELECT COUNT(*) as count FROM training_content").get() as any;
    const interactionCount = db.prepare("SELECT COUNT(*) as count FROM interactions").get() as any;
    const sentimentStats = db.prepare("SELECT sentiment, COUNT(*) as count FROM interactions GROUP BY sentiment").all();
    const typeStats = db.prepare("SELECT type, COUNT(*) as count FROM content_drafts GROUP BY type").all();

    res.json({
      summary: {
        drafts: draftCount.count,
        training: trainingCount.count,
        interactions: interactionCount.count
      },
      sentimentDistribution: sentimentStats,
      contentTypes: typeStats
    });
  });

  app.get("/api/export", (req, res) => {
    const drafts = db.prepare("SELECT * FROM content_drafts").all() as any[];
    let output = "# Brand Content Export\n\n";
    drafts.forEach(d => {
      output += `## ${d.title} (${d.type})\n`;
      output += `Status: ${d.status}\n`;
      output += `Created: ${d.created_at}\n\n`;
      output += `${d.body}\n\n---\n\n`;
    });
    res.setHeader("Content-Type", "text/plain");
    res.send(output);
  });

  app.get("/api/audit", (req, res) => {
    const logs = db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 50").all();
    res.json(logs);
  });

  app.get("/api/interactions", (req, res) => {
    const interactions = db.prepare("SELECT * FROM interactions ORDER BY created_at DESC").all();
    res.json(interactions);
  });

  app.post("/api/interactions", (req, res) => {
    const { user_name, platform, content, sentiment } = req.body;
    db.prepare("INSERT INTO interactions (user_name, platform, content, sentiment) VALUES (?, ?, ?, ?)").run(user_name, platform, content, sentiment);
    res.json({ success: true });
  });

  app.patch("/api/interactions/:id", (req, res) => {
    const { response, status } = req.body;
    db.prepare("UPDATE interactions SET response = ?, status = ? WHERE id = ?").run(response, status, req.params.id);
    res.json({ success: true });
  });

  app.get("/api/competitors", (req, res) => {
    const competitors = db.prepare("SELECT * FROM competitors").all();
    res.json(competitors);
  });

  app.post("/api/competitors", (req, res) => {
    const { name, strengths, weaknesses, strategy } = req.body;
    db.prepare("INSERT INTO competitors (name, strengths, weaknesses, strategy) VALUES (?, ?, ?, ?)").run(name, strengths, weaknesses, strategy);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
