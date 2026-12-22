import { afterEach, beforeEach, describe, expect, inject, it } from 'vitest';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import pg from 'pg';
import { listMigrations, rollbackMigration } from '../../scripts/rollback-migration';
import { buildConnectionUrl, quoteIdentifier, uniqueDatabaseName } from '../setup/connection';
import { applyMigrations, resolveMigrationsFolder } from '../setup/template';

/** Descrição do esquema público (colunas, restrições, índices, tipos e extensões), para comparar antes e depois. */
const SCHEMA_QUERY = `
  select 'column' as kind, table_name || '.' || column_name || ':' || udt_name || ':' || is_nullable as item
    from information_schema.columns where table_schema = 'public'
  union all select 'constraint', conrelid::regclass || ':' || conname || ':' || pg_get_constraintdef(oid)
    from pg_constraint where connamespace = 'public'::regnamespace and conrelid <> 0
  union all select 'index', indexdef from pg_indexes where schemaname = 'public'
  union all select 'enum', t.typname || ':' || e.enumlabel
    from pg_enum e join pg_type t on t.oid = e.enumtypid where t.typnamespace = 'public'::regnamespace
  union all select 'extension', extname::text from pg_extension
  order by 1, 2`;

describe('migrations can be applied and reverted', () => {
  const { postgres } = inject('infrastructure');
  const folder = resolveMigrationsFolder();
  if (folder === undefined) throw new Error('infra/db/migrations has no migrations');
  let name: string;
  let url: string;
  let client: pg.Client;

  async function admin(statement: string): Promise<void> {
    const connection = new pg.Client({
      connectionString: buildConnectionUrl(postgres, postgres.adminDatabase),
    });
    await connection.connect();
    try {
      await connection.query(statement);
    } finally {
      await connection.end();
    }
  }
  const describeSchema = async (): Promise<{ kind: string; item: string }[]> =>
    (await client.query<{ kind: string; item: string }>(SCHEMA_QUERY)).rows;

  beforeEach(async () => {
    name = uniqueDatabaseName('og_rollback');
    url = buildConnectionUrl(postgres, name);
    // Base de dados vazia (não é cópia do modelo, que já vem migrado).
    await admin(`CREATE DATABASE ${quoteIdentifier(name)} TEMPLATE template0`);
    client = new pg.Client({ connectionString: url });
    await client.connect();
  });

  afterEach(async () => {
    await client.end();
    await admin(`DROP DATABASE IF EXISTS ${quoteIdentifier(name)} WITH (FORCE)`);
  });

  it('reverting every migration restores the empty schema, and they can be applied again', async () => {
    const before = await describeSchema();
    await applyMigrations(url, folder);
    const migrated = await describeSchema();
    expect(migrated.length).toBeGreaterThan(before.length);

    for (const { tag } of listMigrations(folder).reverse()) {
      await rollbackMigration({ connectionString: url, migrationsFolder: folder, tag });
    }
    expect(await describeSchema()).toEqual(before);

    await applyMigrations(url, folder);
    expect(await describeSchema()).toEqual(migrated);
  });

  it('can be reverted in a database created by the PostGIS image, with its extra extension', async () => {
    await client.query('CREATE EXTENSION postgis; CREATE EXTENSION postgis_topology;');
    await applyMigrations(url, folder);

    for (const { tag } of listMigrations(folder).reverse()) {
      await rollbackMigration({ connectionString: url, migrationsFolder: folder, tag });
    }

    const { rows } = await client.query('select extname from pg_extension');
    expect(rows).toEqual([{ extname: 'plpgsql' }]);
  });

  it('refuses to revert anything but the last applied migration', async () => {
    await applyMigrations(url, folder);
    const migrated = await describeSchema();
    const [first] = listMigrations(folder);

    await expect(
      rollbackMigration({
        connectionString: url,
        migrationsFolder: folder,
        tag: first?.tag ?? '',
      }),
    ).rejects.toThrow(/last applied migration/);

    expect(await describeSchema()).toEqual(migrated);
  });

  it('refuses to revert when no migration was applied', async () => {
    await expect(
      rollbackMigration({ connectionString: url, migrationsFolder: folder, tag: 'any' }),
    ).rejects.toThrow(/No migration/);
  });

  it('leaves the database untouched when the down script fails halfway', async () => {
    await applyMigrations(url, folder);
    const migrated = await describeSchema();
    const last = listMigrations(folder).at(-1)?.tag ?? '';
    const broken = mkdtempSync(path.join(tmpdir(), 'og-down-'));
    try {
      cpSync(folder, broken, { recursive: true });
      writeFileSync(
        path.join(broken, 'down', `${last}.sql`),
        'DROP TABLE guesses; DROP TABLE missing_table;',
      );

      await expect(
        rollbackMigration({ connectionString: url, migrationsFolder: broken, tag: last }),
      ).rejects.toThrow(/missing_table/);
    } finally {
      rmSync(broken, { recursive: true, force: true });
    }

    expect(await describeSchema()).toEqual(migrated);
    // O registo da migração também ficou: aplicar de novo não faz nada.
    await expect(applyMigrations(url, folder)).resolves.toBeUndefined();
  });
});
