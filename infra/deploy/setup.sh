#!/usr/bin/env bash
# Cria a configuração do servidor. Uso: infra/deploy/setup.sh <domínio> [chave pública age para as cópias de segurança]
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

domain="${1:-}"
recipient="${2:-}"
[[ "$domain" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ ]] ||
  fail "uso: infra/deploy/setup.sh <domínio> [chave pública age]"
[[ -z "$recipient" || "$recipient" =~ ^age1[a-z0-9]+$ ]] || fail "a chave pública age começa por age1."
[[ ! -e "$ENV_FILE" ]] ||
  fail "$ENV_FILE já existe. Alterar esse ficheiro: uma palavra-passe nova não abriria a base de dados existente."

mkdir -p "$STATE_DIR"
password="$(openssl rand -hex 32)"
cat > "$ENV_FILE" << END
# Configuração do servidor. Contém segredos: não copiar para o repositório nem enviar por e-mail.
SITE_DOMAIN=$domain
POSTGRES_PASSWORD=$password

# Chave pública age (age1...) com que se cifram as cópias de segurança. A chave privada guarda-se noutro sítio.
BACKUP_RECIPIENT=$recipient
# Dias durante os quais se guardam as cópias neste servidor.
BACKUP_DAYS=14

# Registo e login. Exige SMTP_URL e MAIL_FROM, e uma política de privacidade publicada.
ACCOUNTS_ENABLED=false
SMTP_URL=
MAIL_FROM=

# "noindex" pede aos motores de pesquisa que ignorem o site; "all" autoriza-os.
ROBOTS=noindex
END
echo "Configuração criada em $ENV_FILE."
[[ -n "$recipient" ]] ||
  echo "AVISO: sem BACKUP_RECIPIENT não há cópias de segurança (ver docs/ops/BACKUP.md)."
echo "Passo seguinte: infra/deploy/deploy.sh"
