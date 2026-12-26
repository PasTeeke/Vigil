// Le code est public : une valeur d'exemple ou par défaut équivaut à un accès administrateur.
const EXAMPLE = /change[-_ ]?me|^__|^dev-secret|^admin123$|^admin$|^password$/i;

// Mots de passe administrateur publiés dans d'anciens fichiers .env.example ou docker-compose.
export const PUBLISHED_PASSWORDS = [
  "admin123", "change-me-admin-password", "__VOTRE_MOT_DE_PASSE_ADMIN_CLEMENTIA__", "__choisissez_un_mot_de_passe__",
];

export const isExample = (value) => EXAMPLE.test(value || "");

export function assertJwtSecret(secret) {
  if (process.env.NODE_ENV === "development") return;
  if (!secret || secret.length < 32 || isExample(secret)) {
    console.error("[config] JWT_SECRET est absent, trop court (32 caractères minimum) ou recopié de l'exemple.");
    console.error("[config] Générez-en un avec « openssl rand -hex 32 » et placez-le dans .env.");
    process.exit(1);
  }
}

export function assertAdminPassword(password) {
  if (process.env.NODE_ENV === "development") return;
  if (!password || password.length < 8 || isExample(password)) {
    console.error("[config] SEED_ADMIN_PASSWORD est absent, trop court (8 caractères minimum) ou recopié de l'exemple.");
    console.error("[config] Choisissez un mot de passe et placez-le dans .env.");
    process.exit(1);
  }
}
