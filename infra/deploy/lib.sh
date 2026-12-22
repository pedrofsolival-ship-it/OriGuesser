# shellcheck shell=bash
# Funções comuns aos scripts desta pasta. Não se executa diretamente.

set -euo pipefail
umask 077

DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$DEPLOY_DIR/../.." && pwd)"
# Configuração, versão instalada e cópias de segurança. Fica fora do Git.
STATE_DIR="${OG_STATE_DIR:-$DEPLOY_DIR/state}"
ENV_FILE="$STATE_DIR/.env"
RELEASE_FILE="$STATE_DIR/release"
PREVIOUS_FILE="$STATE_DIR/previous-release"

fail() {
  echo "ERRO: $*" >&2
  exit 1
}

require_env() {
  [[ -f "$ENV_FILE" ]] || fail "falta $ENV_FILE. Executar primeiro infra/deploy/setup.sh."
}

# Valor de uma variável do .env, sem executar o ficheiro.
read_env() {
  sed -n "s/^$1=//p" "$ENV_FILE" | tail -n 1
}

current_release() {
  [[ -s "$RELEASE_FILE" ]] || fail "ainda não há nenhuma versão instalada. Executar infra/deploy/deploy.sh."
  cat "$RELEASE_FILE"
}

# Usa a versão em IMAGE_TAG ou, na falta dela, a instalada.
compose() {
  local tag="${IMAGE_TAG:-}"
  if [[ -z "$tag" ]]; then tag="$(current_release)"; fi
  IMAGE_TAG="$tag" docker compose --env-file "$ENV_FILE" -f "$DEPLOY_DIR/docker-compose.yml" "$@"
}

# Regista a versão instalada e guarda a que havia antes.
record_release() {
  if [[ -s "$RELEASE_FILE" && "$(current_release)" != "$1" ]]; then
    cp "$RELEASE_FILE" "$PREVIOUS_FILE"
  fi
  echo "$1" > "$RELEASE_FILE"
}
