#!/usr/bin/env bash
# Met à jour Vigil : sauvegarde, nouvelle version, reconstruction, vérification.
#   ./update.sh
# Si la nouvelle version ne répond pas, l'ancienne revient avec ses données.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; cd "$here"
source scripts/lib.sh

deploy() {   # reconstruit avec les fichiers Compose d'origine
  docker compose -f ${files//,/ -f } build --pull && docker compose -f ${files//,/ -f } up -d
}

# Tout est dans une fonction : git remplace ce fichier pendant qu'il s'exécute.
main() {
  local app="$APP" backend files old new current dir
  backend="$(container "$app" backend)"
  [ -n "$backend" ] || die "$app n'est pas installé sur cette machine. Lancez ./install.sh"
  dir="$(label "$backend" working_dir)"
  [ "$dir" = "$here" ] || die "$app a été installé depuis $dir. Lancez la mise à jour depuis ce dossier."
  git rev-parse HEAD >/dev/null 2>&1 || die "Ce dossier n'est pas un clone git. Installez avec « git clone » pour pouvoir mettre à jour."
  [ -z "$(git status --porcelain --untracked-files=no)" ] || die "Des fichiers du dépôt ont été modifiés. Voyez « git status », puis relancez."
  files="$(label "$backend" config_files)"

  ./backup.sh "$here/backups/avant-mise-a-jour"
  old="$(git rev-parse HEAD)"
  if git rev-parse -q --verify '@{upstream}' >/dev/null 2>&1; then git pull -q --ff-only
  else echo "Pas de dépôt distant : la version présente dans ce dossier est utilisée."; fi
  new="$(git rev-parse HEAD)"
  echo "Version : $(git describe --tags --always "$old") -> $(git describe --tags --always "$new")"
  comm -13 <(grep -oE '^[A-Z_0-9]+=' .env | sort -u) <(grep -oE '^[A-Z_0-9]+=' .env.example | sort -u) |
    sed "s/=$//; s/^/Réglage absent de votre .env, valeur d'origine utilisée : /"

  current="$(image "$backend")"
  docker tag "$current" "$app-avant-mise-a-jour"
  if deploy && wait_healthy "$app"; then echo "$app est à jour."; exit 0; fi

  echo "La nouvelle version ne démarre pas." >&2; docker logs --tail 15 "$(container "$app" backend)" >&2 || true
  # Retour arrière : ancien code, ancienne image, données d'avant.
  echo "Retour à la version précédente…"
  git reset -q --keep "$old"
  docker tag "$app-avant-mise-a-jour" "$current"
  docker compose -f ${files//,/ -f } up -d --no-build --force-recreate backend
  SANS_SAUVEGARDE=1 ./restore.sh "$(ls -1t "backups/avant-mise-a-jour/$app"-*.tar.gz* | head -n 1)" --oui
  die "Mise à jour annulée. Le message d'erreur est plus haut."
}
main "$@"; exit
