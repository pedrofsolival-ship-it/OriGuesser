#!/usr/bin/env bash
# Verifica os serviços do ambiente de desenvolvimento (ARQ-03). Executado em CI na ARQ-04.
#
# Requisitos: docker (com o plugin compose) e curl.
# Variáveis: ENV_FILE (por omissão, <raiz>/.env; se não existir, usa <raiz>/.env.example).
# As variáveis já definidas no ambiente têm prioridade sobre o ficheiro. Aspas envolventes são retiradas.
# COMPOSE_PROJECT_NAME pode ser definido para usar um projeto Compose separado.
# Código de saída: 0 se todas as verificações passarem; 1 caso contrário. Não remove contentores nem volumes.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/infra/docker/docker-compose.dev.yml"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "AVISO: $ENV_FILE não existe; a usar $ROOT_DIR/.env.example." >&2
  ENV_FILE="$ROOT_DIR/.env.example"
fi

# Carrega KEY=VALUE do ficheiro sem substituir variáveis já definidas no ambiente.
# Tolera fins de linha CRLF e aspas simples ou duplas envolventes nos valores.
load_env() {
  local line key value
  local dq_re='^"(.*)"$' sq_re="^'(.*)'$"
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    [[ -z "$line" || "$line" == \#* || "$line" != *=* ]] && continue
    key="${line%%=*}"
    value="${line#*=}"
    if [[ "$value" =~ $dq_re || "$value" =~ $sq_re ]]; then
      value="${BASH_REMATCH[1]}"
    fi
    if [[ -z "${!key+x}" ]]; then
      export "$key=$value"
    fi
  done < "$ENV_FILE"
}
load_env

: "${POSTGRES_USER:=origuesser}"
: "${POSTGRES_DB:=origuesser}"
: "${MINIO_BUCKET:=origuesser-dev}"
: "${MINIO_API_PORT:=9000}"
: "${MAILPIT_HTTP_PORT:=8025}"

if [[ ! "${MINIO_ROOT_PASSWORD:-}" =~ ^[A-Za-z0-9-]+$ ]]; then
  echo "AVISO: MINIO_ROOT_PASSWORD deve conter apenas letras, números e hífenes (é usada em MC_HOST_local)." >&2
fi

COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")
failures=0

pass() { echo "OK    $1"; }
fail() { echo "FALHA $1" >&2; failures=$((failures + 1)); }

show_logs() {
  echo "--- docker compose logs --tail=50 (db, minio, minio-init, mailpit) ---" >&2
  "${COMPOSE[@]}" logs --tail=50 db minio minio-init mailpit >&2 2>&1 || true
}

echo "A arrancar db, minio e mailpit (ficheiro de ambiente: $ENV_FILE)"
if ! "${COMPOSE[@]}" up -d --wait db minio mailpit; then
  fail "não foi possível arrancar db, minio e mailpit (health checks)"
  show_logs
  exit 1
fi

echo "A executar minio-init (criação do bucket)"
if ! "${COMPOSE[@]}" up -d minio-init >/dev/null 2>&1; then
  fail "não foi possível iniciar o minio-init"
elif "${COMPOSE[@]}" wait minio-init >/dev/null 2>&1; then
  pass "minio-init concluiu com sucesso (bucket $MINIO_BUCKET)"
else
  fail "minio-init terminou com erro"
fi

# Executa uma consulta SQL na base de dados de desenvolvimento. Falhas não abortam o script.
psql_query() {
  "${COMPOSE[@]}" exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "$1" 2>/dev/null | tr -d '\r' || true
}

# 1. PostGIS: a extensão tem de estar instalada na base de dados de desenvolvimento.
ext_name="$(psql_query "SELECT extname FROM pg_extension WHERE extname = 'postgis';" | tr -d '[:space:]')"
postgis_version="$(psql_query "SELECT PostGIS_Version();")"
if [[ "$ext_name" == "postgis" && -n "$postgis_version" ]]; then
  pass "PostGIS ativo na base $POSTGRES_DB (versão $postgis_version)"
else
  fail "extensão PostGIS não está ativa na base $POSTGRES_DB"
fi

# 2. MinIO (interno): escrita e leitura de um objeto no bucket, depois remoção.
#    Corre dentro de um contentor minio-init (cliente mc, na mesma rede do MinIO).
#    A saída só é mostrada em caso de falha.
s3_check='set -e
f="/tmp/check-$$.txt"
key="check-$$.txt"
printf "ok" > "$f"
mc cp "$f" "local/$MINIO_BUCKET/$key" >/dev/null
content="$(mc cat "local/$MINIO_BUCKET/$key")"
mc rm "local/$MINIO_BUCKET/$key" >/dev/null
rm -f "$f"
[ "$content" = "ok" ]'
if s3_output="$("${COMPOSE[@]}" run --rm -T --no-deps --entrypoint /bin/sh minio-init -c "$s3_check" 2>&1)"; then
  pass "MinIO aceita escrita e leitura no bucket $MINIO_BUCKET (a partir do contentor)"
else
  fail "MinIO não aceitou escrita e leitura no bucket $MINIO_BUCKET (a partir do contentor)"
  printf '%s\n' "$s3_output" >&2
fi

# 3. MinIO (anfitrião): o endpoint de saúde responde na porta publicada.
if curl -fsS -o /dev/null "http://127.0.0.1:${MINIO_API_PORT}/minio/health/live"; then
  pass "MinIO acessível pelo anfitrião em http://127.0.0.1:${MINIO_API_PORT}"
else
  fail "MinIO não responde em http://127.0.0.1:${MINIO_API_PORT}/minio/health/live"
fi

# 4. Mailpit: a API HTTP responde (a interface web usa a mesma porta).
if curl -fsS -o /dev/null "http://127.0.0.1:${MAILPIT_HTTP_PORT}/api/v1/info"; then
  pass "Mailpit acessível em http://127.0.0.1:${MAILPIT_HTTP_PORT}"
else
  fail "Mailpit não está acessível em http://127.0.0.1:${MAILPIT_HTTP_PORT}"
fi

if [[ "$failures" -gt 0 ]]; then
  echo "$failures verificação(ões) falharam." >&2
  show_logs
  exit 1
fi
echo "Todas as verificações passaram."
