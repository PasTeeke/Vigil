// Accès Docker via le socket : liste des conteneurs, stats CPU/RAM, usage disque
// (df), et actions (restart/stop/start).
import Docker from "dockerode";
import { env } from "./env.js";

// DOCKER_HOST (posé par Compose) mène au filtre. Sans lui, le socket est utilisé directement.
const docker = process.env.DOCKER_HOST ? new Docker() : new Docker({ socketPath: env.DOCKER_SOCKET });

function cpuPercent(s) {
  try {
    const cpuDelta = s.cpu_stats.cpu_usage.total_usage - s.precpu_stats.cpu_usage.total_usage;
    const sysDelta = s.cpu_stats.system_cpu_usage - s.precpu_stats.system_cpu_usage;
    const cpus = s.cpu_stats.online_cpus || (s.cpu_stats.cpu_usage.percpu_usage || []).length || 1;
    if (sysDelta > 0 && cpuDelta > 0) return Math.round((cpuDelta / sysDelta) * cpus * 100);
  } catch {}
  return 0;
}
function memUsage(s) {
  try {
    const cache = s.memory_stats.stats?.inactive_file || s.memory_stats.stats?.cache || 0;
    const used = (s.memory_stats.usage || 0) - cache;
    return { used, limit: s.memory_stats.limit || 0, percent: s.memory_stats.limit ? Math.round((used / s.memory_stats.limit) * 100) : 0 };
  } catch { return { used: 0, limit: 0, percent: 0 }; }
}

export async function listContainers() {
  const list = await docker.listContainers({ all: true });
  // Stats seulement pour les conteneurs en cours (snapshot, non-stream).
  const out = await Promise.all(list.map(async (c) => {
    const base = {
      id: c.Id.slice(0, 12), name: (c.Names[0] || "").replace(/^\//, ""),
      image: c.Image, state: c.State, status: c.Status,
      restarts: 0, cpu: 0, mem: { used: 0, limit: 0, percent: 0 },
    };
    try {
      const info = await docker.getContainer(c.Id).inspect();
      base.restarts = info.RestartCount || 0;
      base.health = info.State?.Health?.Status || null;
    } catch {}
    if (c.State === "running") {
      try { const s = await docker.getContainer(c.Id).stats({ stream: false }); base.cpu = cpuPercent(s); base.mem = memUsage(s); } catch {}
    }
    return base;
  }));
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export async function dockerDf() {
  try {
    const df = await docker.df();
    const sum = (arr, k) => (arr || []).reduce((a, x) => a + (x[k] || 0), 0);
    return {
      images: sum(df.Images, "Size"),
      containers: sum(df.Containers, "SizeRw"),
      volumes: sum((df.Volumes || []).map((v) => ({ Size: v.UsageData?.Size || 0 })), "Size"),
    };
  } catch { return null; }
}

export async function containerAction(id, action) {
  const c = docker.getContainer(id);
  if (action === "restart") return c.restart();
  if (action === "stop") return c.stop();
  if (action === "start") return c.start();
  throw new Error("Action inconnue");
}
