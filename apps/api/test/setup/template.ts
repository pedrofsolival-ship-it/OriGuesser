import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { buildConnectionUrl, quoteIdentifier } from './connection';
import type { PostgresInfo } from './context';

/** Pasta de migrações do repositório (partilhada, ver `drizzle.config.ts`): `infra/db/migrations`. */
const DEFAULT_MIGRATIONS_FOLDER = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../infra/db/migrations',
);

/**
 * Pasta de migrações a aplicar ao modelo, ou `undefined` se ainda não existirem migrações
 * (a tarefa BD-01 cria a primeira). Uma pasta pedida em `TEST_MIGRATIONS_DIR` tem de existir.
 *
 * @param env Ambiente onde se lê `TEST_MIGRATIONS_DIR`.
 * @throws Error Se `TEST_MIGRATIONS_DIR` apontar para uma pasta sem diário de migrações do Drizzle.
 */
export function resolveMigrationsFolder(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const requested = env['TEST_MIGRATIONS_DIR']?.trim();
  const folder = requested === undefined || requested === '' ? undefined : path.resolve(requested);
  const candidate = folder ?? DEFAULT_MIGRATIONS_FOLDER;
  if (existsSync(path.join(candidate, 'meta', '_journal.json'))) return candidate;
  if (folder !== undefined) {
    throw new Error(`TEST_MIGRATIONS_DIR: no Drizzle migration journal found in ${folder}.`);
  }
  return undefined;
}

/**
 * Aplica as migrações do Drizzle a uma base de dados.
 *
 * @param connectionString URL de ligação à base de dados.
 * @param migrationsFolder Pasta com `meta/_journal.json` e os ficheiros SQL.
 */
export async function applyMigrations(
  connectionString: string,
  migrationsFolder: string,
): Promise<void> {
  const client = new pg.Client({ connectionString });
  client.on('error', () => undefined);
  await client.connect();
  try {
    await migrate(drizzle({ client }), { migrationsFolder });
  } finally {
    await client.end();
  }
}

/** Resultado de {@link createTemplateDatabase}. */
export interface TemplateResult {
  /** Se se aplicaram migrações (falso enquanto não houver `infra/db/migrations`). */
  readonly migrationsApplied: boolean;
}

/**
 * Cria a base de dados modelo: extensão PostGIS e migrações. No fim fica marcada como modelo
 * (`IS_TEMPLATE`) e sem aceitar ligações (`ALLOW_CONNECTIONS false`), porque o PostgreSQL só
 * copia um modelo (`CREATE DATABASE ... TEMPLATE`) se ninguém estiver ligado a ele; assim
 * nenhum teste o pode estragar nem bloquear.
 *
 * @param postgres Ligação ao servidor (com o nome do modelo a criar).
 * @param migrationsFolder Pasta de migrações, se existir.
 */
export async function createTemplateDatabase(
  postgres: PostgresInfo,
  migrationsFolder: string | undefined,
): Promise<TemplateResult> {
  const template = quoteIdentifier(postgres.templateDatabase);
  const admin = new pg.Client({
    connectionString: buildConnectionUrl(postgres, postgres.adminDatabase),
  });
  admin.on('error', () => undefined);
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${template}`);
  } finally {
    await admin.end();
  }

  const templateUrl = buildConnectionUrl(postgres, postgres.templateDatabase);
  const client = new pg.Client({ connectionString: templateUrl });
  client.on('error', () => undefined);
  await client.connect();
  try {
    await client.query('CREATE EXTENSION IF NOT EXISTS postgis');
  } finally {
    await client.end();
  }

  if (migrationsFolder !== undefined) {
    await applyMigrations(templateUrl, migrationsFolder);
  }

  const seal = new pg.Client({
    connectionString: buildConnectionUrl(postgres, postgres.adminDatabase),
  });
  seal.on('error', () => undefined);
  await seal.connect();
  try {
    await seal.query(`ALTER DATABASE ${template} WITH ALLOW_CONNECTIONS false IS_TEMPLATE true`);
  } finally {
    await seal.end();
  }
  return { migrationsApplied: migrationsFolder !== undefined };
}
