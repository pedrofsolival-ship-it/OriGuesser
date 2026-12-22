#!/usr/bin/env bash
# Instala a versão do código que está nesta pasta: constrói, faz uma cópia de segurança, migra e arranca.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_env

version="$(git -C "$ROOT_DIR" rev-parse --short=12 HEAD)"
[[ -z "$(git -C "$ROOT_DIR" status --porcelain)" ]] || version="$version-alterada"
export IMAGE_TAG="$version"

echo "== Construir a versão $version"
compose build api web

if [[ -s "$RELEASE_FILE" ]]; then
  if [[ -n "$(read_env BACKUP_RECIPIENT)" ]]; then
    IMAGE_TAG="$(current_release)" "$DEPLOY_DIR/backup.sh"
  else
    echo "AVISO: sem cópia de segurança antes de migrar (BACKUP_RECIPIENT não está definida)." >&2
  fi
fi

echo "== Migrar a base de dados"
compose up --detach --wait db
compose run --rm tools node dist/migrate.js

echo "== Arrancar"
if ! compose up --detach --wait --remove-orphans api web; then
  compose logs --tail 50 api web >&2
  if [[ -s "$RELEASE_FILE" ]]; then
    fail "a versão $version não arrancou. Repor a anterior com: infra/deploy/rollback.sh $(current_release)"
  fi
  fail "a versão $version não arrancou."
fi

record_release "$version"
echo "Versão $version instalada em https://$(read_env SITE_DOMAIN)"
