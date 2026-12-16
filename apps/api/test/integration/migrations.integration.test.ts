import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { sql } from 'drizzle-orm';
import pg from 'pg';
import { buildConnectionUrl, quoteIdentifier, uniqueDatabaseName } from '../setup/connection';
import { createTemplateDatabase } from '../setup/template';
import { createDatabase, type Database } from '../../src/db';

/** Pasta de migrações do Drizzle, mínima, com uma tabela e um índice (duas instruções). */
function writeMigrations(folder: string): void {
  mkdirSync(path.join(folder, 'meta'), { recursive: true });
  writeFileSync(
    path.join(folder, 'meta', '_journal.json'),
    JSON.stringify({
      version: '7',
      dialect: 'postgresql',
      entries: [
        { idx: 0, version: '7', when: 1_700_000_000_000, tag: '0000_places', breakpoints: true },
      ],
    }),
  );
  writeFileSync(
    path.join(folder, '0000_places.sql'),
    [
      'CREATE TABLE "migrated_places" ("id" serial PRIMARY KEY, "name" text NOT NULL);',
      '--> statement-breakpoint',
      'CREATE INDEX "migrated_places_name_idx" ON "migrated_places" ("name");',
    ].join('\n'),
  );
}

describe('template with migrations', () => {
  const { postgres } = inject('infrastructure');
  const templateName = uniqueDatabaseName('og_tpl');
  const copyName = uniqueDatabaseName('og_copy');
  let folder: string;

  async function admin<T>(action: (client: pg.Client) => Promise<T>): Promise<T> {
    const client = new pg.Client({
      connectionString: buildConnectionUrl(postgres, postgres.adminDatabase),
    });
    client.on('error', () => undefined);
    await client.connect();
    try {
      return await action(client);
    } finally {
      await client.end();
    }
  }

  let copy: Database | undefined;
  const getCopy = (): Database => {
    if (copy === undefined) throw new Error('The database copy was not created.');
    return copy;
  };

  // O modelo e a cópia criam-se uma vez, antes dos testes: estes só leem, por isso a ordem é indiferente.
  beforeAll(async () => {
    folder = mkdtempSync(path.join(tmpdir(), 'og-migrations-'));
    writeMigrations(folder);
    const result = await createTemplateDatabase(
      { ...postgres, templateDatabase: templateName },
      folder,
    );
    expect(result).toEqual({ migrationsApplied: true });
    await admin((client) =>
      client.query(
        `CREATE DATABASE ${quoteIdentifier(copyName)} TEMPLATE ${quoteIdentifier(templateName)}`,
      ),
    );
    copy = createDatabase({
      connectionString: buildConnectionUrl(postgres, copyName),
      onError: () => undefined,
    });
  });

  afterAll(async () => {
    await copy?.close();
    rmSync(folder, { recursive: true, force: true });
    await admin(async (client) => {
      await client.query(`DROP DATABASE IF EXISTS ${quoteIdentifier(copyName)} WITH (FORCE)`);
      await client
        .query(`ALTER DATABASE ${quoteIdentifier(templateName)} IS_TEMPLATE false`)
        .catch(() => undefined);
      await client.query(`DROP DATABASE IF EXISTS ${quoteIdentifier(templateName)} WITH (FORCE)`);
    });
  });

  it('copies of the template include the migrations', async () => {
    const tables = await getCopy().orm.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' and table_name = 'migrated_places'`,
    );
    const migrations = await getCopy().orm.execute<{ total: string }>(
      sql`select count(*)::text as total from drizzle.__drizzle_migrations`,
    );
    const index = await getCopy().orm.execute<{ indexname: string }>(
      sql`select indexname from pg_indexes where indexname = 'migrated_places_name_idx'`,
    );

    expect(tables.rows).toEqual([{ table_name: 'migrated_places' }]);
    expect(migrations.rows[0]?.total).toBe('1');
    expect(index.rows).toHaveLength(1);
  });

  it('copies of the template have PostGIS', async () => {
    const result = await getCopy().orm.execute<{ extname: string }>(
      sql`select extname from pg_extension where extname = 'postgis'`,
    );

    expect(result.rows).toEqual([{ extname: 'postgis' }]);
  });
});
