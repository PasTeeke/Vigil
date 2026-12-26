// Boucle de collecte : construit un instantané (hôte + conteneurs + apps + df),
// évalue les seuils et envoie des alertes e-mail à la BASCULE (déclenchement et
// retour à la normale), sans spammer. L'instantané est mis en cache pour l'UI.
import { hostMetrics } from "./host.js";
import { listContainers, dockerDf } from "./dockersvc.js";
import { checkApps } from "./apps.js";
import { getConfig } from "./store.js";
import { sendMail } from "./mailer.js";
import { env } from "./env.js";

let snapshot = { ts: 0, loading: true };
const alertState = new Map(); // clé -> true si "en alerte"

export function getSnapshot() { return snapshot; }

async function evaluateAlerts(snap, cfg) {
  if (!cfg.alertsEnabled) return;
  const th = cfg.thresholds;
  const checks = [];
  if (snap.host?.cpu != null) checks.push(["host_cpu", snap.host.cpu >= th.cpu, `CPU hôte à ${snap.host.cpu}% (seuil ${th.cpu}%)`]);
  if (snap.host?.mem) checks.push(["host_ram", snap.host.mem.percent >= th.ram, `RAM hôte à ${snap.host.mem.percent}% (seuil ${th.ram}%)`]);
  if (snap.host?.disk) checks.push(["host_disk", snap.host.disk.percent >= th.disk, `Disque à ${snap.host.disk.percent}% (seuil ${th.disk}%)`]);
  for (const c of snap.containers || []) {
    // Alerte si un conteneur censé tourner est arrêté/redémarre en boucle.
    const down = c.state !== "running" && c.state !== "created";
    checks.push([`ctn_${c.name}`, down, `Conteneur « ${c.name} » : état ${c.state}`]);
  }
  for (const a of snap.apps || []) checks.push([`app_${a.url}`, !a.ok, `App « ${a.name} » injoignable (${a.status || a.error || "?"})`]);

  for (const [key, firing, msg] of checks) {
    const was = alertState.get(key) || false;
    if (firing && !was) { alertState.set(key, true); await notify(cfg, `⚠️ ALERTE — ${msg}`, msg).catch(() => {}); }
    else if (!firing && was) { alertState.set(key, false); await notify(cfg, `✅ Rétabli — ${msg.split(" à ")[0].split(" :")[0]}`, `Retour à la normale : ${msg}`).catch(() => {}); }
  }
}

async function notify(cfg, subject, body) {
  try { await sendMail(cfg.smtp, `[Vigil] ${subject}`, `${body}\n\n— Vigil, ${new Date().toLocaleString("fr-FR")}`); }
  catch (e) { console.error("[vigil] mail alerte:", e.message); }
}

async function tick() {
  try {
    const cfg = getConfig();
    const [host, containers, df, apps] = await Promise.all([
      hostMetrics().catch(() => null),
      listContainers().catch(() => []),
      dockerDf().catch(() => null),
      checkApps(cfg.apps).catch(() => []),
    ]);
    snapshot = { ts: Date.now(), loading: false, host, containers, df, apps };
    await evaluateAlerts(snapshot, cfg);
  } catch (e) { console.error("[vigil] tick", e.message); }
}

export function startMonitor() {
  tick();
  setInterval(tick, Math.max(5, env.POLL_SEC) * 1000);
}

export async function refreshNow() { await tick(); return snapshot; }
