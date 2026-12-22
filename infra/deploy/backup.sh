#!/usr/bin/env bash
# Cópia de segurança cifrada da base de dados e das imagens (DEP-03). Ver docs/ops/BACKUP.md.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
require_env

recipient="$(read_env BACKUP_RECIPIENT)"
days="$(read_env BACKUP_DAYS)"
[[ -n "$recipient" ]] || fail "falta BACKUP_RECIPIENT em $ENV_FILE."
[[ "$days" =~ ^[0-9]+$ ]] || fail "BACKUP_DAYS tem de ser um número de dias."
command -v age > /dev/null || fail "falta o programa age (apt install age)."

backups="$STATE_DIR/backups"
mkdir -p "$backups"
work="$(mktemp -d "$backups/.em-curso-XXXXXX")"
trap 'rm -rf "$work"' EXIT

# A base de dados primeiro: uma imagem acrescentada entretanto fica a mais, em vez de faltar.
compose exec -T db pg_dump --username origuesser --format custom origuesser > "$work/database.dump"
compose run --rm -T --no-deps tools tar -C /data -cf - . > "$work/files.tar"
current_release > "$work/release"

name="origuesser-$(date -u +%Y%m%dT%H%M%SZ).tar.age"
tar -C "$work" -cf - database.dump files.tar release | age --recipient "$recipient" > "$work/$name"
# Só ganha o nome definitivo depois de completa.
mv "$work/$name" "$backups/$name"
find "$backups" -maxdepth 1 -type f -name 'origuesser-*.tar.age' -mtime "+$days" -delete
echo "Cópia criada: $backups/$name ($(du -h "$backups/$name" | cut -f 1))"
