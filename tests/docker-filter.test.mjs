import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dockerFilter as vigilFilter } from "../backend/src/docker-filter.js";
import { rules as vigil } from "../backend/src/filtre.js";

// Faux Docker sur un socket : note ce qui lui parvient.
async function setup(t, dockerFilter, rules) {
  const sock = join(mkdtempSync(join(tmpdir(), "filtre-")), "s"); const seen = [];
  const docker = http.createServer(async (req, res) => {
    let body = ""; for await (const c of req) body += c;
    seen.push(`${req.method} ${req.url} ${body}`);
    res.end(JSON.stringify({ Id: "x", Config: { Env: ["MOT_DE_PASSE=secret"] }, State: {} }));
  }).listen(sock);
  const filter = dockerFilter(rules, sock).listen(0, "127.0.0.1");
  await new Promise((r) => filter.once("listening", r));
  t.after(() => { docker.close(); filter.close(); });
  const send = (method, path, body) => new Promise((resolve, reject) => {
    const req = http.request({ port: filter.address().port, method, path }, async (res) => { let x = ""; for await (const c of res) x += c; resolve({ code: res.statusCode, text: x }); });
    req.on("error", reject); req.end(body ? JSON.stringify(body) : undefined);
  });
  return { send, seen };
}

test("filtre de Vigil : lire et piloter, rien d'autre", async (t) => {
  const { send, seen } = await setup(t, vigilFilter, vigil);
  const inspect = await send("GET", "/containers/abc/json");
  assert.equal(inspect.code, 200); assert.doesNotMatch(inspect.text, /secret/);
  // Un corps joint au démarrage changerait les réglages du conteneur : il ne passe pas.
  assert.equal((await send("POST", "/containers/abc/start", { HostConfig: { Privileged: true } })).code, 200);
  assert.equal(seen.at(-1), "POST /containers/abc/start ");
  const before = seen.length;
  for (const [m, p] of [["POST", "/containers/create"], ["POST", "/containers/abc/exec"], ["GET", "/containers/abc/archive?path=/etc"], ["DELETE", "/containers/abc"],
    ["POST", "/v1.23/containers/abc/start"], ["GET", "/containers/../images/json"], ["POST", "/containers/a%2fb/start"], ["GET", "/secrets"], ["POST", "/build"]])
    assert.equal((await send(m, p)).code, 403, `${m} ${p}`);
  assert.equal(seen.length, before);
});
