#!/usr/bin/env bash
# Vérifications sans conteneur ni base. Demande Node 20 ou plus. Docker est facultatif.
set -uo pipefail
cd "$(dirname "$0")/.."
failed=0
check(){ if "${@:2}"; then echo "ok     $1"; else echo "ÉCHEC  $1"; failed=1; fi; }

no_cdn(){ ! grep -rnE '<(script|link|img)[^>]+(src|href)="https?://' --include='*.html' --include='index.js' --exclude-dir=node_modules -- backend; }
no_env(){ ! git ls-files 2>/dev/null | grep -E '(^|/)\.env$|\.admin-password'; }
env_documented(){
  local v bad=0
  for v in $(grep -oE '^(# )?[A-Z_0-9]+=' .env.example | tr -d '# ='); do grep -q "\`$v\`" README.md || { echo "       $v"; bad=1; }; done
  return $bad
}
compose_valid(){
  local f base bad=0
  for f in docker-compose*.yml; do
    # Une surcouche se valide avec le fichier de base.
    base=(); case "$f" in *https.yml|*shared.yml|*siem.yml|*wazuh.yml|*link.yml) base=(-f docker-compose.yml) ;; esac
    env POSTGRES_PASSWORD=x JWT_SECRET=x SEED_ADMIN_PASSWORD=x INDEXER_PASSWORD=x API_PASSWORD=x DASHBOARD_PASSWORD=x BIND_IP=127.0.0.1 DOMAIN=exemple.fr LOULOUTE_DOMAIN=exemple.fr \
      docker compose --env-file .env.example ${base[@]+"${base[@]}"} -f "$f" config -q --no-env-resolution || { echo "       $f"; bad=1; }
  done
  return $bad
}

check "aucune ressource externe dans les pages" no_cdn
check "aucun .env versionné" no_env
check "chaque variable de .env.example est décrite dans le README" env_documented
check "scripts shell valides" bash -c 'for f in $(git ls-files "*.sh"); do bash -n "$f" || exit 1; done'
check "tests unitaires" node --test --test-reporter=dot tests/*.test.mjs
if docker compose version >/dev/null 2>&1; then check "fichiers Compose valides" compose_valid
else echo "passé  fichiers Compose (Docker absent)"; fi
exit $failed
