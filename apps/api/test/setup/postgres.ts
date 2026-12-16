import { randomBytes } from 'node:crypto';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { PostgresInfo } from './context';

/** Dados do PostgreSQL arrancado e forma de o parar. */
export interface StartedPostgres {
  readonly info: Omit<PostgresInfo, 'templateDatabase'>;
  stop(): Promise<void>;
}

/** Nome da base de dados de administração criada pela imagem (`POSTGRES_DB`). */
const ADMIN_DATABASE = 'postgres';

/**
 * Arranca PostgreSQL com PostGIS, otimizado para testes: sem `fsync` (os dados são descartáveis)
 * e com os dados em `tmpfs`. A palavra-passe é aleatória em cada execução.
 *
 * O módulo do Testcontainers espera pela prontidão com o health check da imagem (`pg_isready`).
 *
 * @param image Imagem (ver `resolveTestImages`).
 */
export async function startPostgres(image: string): Promise<StartedPostgres> {
  const user = 'origuesser_test';
  const password = randomBytes(18).toString('hex');
  const container = await new PostgreSqlContainer(image)
    .withDatabase(ADMIN_DATABASE)
    .withUsername(user)
    .withPassword(password)
    // Até à versão 17 a imagem guarda os dados aqui; nas seguintes o `tmpfs` não tem efeito (só `fsync=off` conta).
    .withTmpFs({ '/var/lib/postgresql/data': 'rw' })
    .withCommand([
      'postgres',
      '-c',
      'fsync=off',
      '-c',
      'synchronous_commit=off',
      '-c',
      'full_page_writes=off',
      // Cada suite abre o seu pool (até 10 ligações) e as suites correm em paralelo.
      '-c',
      'max_connections=300',
    ])
    .start();

  return {
    info: {
      host: container.getHost(),
      port: container.getPort(),
      user,
      password,
      adminDatabase: ADMIN_DATABASE,
    },
    async stop() {
      await container.stop({ timeout: 5_000, remove: true, removeVolumes: true });
    },
  };
}
