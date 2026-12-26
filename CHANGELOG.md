# Changements

## Non publié

- README refait : visite guidée en images, schéma, cas d'usage, API, questions fréquentes et glossaire.

## 2.3.0

- Vigil a son propre dépôt, avec ses scripts : ils ne demandent plus le nom de l'application.
- `./install.sh --https` met en place le HTTPS avec un domaine, et `ADMIN_EMAIL` choisit l'identifiant du premier compte.
- Le README décrit l'installation, l'usage et chaque variable du `.env`.

## 2.2.0

- L'application web n'a plus accès au socket Docker. Un conteneur `filtre` le tient et refuse tout ordre non prévu.
- Le disque du serveur n'est plus monté dans le conteneur.
- Politique de contenu (CSP) et HSTS.
- `backup.sh` chiffre les archives quand `BACKUP_KEY_FILE` est renseigné.

## 2.0.0

- Interface refaite, en clair, en sombre et sur mobile.
- Scripts `install.sh`, `backup.sh`, `restore.sh` et `update.sh`.
- Images en Node.js 24.
