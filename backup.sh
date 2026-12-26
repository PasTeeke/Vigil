#!/usr/bin/env bash
# Sauvegarde Vigil : base, fichiers et .env, dans une seule archive.
#   ./backup.sh                    vers backups/
#   ./backup.sh /mnt/sauvegardes   vers un autre dossier
# Pour chiffrer : mettez une phrase secrète dans un fichier et son chemin dans BACKUP_KEY_FILE.
# L'application continue de tourner. Les KEEP dernières archives sont gardées (14 par défaut).
set -euo pipefail
umask 077   # l'archive contient les mots de passe du .env
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/scripts/lib.sh"
KEEP="${KEEP:-14}"
[ -z "${BACKUP_KEY_FILE:-}" ] || [ -s "$BACKUP_KEY_FILE" ] || die "BACKUP_KEY_FILE : fichier absent ou vide."
dest="${1:-$here/backups}"
app="$APP"; backend="$(container "$app" backend)"; db="$(container "$app" db)"
[ -n "$backend" ] || die "$app n'est pas installé sur cette machine."
mkdir -p "$dest"

work="$(mktemp -d "$dest/.en-cours.XXXXXX")"
trap 'rm -rf "$work"' EXIT
if [ -n "$db" ]; then
  docker exec "$db" sh -c 'pg_dump -U "$POSTGRES_USER" --no-owner --no-privileges "$POSTGRES_DB"' > "$work/base.sql"
  # La base contient au moins un compte : sans table, la sauvegarde ne vaut rien.
  grep -q '^CREATE TABLE' "$work/base.sql" || die "$app : la base est vide, sauvegarde abandonnée. L'application a-t-elle fini de démarrer ?"
fi
dirs="$(data_dirs "$backend")"
# shellcheck disable=SC2086
with_data "$backend" tar cf - -C / $(for d in $dirs; do echo "${d#/}"; done) > "$work/fichiers.tar"
cp "$(label "$backend" working_dir)/.env" "$work/env"
printf 'application=%s\ndate=%s\nversion=%s\n' "$app" "$(date +%FT%T%z)" "$(git -C "$here" describe --tags --always 2>/dev/null || echo inconnue)" > "$work/infos"
file="$dest/$app-$(date +%F_%H%M%S).tar.gz"
if [ -n "${BACKUP_KEY_FILE:-}" ]; then
  file="$file.enc"
  tar czf - -C "$work" . | openssl enc $CIPHER -salt -pass "file:$BACKUP_KEY_FILE" -out "$file.part"
else tar czf "$file.part" -C "$work" .; fi
mv "$file.part" "$file"; rm -rf "$work"
echo "$app : $file ($(du -h "$file" | cut -f1))"
ls -1t "$dest/$app"-[0-9]*.tar.gz* | tail -n +$((KEEP + 1)) | xargs -r rm -f --
