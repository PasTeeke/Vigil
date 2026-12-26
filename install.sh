#!/usr/bin/env bash
# Installe Vigil : prépare .env, génère les secrets, démarre les conteneurs.
#   ./install.sh                                     accès local (http://localhost:3000)
#   DOMAIN=vigil.exemple.fr ./install.sh --https   HTTPS avec un certificat Let's Encrypt
#   ./install.sh --proxy                             derrière un proxy en conteneur, sur le réseau Docker « edge »
# ADMIN_EMAIL=vous@exemple.fr choisit l'identifiant du premier compte.
set -euo pipefail
cd "$(dirname "$0")"
source scripts/lib.sh

case "${1:-}" in
  "") files=docker-compose.yml ;;
  --https) files=docker-compose.yml,docker-compose.https.yml ;;
  --proxy) files=docker-compose.together.yml ;;
  *) die "Usage : ./install.sh [--https|--proxy]" ;;
esac
command -v docker >/dev/null || die "Docker n'est pas installé. Sous Linux : curl -fsSL https://get.docker.com | sudo sh"
command -v openssl >/dev/null || die "openssl est nécessaire et n'est pas installé."
docker compose version >/dev/null 2>&1 || die "Le plugin « docker compose » est nécessaire."
docker info >/dev/null 2>&1 || die "Docker ne répond pas. Est-il démarré, et votre compte est-il dans le groupe docker ?"

# Une installation faite avec une autre variante, ou dont le .env a disparu, ne doit pas être écrasée :
# la base garde l'ancien mot de passe et le nouveau .env ne l'ouvrirait plus.
cid="$(container "$APP" backend)"
if [ -n "$cid" ]; then
  current="$(label "$cid" config_files | sed 's|[^,]*/||g')"
  # Passer de l'accès local au HTTPS garde les mêmes données : c'est le seul changement permis.
  [ "$current" = "$files" ] || [ "$current:${1:-}" = docker-compose.yml:--https ] ||
    die "$APP est déjà installé avec : $current. Pour le mettre à jour : ./update.sh"
fi
if [ ! -f .env ] && docker volume ls -q | grep -q "^${APP}_"; then
  die "Des données de $APP existent déjà, mais .env est absent. Remettez l'ancien fichier .env ici, puis relancez."
fi

if [ -f .env ]; then
  echo ".env existe déjà : ses valeurs sont conservées."
else
  # Écrit dans un fichier temporaire : une interruption ne laisse pas un .env à moitié rempli.
  tmp="$(mktemp .env.XXXXXX)"
  trap 'rm -f "$tmp"' EXIT
  admin_password="$(openssl rand -hex 12)"
  sed -e "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -hex 32)|" \
      -e "s|^SEED_ADMIN_PASSWORD=.*|SEED_ADMIN_PASSWORD=$admin_password|" \
      .env.example > "$tmp"
  [ -z "${ADMIN_EMAIL:-}" ] || put "$tmp" SEED_ADMIN_EMAIL "$ADMIN_EMAIL"
  chmod 600 "$tmp"
  mv "$tmp" .env
fi

value() { sed -n "s/^$1=//p" "${2:-.env}" | tail -n 1; }
if [ "${1:-}" = --https ]; then
  [ -z "${DOMAIN:-}" ] || put .env "$DOMAIN_VAR" "$DOMAIN"
  domain="$(value "$DOMAIN_VAR")"
  { [ -n "$domain" ] && [ "$domain" != "$(value "$DOMAIN_VAR" .env.example)" ]; } || die "Indiquez votre domaine : DOMAIN=$APP.exemple.fr ./install.sh --https"
fi

[ "${1:-}" != --proxy ] || docker network inspect edge >/dev/null 2>&1 || docker network create edge >/dev/null
compose="docker compose -f ${files//,/ -f }"
$compose up -d --build
echo "Démarrage…"
wait_healthy "$APP" || die "$APP ne répond pas. Journal : $compose logs backend"

echo
case "${1:-}" in
  "") echo "Adresse      : http://localhost:$($compose port backend 3000 | sed 's/.*://')" ;;
  --https) echo "Adresse      : https://$domain (le certificat peut prendre une minute)" ;;
  --proxy) echo "Votre proxy doit envoyer le domaine choisi vers $APP:3000 (réseau « edge »)." ;;
esac
echo "Identifiant  : $(value SEED_ADMIN_EMAIL)"
[ -z "${admin_password:-}" ] || echo "Mot de passe : $admin_password (enregistré dans .env)"
echo "Journal      : $compose logs -f backend"
