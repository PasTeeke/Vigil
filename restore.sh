#!/usr/bin/env bash
# Remet une sauvegarde faite par backup.sh. Les données actuelles sont remplacées, après une sauvegarde.
#   ./restore.sh backups/vigil-2027-01-31_020000.tar.gz
#   --oui   ne pas demander de confirmation
# Sur une machine neuve, le script installe d'abord Vigil avec le .env de l'archive.
set -euo pipefail
umask 077
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/scripts/lib.sh"
[ -f "${1:-}" ] || die "Usage : ./restore.sh <archive> [--oui]"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
case "$1" in
  *.enc)
    [ -s "${BACKUP_KEY_FILE:-}" ] || die "Archive chiffrée : mettez dans BACKUP_KEY_FILE le chemin du fichier de clé."
    openssl enc -d $CIPHER -pass "file:$BACKUP_KEY_FILE" -in "$1" 2>/dev/null | tar xzf - -C "$work" 2>/dev/null || die "Clé fausse ou archive abîmée : $1" ;;
  *) tar xzf "$1" -C "$work" || die "Archive illisible : $1" ;;
esac
app="$(sed -n 's/^application=//p' "$work/infos" 2>/dev/null || true)"
[ "$app" = "$APP" ] || die "Cette archive n'est pas une sauvegarde de $APP."
echo "Archive de $app du $(sed -n 's/^date=//p' "$work/infos"), version $(sed -n 's/^version=//p' "$work/infos")."

if [ -z "$(container "$app" backend)" ]; then
  [ -f "$here/.env" ] || cp "$work/env" "$here/.env"
  "$here/install.sh"
  wait_healthy "$app" || die "$app ne démarre pas. Journal : docker logs $(container "$app" backend)"
else
  if [ "${2:-}" != --oui ]; then
    read -r -p "Les données actuelles de $app seront remplacées. Écrire « oui » pour continuer : " answer
    [ "$answer" = oui ] || die "Abandon, rien n'a changé."
  fi
  # update.sh vient de sauvegarder : après une mise à jour ratée, la base peut être inutilisable.
  if [ -z "${SANS_SAUVEGARDE:-}" ]; then
    echo "Sauvegarde des données actuelles…"
    "$here/backup.sh" "$here/backups/avant-restauration"
  fi
fi

backend="$(container "$app" backend)"; db="$(container "$app" db)"
docker stop "$backend" >/dev/null
trap 'rm -rf "$work"; docker start "$backend" >/dev/null' EXIT
if [ -n "$db" ]; then
  [ -s "$work/base.sql" ] || die "L'archive ne contient pas de base."
  # Une seule transaction : si l'import échoue, la base actuelle reste intacte.
  { echo 'SET client_min_messages = warning; DROP SCHEMA public CASCADE; CREATE SCHEMA public;'; cat "$work/base.sql"; } |
    docker exec -i "$db" sh -c 'psql -q -v ON_ERROR_STOP=1 --single-transaction -U "$POSTGRES_USER" "$POSTGRES_DB"' >/dev/null
fi
for dir in $(data_dirs "$backend"); do with_data "$backend" find "$dir" -mindepth 1 -delete; done
with_data "$backend" tar xpf - -C / < "$work/fichiers.tar"
docker start "$backend" >/dev/null
trap 'rm -rf "$work"' EXIT
wait_healthy "$app" || die "$app ne répond pas après la restauration. Journal : docker logs $backend"
echo "$app est restauré."
