#!/usr/bin/env bash
# Carrega conteúdo no servidor.
# Uso: infra/deploy/content.sh <pasta> [--verificar]   mapa e fotografias (ver infra/content/README.md)
#      infra/deploy/content.sh --demonstracao           mapa fictício
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_env

if [[ "${1:-}" == "--demonstracao" ]]; then
  compose run --rm tools node dist/db-seed.js
  exit 0
fi
[[ -d "${1:-}" ]] || fail "uso: infra/deploy/content.sh <pasta> [--verificar]"
[[ -z "${2:-}" || "$2" == "--verificar" ]] || fail "opção desconhecida: $2"
folder="$(cd "$1" && pwd)"
# Passa os ficheiros por um arquivo, e não por um volume: o contentor não corre com o utilizador desta pasta.
# shellcheck disable=SC2016
tar -C "$folder" -cf - . | compose run --rm -T tools sh -c \
  'mkdir /tmp/content && tar -C /tmp/content --no-same-owner -xf - && exec node dist/import-content.js /tmp/content "$@"' \
  sh ${2:+"$2"}
