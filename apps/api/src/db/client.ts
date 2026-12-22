import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool, type QueryConfig } from 'pg';
import * as schema from './schema';

/** Cliente Drizzle da aplicação, tipado com o esquema. */
export type OrmClient = NodePgDatabase<typeof schema>;

/** Cliente Drizzle dentro de uma transação. */
export type OrmTransaction = Parameters<Parameters<OrmClient['transaction']>[0]>[0];

/**
 * Ligação à base de dados que a aplicação usa. É uma interface pequena para poder ser
 * substituída por um *stub* nos testes (sem rede nem PostgreSQL).
 */
export interface Database {
  /** Cliente Drizzle para as consultas dos módulos. */
  readonly orm: OrmClient;
  /**
   * Verifica se a base de dados responde. Resolve se responder dentro do prazo; rejeita
   * se não for possível ligar (prazo de ligação do pool), se a consulta falhar ou se o prazo
   * da consulta (`query_timeout`) terminar.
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
  /** Prazo de cada instrução SQL no servidor (`statement_timeout`), em milissegundos; `0` desativa. Por omissão 15 000. */
  readonly statementTimeoutMs?: number;
  /** Tempo máximo de espera por uma ligação do pool, em milissegundos. Por omissão 3 000. */
  readonly connectionTimeoutMs?: number;
}

/** Valor por omissão de {@link CreateDatabaseOptions.connectionTimeoutMs}. */
const DEFAULT_CONNECTION_TIMEOUT_MS = 3_000;
/** Valor por omissão de {@link CreateDatabaseOptions.statementTimeoutMs}. */
const DEFAULT_STATEMENT_TIMEOUT_MS = 15_000;
/** Número máximo de ligações do pool. */
const POOL_MAX_CONNECTIONS = 10;

/**
 * Cria a ligação à base de dados com node-postgres (`pg`) e Drizzle. O pool liga-se de forma
 * preguiçosa: a API arranca mesmo com a base de dados em baixo e o `/health` reporta o estado.
 *
 * Prazos: `connectionTimeoutMs` limita a espera por uma ligação (base de dados inacessível),
 * `statement_timeout` limita cada instrução no servidor e o `ping` leva ainda um `query_timeout`
 * do lado do cliente.
 */
export function createDatabase(options: CreateDatabaseOptions): Database {
  const pool = new Pool({
    connectionString: options.connectionString,
    max: POOL_MAX_CONNECTIONS,
    connectionTimeoutMillis: options.connectionTimeoutMs ?? DEFAULT_CONNECTION_TIMEOUT_MS,
    statement_timeout: options.statementTimeoutMs ?? DEFAULT_STATEMENT_TIMEOUT_MS,
    keepAlive: true,
    application_name: 'origuesser-api',
  });
  pool.on('error', options.onError);
  // `logger: false` é deliberado: o logger do Drizzle escreve os parâmetros de cada consulta
  // (dados pessoais). Nunca o ativar em produção.
  // Convenção do projeto: tabelas e colunas em snake_case no SQL, camelCase no TypeScript.
  const orm = drizzle({ client: pool, schema, casing: 'snake_case', logger: false });

  return {
    orm,
    async ping(timeoutMs) {
      // `query_timeout` é lido pelo pg por consulta, mas falta nos tipos de `QueryConfig`.
      const query: QueryConfig & { query_timeout: number } = {
        text: 'select 1',
        query_timeout: timeoutMs,
      };
      await pool.query(query);
    },
    async close() {
      await pool.end();
    },
  };
}
