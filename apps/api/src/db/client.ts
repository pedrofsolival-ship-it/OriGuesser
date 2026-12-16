import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import { Pool } from 'pg';
import * as schema from './schema';

/** Cliente Drizzle da aplicação, tipado com o esquema (vazio até à BD-01). */
export type OrmClient = NodePgDatabase<typeof schema>;

/**
 * Ligação à base de dados que a aplicação usa. É uma interface pequena para poder ser
 * substituída por um *stub* nos testes (sem rede nem PostgreSQL).
 */
export interface Database {
  /** Cliente Drizzle para as consultas dos módulos. */
  readonly orm: OrmClient;
  /**
   * Verifica se a base de dados responde. Resolve se responder dentro do prazo; rejeita
   * se não for possível ligar, se a consulta falhar ou se o prazo terminar.
   *
   * @param timeoutMs Prazo máximo, em milissegundos.
   */
  ping(timeoutMs: number): Promise<void>;
  /** Fecha a ligação (pool). Chamado pela aplicação ao terminar. */
  close(): Promise<void>;
}

/** Opções de {@link createDatabase}. */
export interface CreateDatabaseOptions {
  /** URL de ligação ao PostgreSQL (`postgres://...`). */
  readonly connectionString: string;
  /** Chamado quando uma ligação inativa do pool falha (sem isto o evento `error` derrubaria o processo). */
  readonly onError: (error: Error) => void;
}

/** Tempo máximo de espera por uma ligação do pool, em milissegundos. */
const CONNECTION_TIMEOUT_MS = 5_000;
/** Número máximo de ligações do pool. */
const POOL_MAX_CONNECTIONS = 10;

/**
 * Cria a ligação à base de dados com node-postgres (`pg`) e Drizzle. O pool liga-se de forma
 * preguiçosa: a API arranca mesmo com a base de dados em baixo e o `/health` reporta o estado.
 */
export function createDatabase(options: CreateDatabaseOptions): Database {
  const pool = new Pool({
    connectionString: options.connectionString,
    max: POOL_MAX_CONNECTIONS,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    application_name: 'origuesser-api',
  });
  pool.on('error', options.onError);
  // Convenção do projeto: tabelas e colunas em snake_case no SQL, camelCase no TypeScript.
  const orm = drizzle({ client: pool, schema, casing: 'snake_case' });

  return {
    orm,
    async ping(timeoutMs) {
      let timer: NodeJS.Timeout | undefined;
      const timeout = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Database did not respond within ${String(timeoutMs)} ms.`));
        }, timeoutMs);
      });
      const query = orm.execute(sql`select 1`);
      // Se o prazo vencer, a consulta pode falhar mais tarde; evita uma rejeição não tratada.
      query.catch(() => undefined);
      try {
        await Promise.race([query, timeout]);
      } finally {
        clearTimeout(timer);
      }
    },
    async close() {
      await pool.end();
    },
  };
}
