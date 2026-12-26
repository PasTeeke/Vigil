import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { env } from "./env.js";

const FILE = join(env.DATA_DIR, "config.json");
const DEFAULTS = {
  thresholds: { cpu: 90, ram: 90, disk: 90 },   // en %
  apps: [],                                       // [{name,url}]
  smtp: { host: "", port: 465, user: "", pass: "", from: "", to: "" },
  alertsEnabled: false,
};

let cfg = { ...DEFAULTS };
try { if (existsSync(FILE)) cfg = { ...DEFAULTS, ...JSON.parse(readFileSync(FILE, "utf8")) }; } catch {}

export function getConfig() { return cfg; }
export function saveConfig(patch) {
  cfg = { ...cfg, ...patch };
  if (patch.smtp) cfg.smtp = { ...cfg.smtp, ...patch.smtp };
  if (patch.thresholds) cfg.thresholds = { ...cfg.thresholds, ...patch.thresholds };
  try { mkdirSync(env.DATA_DIR, { recursive: true }); writeFileSync(FILE, JSON.stringify(cfg, null, 2)); } catch (e) { console.error("[vigil] save config", e.message); }
  return cfg;
}
// Vue publique (sans mot de passe SMTP).
export function publicConfig() { const c = getConfig(); return { ...c, smtp: { ...c.smtp, pass: undefined, passSet: !!c.smtp.pass } }; }
