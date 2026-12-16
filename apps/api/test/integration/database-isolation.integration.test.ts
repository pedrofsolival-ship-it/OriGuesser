import { describe, expect, inject, it } from 'vitest';
import { sql } from 'drizzle-orm';
import pg from 'pg';
import { createDatabase } from '../../src/db';
import { buildConnectionUrl } from '../setup/connection';
import { createTestDatabase, useTestDatabase, type TestDatabase } from '../support';

async function tableExists(database: TestDatabase, table: string): Promise<boolean> {
  const result = await database.database.orm.execute<{ found: boolean }>(
    sql`select to_regclass(${`public.${table}`}) is not null as found`,
  );
  return result.rows[0]?.found === true;
}

describe('per-test isolation (scope: test)', () => {
  const getDatabase = useTestDatabase({ scope: 'test' });

  // Os dois testes são idênticos de propósito: cada um tem de encontrar a base de dados limpa,
  // qualquer que seja a ordem de execução. Sem isolamento, o segundo a correr falha.
  it.each(['first', 'second'])('starts from a clean database (%s test)', async () => {
    const database = getDatabase();
    expect(await tableExists(database, 'isolation_probe')).toBe(false);

    await database.database.orm.execute(sql`create table isolation_probe (id integer primary key)`);
    await database.database.orm.execute(sql`insert into isolation_probe values (1)`);

    expect(await tableExists(database, 'isolation_probe')).toBe(true);
  });
});

describe('per-suite isolation (scope: suite)', () => {
  const getDatabase = useTestDatabase();

  // Um único teste: o que o isolamento por suite garante é partilhar a base de dados dentro do
  // ficheiro, e dois testes dependentes da ordem de execução falhariam com `--sequence.shuffle`.
  it('shares one database across the whole suite', async () => {
    await getDatabase().database.orm.execute(sql`create table suite_probe (id integer)`);
    await getDatabase().database.orm.execute(sql`insert into suite_probe values (1)`);

    // A mesma suite, outra ligação: o pool abre ligações novas e continua a ver os dados.
    const other = createDatabase({
      connectionString: getDatabase().url,
      onError: () => undefined,
    });
    try {
      const result = await other.orm.execute<{ total: string }>(
        sql`select count(*)::text as total from suite_probe`,
      );
      expect(result.rows[0]?.total).toBe('1');
    } finally {
      await other.close();
    }
  });
});

describe('createTestDatabase', () => {
  it('creates independent databases in parallel, each with its own data', async () => {
    const databases = await Promise.all(Array.from({ length: 8 }, () => createTestDatabase()));
    try {
      await Promise.all(
        databases.map(async (database, index) => {
          await database.database.orm.execute(sql`create table owner_probe (owner integer)`);
          await database.database.orm.execute(sql`insert into owner_probe values (${index})`);
        }),
      );

      const owners = await Promise.all(
        databases.map(async (database) => {
          const result = await database.database.orm.execute<{ owner: number }>(
            sql`select owner from owner_probe`,
          );
          return result.rows.map((row) => row.owner);
        }),
      );

      expect(owners).toEqual(databases.map((_database, index) => [index]));
      expect(new Set(databases.map((database) => database.name)).size).toBe(8);
    } finally {
      await Promise.all(databases.map((database) => database.drop()));
    }
  });

  it('copies PostGIS from the template, so every database has it', async () => {
    const database = await createTestDatabase();
    try {
      const result = await database.database.orm.execute<{ extname: string }>(
        sql`select extname from pg_extension where extname = 'postgis'`,
      );

      expect(result.rows).toEqual([{ extname: 'postgis' }]);
    } finally {
      await database.drop();
    }
  });

  it('drops the database, and dropping twice is harmless', async () => {
    const { postgres } = inject('infrastructure');
    const database = await createTestDatabase();
    const exists = async (): Promise<boolean> => {
      const admin = new pg.Client({
        connectionString: buildConnectionUrl(postgres, postgres.adminDatabase),
      });
      await admin.connect();
      try {
        const result = await admin.query('select 1 from pg_database where datname = $1', [
          database.name,
        ]);
        return result.rowCount === 1;
      } finally {
        await admin.end();
      }
    };
    expect(await exists()).toBe(true);

    await database.drop();
    await database.drop();

    expect(await exists()).toBe(false);
  });

  it('drops a database even if a test left a connection open', async () => {
    const { postgres } = inject('infrastructure');
    const database = await createTestDatabase();
    const leaked = new pg.Client({ connectionString: database.url });
    leaked.on('error', () => undefined);
    await leaked.connect();

    await expect(database.drop()).resolves.toBeUndefined();
    await leaked.end().catch(() => undefined);

    const admin = new pg.Client({
      connectionString: buildConnectionUrl(postgres, postgres.adminDatabase),
    });
    await admin.connect();
    try {
      const result = await admin.query('select 1 from pg_database where datname = $1', [
        database.name,
      ]);
      expect(result.rowCount).toBe(0);
    } finally {
      await admin.end();
    }
  });
});

describe('template database', () => {
  it('is sealed: it is marked as template and refuses connections, so it stays pristine', async () => {
    const { postgres } = inject('infrastructure');
    const admin = new pg.Client({
      connectionString: buildConnectionUrl(postgres, postgres.adminDatabase),
    });
    await admin.connect();
    try {
      const result = await admin.query<{ datistemplate: boolean; datallowconn: boolean }>(
        'select datistemplate, datallowconn from pg_database where datname = $1',
        [postgres.templateDatabase],
      );
      expect(result.rows).toEqual([{ datistemplate: true, datallowconn: false }]);
    } finally {
      await admin.end();
    }

    const direct = new pg.Client({
      connectionString: buildConnectionUrl(postgres, postgres.templateDatabase),
    });
    direct.on('error', () => undefined);
    await expect(direct.connect()).rejects.toThrow(/not currently accepting connections/);
    await direct.end().catch(() => undefined);
  });
});
