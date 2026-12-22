/// <reference types="node" />
// Uso: pnpm --filter @origuesser/api db:rollback <migração>, por exemplo `pnpm --filter @origuesser/api db:rollback 0001_core`. Ver infra/db/README.md.
import { fileURLToPath } from 'node:url';
import { rollbackMigration } from './rollback-migration';

const { DATABASE_URL: connectionString } = process.env;
const tag = process.argv[2];

if (connectionString === undefined || connectionString === '') {
  throw new Error('DATABASE_URL is required (see .env.example).');
}
if (tag === undefined) {
  throw new Error(
    'Usage: pnpm --filter @origuesser/api db:rollback <migration>, naming the last applied migration.',
  );
}

await rollbackMigration({
  connectionString,
  migrationsFolder: fileURLToPath(new URL('../../../infra/db/migrations', import.meta.url)),
  tag,
});
console.log(`Reverted ${tag}.`);
