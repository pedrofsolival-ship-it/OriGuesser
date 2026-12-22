# Ambiente de desenvolvimento com Docker

Este diretório contém o ambiente local de desenvolvimento do OriGuesser: PostgreSQL 16 com PostGIS, MinIO (armazenamento compatível S3, com um bucket criado ao arrancar) e Mailpit (receção de e-mails de teste).

## Serviços e portas

| Serviço | Imagem | Porta no computador (só 127.0.0.1) | Função |
|---|---|---|---|
| `db` | `postgis/postgis:16-3.7` (só `linux/amd64`) | 5432 | Base de dados PostgreSQL 16 com a extensão PostGIS |
| `minio` | `cgr.dev/chainguard/minio` (fixada por digest) | 9000 (API S3), 9001 (consola) | Armazenamento de objetos compatível S3 |
| `minio-init` | `cgr.dev/chainguard/minio-client` (fixada por digest, variante com shell) | não expõe portas | Espera pelo MinIO, cria o bucket `MINIO_BUCKET` e termina |
| `mailpit` | `ghcr.io/axllent/mailpit:v1.35.1` (fixada por etiqueta e digest) | 1025 (SMTP), 8025 (interface web e API) | Recebe os e-mails de teste |

As imagens estão fixadas no ficheiro `docker-compose.dev.yml`. As imagens da Chainguard e a do Mailpit são fixadas por digest; a etiqueta correspondente aparece num comentário, apenas como referência.

## Requisitos

- Docker Engine com o plugin Compose v2 (`docker compose version`). A verificação foi feita com Docker Engine 29.9.3 e Compose v5.7.1 (ver a secção Estado da verificação).

Os requisitos do restante projeto (Node.js e pnpm) estão no `README.md` da raiz.

## Configuração

Na raiz do repositório:

```bash
cp .env.example .env
```

Edite o ficheiro `.env` e substitua `POSTGRES_PASSWORD` e `MINIO_ROOT_PASSWORD` por valores próprios. Os valores de `.env.example` são apenas de exemplo.

`MINIO_ROOT_PASSWORD` deve ter pelo menos 8 caracteres e conter apenas letras, números e hífenes. O valor é usado no endereço `MC_HOST_local`, pelo que um valor com outros caracteres faz falhar o `minio-init`. O `check.sh` emite um aviso nesse caso.

O ficheiro `.env` está excluído do Git. Não coloque credenciais reais no `.env.example`.

## Plataforma

A imagem `postgis/postgis:16-3.7` só existe para `linux/amd64`. O serviço `db` declara `platform: linux/amd64`:

- Em computadores Apple Silicon (arm64), o Docker executa a imagem por emulação. O arranque é mais lento e a emulação pode ser instável.
- Em Linux arm64 sem emulação de `amd64` configurada, o serviço `db` não arranca.

## Imagens

Imagens usadas, com os digests verificados em 2026-12-16:

- Servidor `cgr.dev/chainguard/minio`: `sha256:28f164c066f5ed71e8735361910308da83c38782dd239e9a1218f515063a4f9c` (etiqueta `latest`, publicada a 2026-12-15).
- Cliente `cgr.dev/chainguard/minio-client`, variante com shell (usada no `minio-init` e no teste do `check.sh`): `sha256:cc80d38b740d9360db207fea5f07d138f91f18e7c145c82674e7cd75efe49cdb` (etiqueta `latest-dev`).
- Mailpit `ghcr.io/axllent/mailpit:v1.35.1`: `sha256:1f1a10999bb1ff72519f4d2693b1e08d878dd90f3beeb6abb5ecf1889f960721`.
- PostgreSQL `postgis/postgis:16-3.7`: `sha256:7c8b8ae51a120441fc62a8ff5a3109dd9d8f5f118394092b43d35615bc42bfbf` (verificado em 2026-12-22, igual no Docker Hub e no espelho `mirror.gcr.io`). O compose usa a etiqueta; a integração contínua obtém antes a imagem pelo digest, com `infra/docker/pull-postgis.sh`, que alterna entre as duas fontes e repete em caso de falha. O login no Docker Hub só é feito se existirem os segredos do repositório `DOCKERHUB_USERNAME` e `DOCKERHUB_TOKEN`.

Se o Docker Hub recusar o pedido (por exemplo, `toomanyrequests`), executar o mesmo script no computador antes de arrancar os serviços:

```bash
bash infra/docker/pull-postgis.sh
```

Pontos a ter em conta sobre as imagens do MinIO:

- São imagens sem distribuição de utilitários (distroless) e correm como utilizador não-root (uid 65532). A imagem do servidor executa só o binário `minio`, sem argumentos, pelo que o comando `server /data --console-address ":9001"` está explícito no compose.
- O servidor não inclui o cliente `mc` nem curl, por isso não tem health check dentro do contentor. O `minio-init` espera pelo servidor com um ciclo de novas tentativas (até 60 vezes, com dois segundos de intervalo).

### Licenças

ALERTA: a confirmar. A licença do MinIO (AGPL v3) e o estado de manutenção do projeto de código aberto não foram verificados em fonte primária nesta sessão.

