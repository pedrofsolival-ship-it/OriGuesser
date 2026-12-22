#!/usr/bin/env bash
# Volta a uma versão já construída neste servidor. Uso: infra/deploy/rollback.sh [versão]; por omissão, a anterior.
# Não reverte a base de dados: ver docs/ops/DEPLOY.md.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_env

version="${1:-}"
if [[ -z "$version" ]]; then
  [[ -s "$PREVIOUS_FILE" ]] ||
    fail "não há versão anterior registada. Indicar uma: docker image ls origuesser-api"
  version="$(cat "$PREVIOUS_FILE")"
fi
for image in origuesser-api origuesser-web; do
  docker image inspect "$image:$version" > /dev/null 2>&1 || fail "não existe a imagem $image:$version."
done

IMAGE_TAG="$version" compose up --detach --wait api web
record_release "$version"
echo "Versão $version reposta."
