// Vigil — superviseur VPS + Docker.
import { assertAdminPassword, assertJwtSecret } from "./check-secrets.js";
const bool = (v, d = false) => (v == null ? d : /^(1|true|yes|on)$/i.test(String(v)));
export const env = {
  PORT: parseInt(process.env.PORT || "3000", 10),
  ORG_NAME: process.env.ORG_NAME || "Vigil",
  JWT_SECRET: process.env.JWT_SECRET || (process.env.NODE_ENV === "development" ? "dev-secret" : ""),
  TRUST_PROXY: bool(process.env.TRUST_PROXY, false),
  ADMIN_EMAIL: (process.env.SEED_ADMIN_EMAIL || "admin@vigil.local").toLowerCase(),
  ADMIN_PASSWORD: process.env.SEED_ADMIN_PASSWORD || (process.env.NODE_ENV === "development" ? "admin123" : ""),
  DOCKER_SOCKET: process.env.DOCKER_SOCKET || "/var/run/docker.sock",
  DATA_DIR: process.env.DATA_DIR || "/data",
  // Chemin du disque hôte monté en lecture seule (pour l'espace disque).
  HOST_FS: process.env.HOST_FS || "/hostfs",
  // Intervalle de collecte (secondes).
  POLL_SEC: parseInt(process.env.POLL_SEC || "20", 10),
};

assertJwtSecret(env.JWT_SECRET);
assertAdminPassword(env.ADMIN_PASSWORD);