As imagens do MinIO e da Chainguard destinam-se apenas a desenvolvimento e testes, e não devem ser distribuídas. A utilização em produção depende de decisão própria, a tomar na tarefa DEP-01.

## Arranque

Na raiz do repositório, com o ficheiro `.env` nessa pasta, é possível usar uma de duas formas equivalentes:

```bash
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml up -d
```

```bash
docker compose --project-directory . -f infra/docker/docker-compose.dev.yml up -d
```

A primeira indica explicitamente o ficheiro de variáveis. A segunda define a raiz do projeto como diretório de trabalho, e o Compose lê o `.env` dessa pasta. Em ambas, o Compose procura por omissão o `.env` no diretório do ficheiro `docker-compose.dev.yml` (`infra/docker/`), e não na raiz, por isso é preciso indicar uma destas opções.

Para ver o estado dos serviços:

```bash
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml ps -a
```

Os health checks de `db` e `mailpit` indicam `healthy` quando estão prontos. O `minio` não tem health check (ver acima). O `minio-init` deve aparecer como `exited (0)` depois de criar o bucket.

Para parar o ambiente sem apagar os dados:

```bash
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml down
```

Para parar e apagar os dados (volumes `db-data` e `minio-data`):

```bash
docker compose --env-file .env -f infra/docker/docker-compose.dev.yml down -v
```

## Jogar localmente

Com os serviços a funcionar e o `.env` criado a partir do `.env.example`, criar as tabelas e carregar a demonstração:

```bash
pnpm db:migrate
```

```bash
pnpm db:seed
```

Depois, arrancar a API e o site, cada um no seu terminal, e abrir `http://localhost:5173`:

```bash
pnpm --filter @origuesser/api dev
```

```bash
pnpm --filter @origuesser/web dev
```

## Ligações úteis

- PostgreSQL: `postgres://origuesser:<POSTGRES_PASSWORD>@127.0.0.1:5432/origuesser` (com os valores de exemplo, o utilizador e a base são `origuesser`).
- MinIO API: `http://127.0.0.1:9000`; consola: `http://127.0.0.1:9001` (utilizador e palavra-passe em `MINIO_ROOT_USER` e `MINIO_ROOT_PASSWORD`).
- Mailpit: `http://127.0.0.1:8025`; SMTP em `127.0.0.1:1025`, sem autenticação e sem TLS.

## Verificação

```bash
bash infra/docker/check.sh
```

O script arranca `db`, `minio` e `mailpit` (se necessário) e executa o `minio-init`. Depois verifica:

1. que a extensão PostGIS está ativa na base de dados;
2. que o MinIO aceita escrita, leitura e remoção de um objeto no bucket, a partir do contentor `minio-init`;
3. que o endpoint de saúde do MinIO responde a partir do anfitrião (`/minio/health/live`);
4. que a API do Mailpit responde.

Termina com código 0 se tudo passar e com código 1 caso contrário. Em caso de falha, imprime `docker compose logs --tail=50` dos serviços. Não remove contentores nem volumes. Requer `docker` e `curl`. Para usar um projeto Compose separado, defina `COMPOSE_PROJECT_NAME`. A integração contínua executa este script (job `docker`).

## Validação da configuração (sem arrancar contentores)

```bash
docker compose --env-file .env.example -f infra/docker/docker-compose.dev.yml config -q
```

Este comando valida a sintaxe do ficheiro e a presença das variáveis obrigatórias. Não verifica se as imagens existem, nem as descarrega, nem arranca serviços. Com o `.env.example`, as palavras-passe obrigatórias estão definidas, pelo que o comando deve terminar sem erros.

## Segurança

- Todas as portas estão ligadas a `127.0.0.1`, pelo que não ficam acessíveis a outras máquinas da rede.
- Os valores de `.env.example` são públicos e servem apenas para desenvolvimento local. Não os utilize em produção.
- O utilizador de desenvolvimento do MinIO é o utilizador raiz do servidor. Isto é aceitável apenas em desenvolvimento.

## Estado da verificação

Verificado em 2026-12-16, com Docker Engine 29.9.3 e Docker Compose v5.7.1, na execução de `check.sh` em Docker real:

- arranque de `db`, `minio`, `minio-init` e `mailpit`, com health checks de `db` e `mailpit`;
- extensão PostGIS ativa (PostgreSQL 16.16 com PostGIS 3.7);
- escrita, leitura e remoção de um objeto no MinIO, com o servidor a correr como uid 65532 sobre o volume `minio-data` sem ajustes de permissões;
- API do Mailpit a responder.

As imagens foram obtidas de `cgr.dev` (Chainguard), com os mesmos digests indicados acima. Para `postgis` e `mailpit` foram usados `mirror.gcr.io` e `ghcr.io`, por causa do limite de pedidos anónimos do Docker Hub. Os digests do Mailpit em `ghcr.io` correspondem à etiqueta `v1.35.1`.

Não verificado:

- Docker Compose 2.20 (a versão mínima indicada no check.sh e na configuração anterior);
- macOS (incluindo Apple Silicon, com emulação de `linux/amd64`);
- Windows;
- Linux arm64;
- bash 3.2.
