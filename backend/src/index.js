import express from "express";
import "./async-routes.js";
import rateLimit from "express-rate-limit";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { env } from "./env.js";
import { login, requireAuth } from "./auth.js";
import { publicConfig, saveConfig, getConfig } from "./store.js";
import { getSnapshot, startMonitor, refreshNow } from "./monitor.js";
import { containerAction } from "./dockersvc.js";
import { sendMail } from "./mailer.js";

const app = express();
if (env.TRUST_PROXY) app.set("trust proxy", 1);
app.use(express.json());
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
app.use((_req, res, next) => { res.set({ "Content-Security-Policy": CSP, "Strict-Transport-Security": "max-age=31536000", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "same-origin" }); next(); });
const pub = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

// Limite les tentatives de connexion par adresse IP.
app.use("/api/login", rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false,
  message: { error: "Trop de tentatives de connexion, réessayez plus tard." } }));
app.post("/api/login", async (req, res) => {
  const token = await login(req.body?.email, req.body?.password);
  token ? res.json({ token }) : res.status(401).json({ error: "Identifiants invalides" });
});

// Instantané courant (cache mis à jour par la boucle de collecte).
app.get("/api/snapshot", requireAuth, (_req, res) => res.json(getSnapshot()));
app.post("/api/refresh", requireAuth, async (_req, res) => res.json(await refreshNow()));

// Configuration (seuils, apps surveillées, SMTP, activation des alertes).
app.get("/api/config", requireAuth, (_req, res) => res.json(publicConfig()));
app.put("/api/config", requireAuth, (req, res) => { saveConfig(req.body || {}); res.json(publicConfig()); });

// Test d'alerte e-mail.
app.post("/api/test-mail", requireAuth, async (_req, res) => {
  try { await sendMail(getConfig().smtp, "[Vigil] Test", "Ceci est un test d'alerte Vigil."); res.json({ ok: true }); }
  catch (e) { res.status(400).json({ error: String(e.message) }); }
});

// Action sur un conteneur (restart / stop / start).
app.post("/api/container/:id/:action", requireAuth, async (req, res) => {
  const { id, action } = req.params;
  if (!["restart", "stop", "start"].includes(action)) return res.status(400).json({ error: "Action invalide" });
  try { await containerAction(id, action); await refreshNow(); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: String(e.message) }); }
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use(express.static(pub));
app.get("/", (_req, res) => res.sendFile(join(pub, "index.html")));

startMonitor();
app.listen(env.PORT, () => console.log(`Vigil → http://localhost:${env.PORT} (collecte toutes les ${env.POLL_SEC}s)`));
