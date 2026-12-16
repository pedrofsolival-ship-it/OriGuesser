#!/usr/bin/env bash
# Verifica os serviços do ambiente de desenvolvimento (ARQ-03). Executado em CI na ARQ-04.
#
# Requisitos: docker (com o plugin compose) e curl.
# Variáveis: ENV_FILE (por omissão, <raiz>/.env; se não existir, usa <raiz>/.env.example).
# As variáveis já definidas no ambiente têm prioridade sobre o ficheiro (por exemplo MINIO_IMAGE em CI).
# Código de saída: 0 se todas as verificações passarem; 1 caso contrário.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/infra/docker/docker-compose.dev.yml"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "AVISO: $ENV_FILE não existe; a usar $ROOT_DIR/.env.example." >&2
  ENV_FILE="$ROOT_DIR/.env.example"
fi

# Carrega KEY=VALUE do ficheiro sem substituir variáveis já definidas no ambiente.
load_env() {
  local key value
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "$line" || "$line" == \#* || "$line" != *=* ]] && continue
    key="${line%%=*}"
    value="${line#*=}"
    if [[ -z "${!key+x}" ]]; then
      export "$key=$value"
    fi
  done < "$ENV_FILE"
}
load_env

: "${POSTGRES_USER:=origuesser}"
: "${POSTGRES_DB:=origuesser}"
: "${MINIO_BUCKET:=origuesser-dev}"
: "${MAILPIT_HTTP_PORT:=8025}"

COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")
failures=0

pass() { echo "OK    $1"; }
fail() { echo "FALHA $1" >&2; failures=$((failures + 1)); }

echo "A arrancar db, minio e mailpit (ficheiro de ambiente: $ENV_FILE)"
if ! "${COMPOSE[@]}" up -d --wait db minio mailpit; then
  echo "FALHA não foi possível arrancar db, minio e mailpit (health checks)." >&2
  exit 1
fi

echo "A executar minio-init (criação do bucket)"
"${COMPOSE[@]}" up -d minio-init >/dev/null
if "${COMPOSE[@]}" wait minio-init >/dev/null; then
  pass "minio-init concluiu com sucesso (bucket $MINIO_BUCKET)"
else
  fail "minio-init terminou com erro (ver: docker compose logs minio-init)"
fi

# 1. PostGIS: a extensão tem de estar instalada na base de dados de desenvolvimento.
ext_name="$("${COMPOSE[@]}" exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc \
  "SELECT extname FROM pg_extension WHERE extname = 'postgis';" | tr -d '[:space:]')"
postgis_version="$("${COMPOSE[@]}" exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc \
  "SELECT PostGIS_Version();" | tr -d '\r' || true)"
if [[ "$ext_name" == "postgis" && -n "$postgis_version" ]]; then
  pass "PostGIS ativo na base $POSTGRES_DB (versão $postgis_version)"
else
  fail "extensão PostGIS não está ativa na base $POSTGRES_DB"
fi

# 2. MinIO: escrita e leitura de um objeto com as credenciais de exemplo, depois remoção.
#    Corre dentro de um contentor com o cliente AWS CLI, na mesma rede do MinIO.
s3_check='set -e
key="check-$(date +%s)-$$.txt"
printf "ok" | aws --endpoint-url http://minio:9000 s3 cp - "s3://$MINIO_BUCKET/$key" >/dev/null
content="$(aws --endpoint-url http://minio:9000 s3 cp "s3://$MINIO_BUCKET/$key" -)"
aws --endpoint-url http://minio:9000 s3 rm "s3://$MINIO_BUCKET/$key" >/dev/null
[ "$content" = "ok" ]'
if "${COMPOSE[@]}" run --rm -T --no-deps --entrypoint /bin/sh minio-init -c "$s3_check" >/dev/null 2>&1; then
  pass "MinIO aceita escrita e leitura no bucket $MINIO_BUCKET"
else
  fail "MinIO não aceitou escrita e leitura no bucket $MINIO_BUCKET"
fi

# 3. Mailpit: a API HTTP responde (a interface web usa a mesma porta).
if curl -fsS -o /dev/null "http://127.0.0.1:${MAILPIT_HTTP_PORT}/api/v1/info"; then
  pass "Mailpit acessível em http://127.0.0.1:${MAILPIT_HTTP_PORT}"
else
  fail "Mailpit não está acessível em http://127.0.0.1:${MAILPIT_HTTP_PORT}"
fi

if [[ "$failures" -gt 0 ]]; then
  echo "$failures verificação(ões) falharam." >&2
  exit 1
fi
echo "Todas as verificações passaram."
