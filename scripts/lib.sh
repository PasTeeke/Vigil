# Fonctions communes à install.sh, backup.sh, restore.sh et update.sh. À charger avec « source ».
APP=vigil
DOMAIN_VAR=DOMAIN   # nom du réglage « domaine » dans .env

CIPHER="-aes-256-cbc -pbkdf2 -iter 600000"   # archives de backup.sh, à garder identique pour les relire

die() { echo "$*" >&2; exit 1; }
# Conteneur d'un service, démarré ou non : container quintus db
container() { docker ps -aq --filter "label=com.docker.compose.project=$1" --filter "label=com.docker.compose.service=$2" | head -n 1; }
label() { docker inspect -f "{{index .Config.Labels \"com.docker.compose.project.$2\"}}" "$1"; }
image() { docker inspect -f '{{.Config.Image}}' "$1"; }
# Écrit un réglage dans un fichier .env : put .env NOM valeur
put() {
  local tmp; tmp="$(mktemp "$1.XXXXXX")"
  grep -v "^$2=" "$1" > "$tmp" || true
  [ -z "$(tail -c 1 "$tmp")" ] || echo >> "$tmp"
  echo "$2=$3" >> "$tmp"
  chmod 600 "$tmp"; mv "$tmp" "$1"
}
# Volumes de données de l'application, sans les dossiers du serveur (socket Docker, lab/).
data_dirs() { docker inspect -f '{{range .Mounts}}{{if eq .Type "volume"}}{{.Destination}} {{end}}{{end}}' "$1"; }
# Lance une commande avec les volumes de l'application, même si elle est arrêtée.
with_data() {
  local cid="$1"; shift
  docker run --rm -i -u 0 --network none --volumes-from "$cid" --entrypoint "$1" "$(image "$cid")" "${@:2}"
}
wait_healthy() {
  local cid port end=$((SECONDS + ${2:-180}))
  while [ $SECONDS -lt "$end" ]; do
    cid="$(container "$1" backend)"
    port="$(docker inspect -f '{{range $p, $_ := .Config.ExposedPorts}}{{$p}}{{end}}' "$cid" 2>/dev/null)"
    docker exec "$cid" node -e "fetch('http://127.0.0.1:${port%/tcp}/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" >/dev/null 2>&1 && return 0
    # Un conteneur qui redémarre en boucle ne répondra pas : inutile d'attendre la fin du délai.
    [ "$(docker inspect -f '{{.RestartCount}}' "$cid" 2>/dev/null || echo 0)" -lt 3 ] || return 1
    sleep 2
  done
  return 1
}
