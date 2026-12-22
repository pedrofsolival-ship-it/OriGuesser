/// <reference types="node" />
// Aplica as migrações em falta. É o comando de produção; em desenvolvimento usa-se `pnpm db:migrate`.
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

/** Número arbitrário, mas sempre o mesmo: impede duas migrações em simultâneo. */
const LOCK_ID = 4_807_526;

const { DATABASE_URL: connectionString } = process.env;
if (connectionString === undefined || connectionString === '') {
  throw new Error('DATABASE_URL is required.');
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  await client.query('select pg_advisory_lock($1)', [LOCK_ID]);
  await migrate(drizzle({ client }), {
    migrationsFolder: fileURLToPath(new URL('../../../infra/db/migrations', import.meta.url)),
  });
  console.log('Migrations are up to date.');
} finally {
  // Fechar a ligação liberta o bloqueio.
  await client.end();
}
