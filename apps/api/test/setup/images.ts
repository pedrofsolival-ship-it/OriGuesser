/**
 * Imagens Docker dos testes de integração. Configuráveis por variáveis de ambiente, nunca `latest`.
 *
 * | Variável                | Serviço                              | Valor por omissão |
 * |-------------------------|--------------------------------------|-------------------|
 * | `TEST_POSTGIS_IMAGE`    | PostgreSQL com PostGIS               | espelho do Google (sem limite de pedidos anónimos) |
 * | `TEST_MINIO_IMAGE`      | MinIO (armazenamento compatível S3)  | Chainguard, fixada por digest (decisão P33) |
 * | `TEST_MINIO_CLIENT`     | Cliente `mc` do MinIO                | Chainguard, fixada por digest (decisão P33) |
 * | `TEST_MAILPIT_IMAGE`    | Mailpit (servidor SMTP de testes)    | GitHub, fixada por digest |
 * | `RYUK_CONTAINER_IMAGE`  | Ryuk (limpeza do Testcontainers)     | espelho do Google, mesma imagem do Docker Hub |
 *
 * O nome da última variável é o que a versão do `testcontainers` em uso lê (`reaper.js`).
 */

/** PostgreSQL 16 com PostGIS 3.7, a mesma imagem da CI e do ambiente de desenvolvimento. */
export const DEFAULT_POSTGIS_IMAGE = 'mirror.gcr.io/postgis/postgis:16-3.7';

/** MinIO da Chainguard (mesmo digest do `docker-compose.dev.yml`). */
export const DEFAULT_MINIO_IMAGE =
  'cgr.dev/chainguard/minio@sha256:28f164c066f5ed71e8735361910308da83c38782dd239e9a1218f515063a4f9c';

/** Cliente MinIO da Chainguard (mesmo digest do `docker-compose.dev.yml`; variante com shell). */
export const DEFAULT_MINIO_CLIENT_IMAGE =
  'cgr.dev/chainguard/minio-client@sha256:cc80d38b740d9360db207fea5f07d138f91f18e7c145c82674e7cd75efe49cdb';

/** Mailpit (mesmo digest do `docker-compose.dev.yml`). */
export const DEFAULT_MAILPIT_IMAGE =
  'ghcr.io/axllent/mailpit:v1.35.1@sha256:1f1a10999bb1ff72519f4d2693b1e08d878dd90f3beeb6abb5ecf1889f960721';

/**
 * Ryuk 0.14.0, a versão que o `testcontainers` 12.2.3 usa por omissão, no espelho do Google.
 * O digest é o da imagem `testcontainers/ryuk:0.14.0` do Docker Hub (verificado com `docker pull`).
 */
export const DEFAULT_RYUK_IMAGE =
  'mirror.gcr.io/testcontainers/ryuk:0.14.0@sha256:7c1a8a9a47c780ed0f983770a662f80deb115d95cce3e2daa3d12115b8cd28f0';

/** Imagens usadas por uma execução dos testes de integração. */
export interface TestImages {
  readonly postgis: string;
  readonly minio: string;
  readonly minioClient: string;
  readonly mailpit: string;
  readonly ryuk: string;
}

const DIGEST_SUFFIX = /@sha256:[0-9a-f]{64}$/;

/**
 * Garante que a imagem está fixada: tem um digest `sha256` ou uma etiqueta explícita diferente de `latest`.
 *
 * @param variable Nome da variável de ambiente, para a mensagem de erro.
 * @param image Nome da imagem.
 */
export function assertPinnedImage(variable: string, image: string): void {
  if (DIGEST_SUFFIX.test(image)) return;
  // A etiqueta está depois da última barra (a porta de um registo também usa `:`, mas fica antes).
  const reference = image.slice(image.lastIndexOf('/') + 1);
  const separator = reference.indexOf(':');
  const tag = separator === -1 ? undefined : reference.slice(separator + 1);
  // Uma referência com `@` mas sem digest `sha256` válido (já aceite acima) está mal formada.
  if (reference.includes('@') || tag === undefined || tag === '' || tag === 'latest') {
    throw new Error(
      `${variable}: the image "${image}" must be pinned: use an explicit tag other than "latest" or a @sha256 digest.`,
    );
  }
}

function pick(env: NodeJS.ProcessEnv, variable: string, fallback: string): string {
  const value = env[variable]?.trim();
  const image = value === undefined || value === '' ? fallback : value;
  assertPinnedImage(variable, image);
  return image;
}

/**
 * Resolve as imagens a partir do ambiente, com os valores por omissão acima.
 *
 * @param env Ambiente onde se leem as variáveis (por omissão `process.env`).
 * @throws Error Se alguma imagem não estiver fixada (sem etiqueta, ou `latest`).
 */
export function resolveTestImages(env: NodeJS.ProcessEnv = process.env): TestImages {
  return {
    postgis: pick(env, 'TEST_POSTGIS_IMAGE', DEFAULT_POSTGIS_IMAGE),
    minio: pick(env, 'TEST_MINIO_IMAGE', DEFAULT_MINIO_IMAGE),
    minioClient: pick(env, 'TEST_MINIO_CLIENT', DEFAULT_MINIO_CLIENT_IMAGE),
    mailpit: pick(env, 'TEST_MAILPIT_IMAGE', DEFAULT_MAILPIT_IMAGE),
    ryuk: pick(env, 'RYUK_CONTAINER_IMAGE', DEFAULT_RYUK_IMAGE),
  };
}
