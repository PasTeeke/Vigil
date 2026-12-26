// Santé des apps : requête HTTP sur chaque URL configurée.
export async function checkApps(apps = []) {
  return Promise.all(apps.map(async (a) => {
    const t0 = Date.now();
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(a.url, { method: "GET", redirect: "manual", signal: ctrl.signal, headers: { "User-Agent": "Vigil/1.0" } });
      clearTimeout(to);
      const ms = Date.now() - t0;
      // 2xx/3xx = up ; 401/403 = up (protégé) ; le reste = down.
      const ok = res.status < 400 || res.status === 401 || res.status === 403;
      return { name: a.name || a.url, url: a.url, ok, status: res.status, ms };
    } catch (e) {
      return { name: a.name || a.url, url: a.url, ok: false, status: 0, ms: Date.now() - t0, error: e.name === "AbortError" ? "timeout" : String(e.message) };
    }
  }));
}
