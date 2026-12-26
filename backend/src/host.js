// Métriques de l'hôte. CPU/RAM/charge/uptime viennent de /proc (visible depuis le
// conteneur car non isolé du noyau). Le disque vient de statfs sur le FS hôte monté.
import { readFile, statfs } from "node:fs/promises";
import os from "node:os";
import { env } from "./env.js";

let prevCpu = null; // pour le calcul du % CPU entre deux relevés

async function readCpuTimes() {
  try {
    const line = (await readFile("/proc/stat", "utf8")).split("\n")[0]; // "cpu  ..."
    const p = line.trim().split(/\s+/).slice(1).map(Number);
    const idle = (p[3] || 0) + (p[4] || 0); // idle + iowait
    const total = p.reduce((a, b) => a + b, 0);
    return { idle, total };
  } catch { return null; }
}

export async function hostCpuPercent() {
  const cur = await readCpuTimes();
  if (!cur) return null;
  if (!prevCpu) { prevCpu = cur; return null; } // premier relevé : pas de delta
  const dTotal = cur.total - prevCpu.total, dIdle = cur.idle - prevCpu.idle;
  prevCpu = cur;
  if (dTotal <= 0) return null;
  return Math.max(0, Math.min(100, Math.round((1 - dIdle / dTotal) * 100)));
}

async function hostMem() {
  try {
    const t = await readFile("/proc/meminfo", "utf8");
    const g = (k) => parseInt(t.match(new RegExp(k + ":\\s+(\\d+)"))?.[1] || "0", 10) * 1024;
    const total = g("MemTotal"); const avail = g("MemAvailable");
    return { total, used: total - avail, percent: total ? Math.round(((total - avail) / total) * 100) : 0 };
  } catch { return { total: os.totalmem(), used: os.totalmem() - os.freemem(), percent: Math.round((1 - os.freemem() / os.totalmem()) * 100) }; }
}

async function hostUptime() {
  try { return parseFloat((await readFile("/proc/uptime", "utf8")).split(" ")[0]); }
  catch { return os.uptime(); }
}

async function hostDisk() {
  // Essaie le FS hôte monté, puis se rabat sur la racine du conteneur.
  for (const path of [env.HOST_FS, "/"]) {
    try {
      const s = await statfs(path);
      const total = s.blocks * s.bsize;
      const avail = s.bavail * s.bsize;
      const used = total - s.bfree * s.bsize;
      return { path, total, used, avail, percent: total ? Math.round((used / total) * 100) : 0, host: path === env.HOST_FS };
    } catch {}
  }
  return null;
}

export async function hostMetrics() {
  const [cpu, mem, uptime, disk] = await Promise.all([hostCpuPercent(), hostMem(), hostUptime(), hostDisk()]);
  return {
    cpu,                                   // % (null au tout premier relevé)
    mem,                                   // {total,used,percent}
    load: os.loadavg(),                    // [1,5,15] min
    cores: os.cpus().length,
    uptime,                                // secondes
    disk,                                  // {path,total,used,avail,percent,host}
    hostname: os.hostname(),
  };
}
