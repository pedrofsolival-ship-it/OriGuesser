#!/usr/bin/env bash
# Repõe uma cópia de segurança, SUBSTITUINDO a base de dados e as imagens atuais. Ver docs/ops/BACKUP.md.
# Uso: infra/deploy/restore.sh <cópia.tar.age> <ficheiro com a chave privada age>
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_env

archive="${1:-}"
identity="${2:-}"
[[ -f "$archive" && -f "$identity" ]] ||
  fail "uso: infra/deploy/restore.sh <cópia.tar.age> <chave privada age>"
domain="$(read_env SITE_DOMAIN)"
if [[ "${OG_CONFIRM:-}" != "$domain" ]]; then
  echo "Isto apaga os dados atuais de $domain e repõe os de $(basename "$archive")."
  read -r -p "Para confirmar, escrever o domínio: " answer
  [[ "$answer" == "$domain" ]] || fail "cancelado; nada foi alterado."
fi

work="$(mktemp -d "$STATE_DIR/.restauro-XXXXXX")"
trap 'rm -rf "$work"' EXIT
# Decifra e verifica tudo antes de tocar nos dados.
age --decrypt --identity "$identity" "$archive" | tar -C "$work" -xf -
for file in database.dump files.tar; do
  [[ -s "$work/$file" ]] || fail "a cópia não tem $file."
done
tar -tf "$work/files.tar" > /dev/null

compose up --detach --wait db
compose exec -T db pg_restore --list < "$work/database.dump" > /dev/null
compose stop web api
compose exec -T db dropdb --username origuesser --maintenance-db postgres --if-exists --force origuesser
compose exec -T db createdb --username origuesser --maintenance-db postgres --template template0 origuesser
compose exec -T db pg_restore --username origuesser --dbname origuesser --no-owner --exit-on-error \
  < "$work/database.dump"
compose run --rm -T --no-deps tools sh -c 'find /data -mindepth 1 -delete && tar -C /data -xf -' \
  < "$work/files.tar"
# A cópia pode ser de uma versão mais antiga do que a instalada.
compose run --rm tools node dist/migrate.js
compose up --detach --wait api web
echo "Cópia reposta."
