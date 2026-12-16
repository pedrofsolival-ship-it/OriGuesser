# Ambiente de desenvolvimento com Docker

Este diretório contém o ambiente local de desenvolvimento do OriGuesser: PostgreSQL 16 com PostGIS, MinIO (armazenamento compatível S3, com o *bucket* criado ao arrancar) e Mailpit (receção de e-mails de teste).

## Serviços e portas

| Serviço | Imagem | Porta no computador (só 127.0.0.1) | Função |
|---|---|---|---|
| `db` | `postgis/postgis:16-3.7` | 5432 | Base de dados PostgreSQL 16 com a extensão PostGIS |
| `minio` | `chainguard/minio` (fixada por digest) | 9000 (API S3), 9001 (consola) | Armazenamento de objetos compatível S3 |
| `minio-init` | `chainguard/minio-client` (fixada por digest, variante com shell) | não expõe portas | Espera pelo MinIO, cria o *bucket* `MINIO_BUCKET` e termina |
| `mailpit` | `axllent/mailpit:v1.35.1` | 1025 (SMTP), 8025 (interface web e API) | Recebe os e-mails de teste |

As imagens estão fixadas no ficheiro `docker-compose.dev.yml`. As imagens da Chainguard são fixadas por digest do índice multi-arquitetura; a etiqueta correspondente (`latest` ou `latest-dev`) aparece num comentário, apenas como referência.

## Requisitos

- Docker com o plugin Compose v2.20 ou superior (`docker compose version`).
- Node.js 22 e pnpm 10 para o restante do projeto (ver `README.md` da raiz).

## Configuração

Na raiz do repositório:

```bash
cp .env.example .env
```

Depois de copiar, edita o `.env` e substitui `POSTGRES_PASSWORD` e `MINIO_ROOT_PASSWORD` por valores que só tu conheças. Os valores do `.env.example` são apenas de exemplo.

A palavra-passe do MinIO deve ter pelo menos 8 caracteres e, por ser usada num endereço (`MC_HOST_local`), deve conter apenas letras, números e hífenes.

O ficheiro `.env` está excluído do Git. Nunca o submetas nem coloques credenciais reais no `.env.example`.

## Imagens do MinIO

As imagens usadas são as da Chainguard, com os seguintes digests (verificados na consulta ao Docker Hub a 2026-12-16):

- Servidor `chainguard/minio`: `sha256:28f164c066f5ed71e8735361910308da83c38782dd239e9a1218f515063a4f9c` (`latest`, publicada a 2026-12-15).
- Cliente `chainguard/minio-client`, variante com shell (usada no `minio-init`): `sha256:cc80d38b740d9360db207fea5f07d138f91f18e7c145c82674e7cd75efe49cdb` (`latest-dev`).

Pontos a ter em conta:

- As imagens são distroless e correm como utilizador não-root. A imagem do servidor executa só o binário `minio`, sem argumentos, pelo que o comando `server /data --console-address ":9001"` está explícito no compose.
- O servidor não inclui o cliente `mc` nem curl, por isso o servidor não tem health check dentro do contentor. O `minio-init` espera pelo servidor com um ciclo de novas tentativas (até 60 vezes, com dois segundos de intervalo).
- As permissões do volume `minio-data` dependem do utilizador não-root da imagem. Se o servidor não conseguir escrever em `/data`, é preciso ajustar as permissões do volume. Este ponto não foi verificado (ver a secção Estado da verificação).

## Arranque

Na raiz do repositório:

```bash
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml up -d
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml ps -a
```

O comando `--env-file .env` é necessário porque o Compose procura o `.env` no diretório do ficheiro `docker-compose.dev.yml` (`infra/docker/`) e não na raiz. Os health checks de `db` e `mailpit` indicam `healthy` quando estão prontos. O `minio` não tem health check (ver acima). O `minio-init` deve aparecer como `exited (0)` depois de criar o bucket.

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

O script arranca `db`, `minio` e `mailpit` (se necessário), executa o `minio-init`, verifica que a extensão PostGIS está ativa, escreve, lê e apaga um objeto no MinIO com as credenciais do `.env` e confirma que a API do Mailpit responde. Termina com código 0 se tudo passar e com código 1 caso contrário. Requer `docker` e `curl`. A ARQ-04 executa este script em CI.

## Validação da configuração (sem arrancar contentores)

```bash
docker compose --env-file .env.example -f infra/docker/docker-compose.dev.yml config -q
```

Este comando valida a sintaxe, as variáveis e as imagens. Não arranca nenhum serviço. Com o `.env.example`, a palavra-passe `POSTGRES_PASSWORD` está definida, pelo que o comando deve terminar sem erros.

## Segurança

- Todas as portas estão ligadas a `127.0.0.1`, pelo que não ficam acessíveis a outras máquinas da rede.
- Os valores de `.env.example` são públicos e servem só para desenvolvimento local.
- O utilizador de desenvolvimento do MinIO é o utilizador raiz do servidor. Isto é aceitável apenas em desenvolvimento.

## Estado da verificação

Nesta versão, o Docker não estava disponível no ambiente em que a configuração foi preparada. Por isso, não foram verificados por execução:

- o arranque dos serviços e os health checks;
- a extensão PostGIS criada pela imagem;
- a escrita e leitura no MinIO e as permissões do volume `minio-data` para o utilizador não-root;
- o comando `mc ready` e o binário `mc` na variante `latest-dev`;
- a API do Mailpit e o comando `/mailpit readyz`.

Estes pontos devem ser confirmados com `bash infra/docker/check.sh` numa máquina com Docker.
