import { afterAll, afterEach, beforeAll, beforeEach, inject } from 'vitest';
import pg from 'pg';
import { createDatabase, type Database } from '../../src/db';
import { buildConnectionUrl, quoteIdentifier, uniqueDatabaseName } from '../setup/connection';
import type { PostgresInfo } from '../setup/context';

/** Base de dados de teste: uma cópia própria do modelo, descartada no fim. */
export interface TestDatabase {
  /** Nome da base de dados (único). */
  readonly name: string;
  /** URL de ligação, por exemplo para `buildApp({ config: createTestConfig({ databaseUrl }) })`. */
  readonly url: string;
  /** Ligação da API (`createDatabase`) a esta base de dados; `orm.execute(sql\`...\`)` para SQL direto. */
  readonly database: Database;
  /** Apaga a base de dados (termina as ligações abertas). Seguro de chamar mais de uma vez. */
  drop(): Promise<void>;
}

async function withAdminClient<T>(
  postgres: PostgresInfo,
  action: (client: pg.Client) => Promise<T>,
): Promise<T> {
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

/**
 * Cria uma base de dados nova, copiada do modelo migrado (`CREATE DATABASE ... TEMPLATE`).
 *
 * Porquê um modelo e não uma transação com `ROLLBACK`: a aplicação (`buildApp`) abre o seu próprio
 * pool de ligações, por isso uma transação do teste não envolveria as consultas da aplicação; e há
 * comportamento que só existe fora de uma transação (DDL, `statement_timeout`, várias ligações,
 * `/health`). Copiar o modelo é rápido (a cópia é de ficheiros, sem repetir as migrações), dá
 * isolamento total e permite correr os ficheiros de teste em paralelo.
 *
 * @param infrastructure Serviços arrancados pelo `globalSetup` (por omissão, `inject('infrastructure')`).
 */
export async function createTestDatabase(
  infrastructure = inject('infrastructure'),
): Promise<TestDatabase> {
  const { postgres } = infrastructure;
  const name = uniqueDatabaseName();
  await withAdminClient(postgres, (admin) =>
    admin.query(
      `CREATE DATABASE ${quoteIdentifier(name)} TEMPLATE ${quoteIdentifier(postgres.templateDatabase)}`,
    ),
  );

  const url = buildConnectionUrl(postgres, name);
  const database = createDatabase({ connectionString: url, onError: () => undefined });
  let dropped = false;
  return {
    name,
    url,
    database,
    async drop() {
      if (dropped) return;
      dropped = true;
      await database.close();
      await withAdminClient(postgres, (admin) =>
        // `FORCE` termina ligações que o teste tenha deixado abertas (por exemplo, de uma aplicação).
        admin.query(`DROP DATABASE IF EXISTS ${quoteIdentifier(name)} WITH (FORCE)`),
      );
    },
  };
}

/** Âmbito do isolamento: uma base de dados por ficheiro de teste (`suite`) ou por teste (`test`). */
export type DatabaseScope = 'suite' | 'test';

/**
 * Regista os *hooks* que dão a cada suite (por omissão) ou a cada teste uma base de dados própria.
 *
 * @returns Função que devolve a base de dados atual (só pode ser chamada dentro dos testes).
 */
export function useTestDatabase(options: { scope?: DatabaseScope } = {}): () => TestDatabase {
  let current: TestDatabase | undefined;
  const create = async (): Promise<void> => {
    current = await createTestDatabase();
  };
  const drop = async (): Promise<void> => {
    const database = current;
    current = undefined;
    await database?.drop();
  };

  if (options.scope === 'test') {
    beforeEach(create);
    afterEach(drop);
  } else {
    beforeAll(create);
    afterAll(drop);
  }

  return () => {
    if (current === undefined) {
      throw new Error('The test database is only available inside tests and hooks.');
    }
    return current;
  };
}
