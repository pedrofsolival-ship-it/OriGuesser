#!/usr/bin/env bash
# Ensaio completo da instalação em https://localhost, com dados próprios e apagados no fim (DEP-01 a DEP-03):
# instalar, carregar, jogar, copiar, repor, reinstalar e voltar atrás. Usa as portas 80 e 443. Corre na integração contínua.
# Não correr num servidor com o OriGuesser instalado: as portas estariam ocupadas.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export COMPOSE_PROJECT_NAME=origuesser-smoke
OG_STATE_DIR="$(mktemp -d)"
export OG_STATE_DIR
source "$here/lib.sh"

cleanup() {
  status=$?
  export IMAGE_TAG="${IMAGE_TAG:-limpeza}"
  if [[ $status -ne 0 ]]; then compose logs --tail 80 >&2 || true; fi
  compose --profile tools down --volumes --timeout 5 > /dev/null 2>&1 || true
  rm -rf "$OG_STATE_DIR"
  exit "$status"
}
trap cleanup EXIT

step() {
  echo
  echo "### $*"
}
expect() {
  [[ "$2" == "$3" ]] || fail "$1: esperava «$3» e obteve «$2»."
  echo "ok: $1"
}
request() {
  curl --silent --show-error --cacert "$OG_STATE_DIR/ca.crt" \
    --cookie-jar "$OG_STATE_DIR/cookies" --cookie "$OG_STATE_DIR/cookies" "$@"
}
code() { request --output /dev/null --write-out '%{http_code}' "$@"; }
post() { request --header 'Origin: https://localhost' --request POST "$@"; }
first_id() { grep -oE '"id":"[0-9a-f-]{36}"' | head -n 1 | cut -d '"' -f 4; }

age-keygen -o "$OG_STATE_DIR/key.txt" 2> /dev/null
"$here/setup.sh" localhost "$(age-keygen -y "$OG_STATE_DIR/key.txt")"
expect "a configuração só é legível pelo dono" "$(stat -c %a "$ENV_FILE")" 600

step "Instalar"
"$here/deploy.sh"
# Em localhost, o Caddy usa um certificado de uma autoridade própria.
compose exec -T web cat /data/caddy/pki/authorities/local/root.crt > "$OG_STATE_DIR/ca.crt"

step "Segurança"
headers="$(request --head https://localhost/)"
grep -qi "^content-security-policy: .*script-src 'self' 'sha256-" <<< "$headers" || fail "falta a CSP."
if grep -i '^content-security-policy' <<< "$headers" | grep -q unsafe; then fail "a CSP é permissiva."; fi
for header in strict-transport-security x-content-type-options x-robots-tag referrer-policy; do
  grep -qi "^$header:" <<< "$headers" || fail "falta o cabeçalho $header."
done
echo "ok: cabeçalhos"
expect "HTTP passa para HTTPS" \
  "$(curl --silent --output /dev/null --write-out '%{http_code}' http://localhost/)" 308
expect "saúde" "$(request https://localhost/health)" '{"status":"ok","database":"up"}'
expect "uma página do site" "$(code https://localhost/desafios)" 200
expect "um ficheiro inexistente" "$(code https://localhost/assets/nada.js)" 404
expect "registo de contas desligado" "$(post --json '{}' --output /dev/null --write-out '%{http_code}' \
  https://localhost/api/auth/register)" 404
expect "pedido de outra origem" \
  "$(code --request POST --header 'Origin: https://evil.test' https://localhost/api/auth/guest)" 403
expect "API sem privilégios" "$(compose exec -T api id -u)" 1000
expect "API sem ferramentas de desenvolvimento" "$(compose exec -T api sh -c \
  'ls node_modules | grep -cE "^(typescript|vitest|tsx|drizzle-kit|esbuild)$" || true')" 0

step "Jogar"
"$here/content.sh" --demonstracao
challenge="$(request https://localhost/api/challenges | first_id)"
[[ -n "$challenge" ]] || fail "não há desafios."
play() {
  local game round
  post --output /dev/null https://localhost/api/auth/guest
  game="$(post --json "{\"challengeId\":\"$challenge\"}" https://localhost/api/games | first_id)"
  round="https://localhost/api/games/$game/rounds/1"
  post --output /dev/null "$round/start"
  expect "fotografia da ronda" \
    "$(request --output /dev/null --write-out '%{http_code} %{content_type}' "$round/photo")" "200 image/jpeg"
  expect "imagem do mapa" "$(code "https://localhost/api/games/$game/map")" 200
  post --json '{"position":{"lat":38.001,"lng":-39.998}}' "$round/guess" | grep -q '"points":' ||
    fail "o palpite falhou."
  echo "ok: palpite"
}
play

step "Carregar uma pasta"
folder="$OG_STATE_DIR/conteudo"
mkdir "$folder"
cp "$ROOT_DIR/apps/web/public/demo/map.png" "$folder/mapa.png"
cp "$ROOT_DIR/apps/web/public/demo/photo-1.jpg" "$folder/"
printf '0.2\n0\n0\n-0.2\n319500\n3614200\n' > "$folder/mapa.pgw"
cat > "$folder/conteudo.json" << 'END'
{
  "map": {
    "name": "Ensaio", "scale": 4000, "attribution": "Ensaio", "image": "mapa.png",
    "georeference": { "type": "world_file", "file": "mapa.pgw", "epsg": 5016 }
  },
  "photos": [{ "file": "photo-1.jpg", "position": { "lat": 32.6494, "lng": -16.923 }, "blur": [] }],
  "challenge": { "title": "Ensaio" }
}
END
"$here/content.sh" "$folder" --verificar
expect "a verificação não grava" "$(request https://localhost/api/challenges | grep -c Ensaio || true)" 0
"$here/content.sh" "$folder"
expect "desafio carregado" "$(request https://localhost/api/challenges | grep -c Ensaio || true)" 1

step "Copiar e repor"
"$here/backup.sh"
archive="$(find "$OG_STATE_DIR/backups" -name '*.tar.age')"
expect "a cópia está cifrada" "$(head -c 21 "$archive")" "age-encryption.org/v1"
compose exec -T db psql -q -U origuesser -d origuesser -c 'truncate challenges cascade'
compose exec -T api sh -c 'rm -rf /data/demo'
expect "dados perdidos" "$(request https://localhost/api/challenges)" '{"challenges":[]}'
start="$(date +%s)"
OG_CONFIRM=localhost "$here/restore.sh" "$archive" "$OG_STATE_DIR/key.txt"
echo "Reposição em $(($(date +%s) - start)) s"
play

step "Reinstalar e voltar atrás"
"$here/deploy.sh"
expect "cópia antes de atualizar" \
  "$(find "$OG_STATE_DIR/backups" -name '*.tar.age' | wc -l | tr -d ' ')" 2
"$here/rollback.sh" "$(cat "$RELEASE_FILE")"
play

echo
echo "Ensaio concluído com sucesso."
