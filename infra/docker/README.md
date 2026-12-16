# Ambiente de desenvolvimento com Docker

Este diretório contém o ambiente local de desenvolvimento do OriGuesser: PostgreSQL 16 com PostGIS, MinIO (armazenamento compatível S3, com o *bucket* criado ao arrancar) e Mailpit (receção de e-mails de teste).

## Serviços e portas

| Serviço | Imagem | Porta no computador (só 127.0.0.1) | Função |
|---|---|---|---|
| `db` | `postgis/postgis:16-3.7` | 5432 | Base de dados PostgreSQL 16 com a extensão PostGIS |
| `minio` | `MINIO_IMAGE` (ver abaixo) | 9000 (API S3), 9001 (consola) | Armazenamento de objetos compatível S3 |
| `minio-init` | `amazon/aws-cli:2.44.1` | não expõe portas | Cria o *bucket* `MINIO_BUCKET` e termina |
| `mailpit` | `axllent/mailpit:v1.35.1` | 1025 (SMTP), 8025 (interface web e API) | Recebe os e-mails de teste |

As versões das imagens estão fixadas no ficheiro `docker-compose.dev.yml`. Não se usam etiquetas `latest`.

## Requisitos

- Docker com o plugin Compose v2 (`docker compose version`).
- Node.js 22 e pnpm 10 para o restante do projeto (ver `README.md` da raiz).

## Configuração

Na raiz do repositório:

```bash
cp .env.example .env
```

Depois de copiar, edita o `.env`:

1. Preenche `MINIO_IMAGE` (ver a secção seguinte). Sem este valor, o Compose recusa-se a arrancar.
2. Substitui `POSTGRES_PASSWORD` e `MINIO_ROOT_PASSWORD` por valores que só tu conheças. Os valores do `.env.example` são apenas de exemplo.

O ficheiro `.env` está excluído do Git. Nunca o submetas nem coloques credenciais reais no `.env.example`.

## Imagem do MinIO

A imagem do MinIO não está fixada no repositório porque não foi possível confirmar, no momento da ARQ-03, uma etiqueta publicada e mantida. O repositório oficial `minio/minio` não existe no Docker Hub (resposta HTTP 404) e o registo `quay.io` exige autenticação para listar etiquetas. Por isso:

- `MINIO_IMAGE` tem de ser definido pelo programador ou pelo utilizador, com uma etiqueta concreta e verificada (por exemplo, uma etiqueta publicada no registo indicado pelo fornecedor do MinIO).
- A decisão sobre a origem da imagem (registo oficial, imagem própria ou outro servidor compatível com S3) está pendente e foi registada como dúvida ao utilizador.

## Arranque

Na raiz do repositório:

```bash
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml up -d
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml ps
```

O comando `--env-file .env` é necessário porque o Compose procura o `.env` no diretório do ficheiro `docker-compose.dev.yml` (`infra/docker/`) e não na raiz. Os `health checks` indicam `healthy` quando cada serviço está pronto.

Para parar o ambiente sem apagar os dados:

```bash
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml down
```

Para parar e apagar os dados (volumes `db-data` e `minio-data`):

```bash
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml down -v
```

## Ligações úteis

- PostgreSQL: `postgres://origuesser:<POSTGRES_PASSWORD>@127.0.0.1:5432/origuesser` (com os valores de exemplo, o utilizador e a base são `origuesser`).
- MinIO API: `http://127.0.0.1:9000`; consola: `http://127.0.0.1:9001` (utilizador e palavra-passe em `MINIO_ROOT_USER` e `MINIO_ROOT_PASSWORD`).
- Mailpit: `http://127.0.0.1:8025`; SMTP em `127.0.0.1:1025`, sem autenticação e sem TLS.

## Verificação

```bash
bash infra/docker/check.sh
```

O script arranca os serviços (se necessário), confirma que o `minio-init` concluiu, verifica que a extensão PostGIS está ativa, escreve e lê um objeto no MinIO com as credenciais do `.env` (e apaga-o depois) e confirma que a API do Mailpit responde. Termina com código 0 se tudo passar e com código 1 caso contrário. Requer `docker` e `curl`. Em CI, a ARQ-04 executa este script; nessa altura pode ser definido `MINIO_IMAGE` como variável de ambiente.

## Validação da configuração (sem arrancar contentores)

```bash
MINIO_IMAGE=<etiqueta> docker compose --env-file .env.example -f infra/docker/docker-compose.dev.yml config -q
```

Este comando só valida a sintaxe e as variáveis. Não arranca nenhum serviço.

## Segurança

- Todas as portas estão ligadas a `127.0.0.1`, pelo que não ficam acessíveis a outras máquinas da rede.
- Os valores de `.env.example` são públicos e servem só para desenvolvimento local.
- O utilizador de desenvolvimento do MinIO é o utilizador raiz do servidor. Isto é aceitável apenas em desenvolvimento.
