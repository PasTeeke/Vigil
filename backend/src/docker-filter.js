// Seul programme à toucher le socket Docker : il ne laisse passer que les ordres prévus par l'application.
// Une faille dans la page web ne donne alors plus la main sur tout le serveur.
import http from "node:http";

export class Refused extends Error {}
const MAX_BODY = 256 * 1024;

// rules : [{ method, path (RegExp, sans numéro de version), body?(json, url) -> json à envoyer, reply?(json) -> json à rendre }]
export function dockerFilter(rules, socketPath = "/var/run/docker.sock") {
  return http.createServer(async (req, res) => {
    const refuse = (code, message) => { if (!res.headersSent) res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify({ message })); };
    try {
      const url = new URL(req.url, "http://docker");
      // Chemin comparé tel que reçu : un « .. » ou un numéro de version ne correspond à aucune règle.
      const rule = rules.find((r) => r.method === req.method && r.path.test(req.url.split("?")[0]));
      if (!rule) { console.warn(`[filtre] refusé : ${req.method} ${req.url.split("?")[0]}`); return refuse(403, "Ordre Docker refusé par le filtre"); }
      const chunks = []; let size = 0;
      for await (const c of req) { if ((size += c.length) > MAX_BODY) return refuse(413, "Corps trop long"); chunks.push(c); }
      let body = "";
      if (rule.body) body = JSON.stringify(rule.body(JSON.parse(Buffer.concat(chunks).toString() || "{}"), url));
      const up = http.request({ socketPath, method: req.method, path: req.url, headers: { Host: "docker", ...(body ? { "Content-Type": "application/json" } : {}), "Content-Length": Buffer.byteLength(body) } }, async (r) => {
        try {
          if (!rule.reply || r.statusCode !== 200) { res.writeHead(r.statusCode, r.headers); return r.on("error", () => res.destroy()).pipe(res); }
          let text = ""; r.setEncoding("utf8"); for await (const c of r) text += c;
          res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(rule.reply(JSON.parse(text))));
        } catch (e) { refuse(502, e.message); }
      });
      up.on("error", (e) => refuse(502, e.message));
      res.on("close", () => up.destroy());
      up.end(body);
    } catch (e) {
      if (e instanceof Refused) console.warn(`[filtre] refusé : ${e.message}`);
      refuse(e instanceof Refused ? 403 : 400, e.message);
    }
  });
}

// Refuse tout champ non prévu : Docker ignore la casse des noms, une liste d'interdits se contournerait.
export function only(object, allowed, where) {
  if (!object || typeof object !== "object" || Array.isArray(object)) throw new Refused(`${where} : objet attendu`);
  for (const key of Object.keys(object)) if (!allowed.includes(key)) throw new Refused(`${where} : champ « ${key} » interdit`);
  return object;
}
