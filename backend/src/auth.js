import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { env } from "./env.js";
const ADMIN_HASH = bcrypt.hashSync(env.ADMIN_PASSWORD, 10);
export async function login(email, password) {
  if (String(email || "").toLowerCase() !== env.ADMIN_EMAIL) return null;
  if (!(await bcrypt.compare(String(password || ""), ADMIN_HASH))) return null;
  return jwt.sign({ sub: env.ADMIN_EMAIL, role: "admin" }, env.JWT_SECRET, { expiresIn: "12h" });
}
export function requireAuth(req, res, next) {
  const h = req.headers.authorization || ""; const t = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!t) return res.status(401).json({ error: "Non authentifié" });
  try { jwt.verify(t, env.JWT_SECRET); next(); } catch { return res.status(401).json({ error: "Session expirée" }); }
}
