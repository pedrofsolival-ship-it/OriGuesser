/// <reference types="node" />
import { readFileSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';

/** Entrada do diário de migrações do Drizzle. */
export interface MigrationEntry {
  /** Nome do ficheiro SQL, sem extensão. */
  readonly tag: string;
  /** Data de geração (ms), que o Drizzle guarda em `created_at` ao aplicar a migração. */
  readonly when: number;
}

/** Migrações existentes na pasta, por ordem de aplicação. */
export function listMigrations(migrationsFolder: string): MigrationEntry[] {
  const journal = JSON.parse(
    readFileSync(path.join(migrationsFolder, 'meta', '_journal.json'), 'utf8'),
  ) as { entries: MigrationEntry[] };
  return journal.entries.map(({ tag, when }) => ({ tag, when }));
}

/**
 * Reverte a última migração aplicada, com o SQL de `down/<tag>.sql`, e apaga o seu registo.
 * Tudo numa transação: se falhar, a base de dados fica como estava. **Apaga dados.**
 *
 * O Drizzle só aplica migrações; por isso a reversão é escrita à mão para cada uma.
 *
 * @param options.tag Migração a reverter. Tem de ser a última aplicada, para que ninguém reverta outra por engano.
 */
export async function rollbackMigration(options: {
  readonly connectionString: string;
  readonly migrationsFolder: string;
  readonly tag: string;
}): Promise<void> {
  const { connectionString, migrationsFolder, tag } = options;
  const client = new pg.Client({ connectionString });
  client.on('error', () => undefined);
  await client.connect();
  try {
    await client.query('BEGIN');
    try {
      const last = await findLastApplied(client);
      const entry = listMigrations(migrationsFolder).find(({ when }) => when === last.when);
      if (entry?.tag !== tag) {
        throw new Error(
          `"${tag}" is not the last applied migration (${entry?.tag ?? 'unknown to this folder'}).`,
        );
      }
      await client.query(readFileSync(path.join(migrationsFolder, 'down', `${tag}.sql`), 'utf8'));
      await client.query('DELETE FROM drizzle.__drizzle_migrations WHERE id = $1', [last.id]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  } finally {
    await client.end();
  }
}

async function findLastApplied(client: pg.Client): Promise<{ id: number; when: number }> {
  const table = await client.query<{ found: boolean }>(
    `SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS found`,
  );
  if (table.rows[0]?.found === true) {
    await client.query('LOCK TABLE drizzle.__drizzle_migrations IN EXCLUSIVE MODE');
    const applied = await client.query<{ id: number; created_at: string }>(
      'SELECT id, created_at FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1',
    );
    const row = applied.rows[0];
    if (row !== undefined) return { id: row.id, when: Number(row.created_at) };
  }
  throw new Error('No migration is applied to this database.');
}
