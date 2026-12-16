import { randomBytes } from 'node:crypto';
import type { PostgresInfo } from './context';

/**
 * URL de ligação ao PostgreSQL de testes para uma base de dados.
 *
 * @param postgres Dados da ligação.
 * @param database Nome da base de dados.
 */
export function buildConnectionUrl(
  postgres: Pick<PostgresInfo, 'host' | 'port' | 'user' | 'password'>,
  database: string,
): string {
  const user = encodeURIComponent(postgres.user);
  const password = encodeURIComponent(postgres.password);
  return `postgres://${user}:${password}@${postgres.host}:${String(postgres.port)}/${encodeURIComponent(database)}`;
}

/** Escapa um identificador SQL (nome de base de dados, tabela, ...) com aspas duplas. */
export function quoteIdentifier(identifier: string): string {
  if (identifier === '' || identifier.includes('\0')) {
    throw new Error('Invalid SQL identifier.');
  }
  return `"${identifier.replaceAll('"', '""')}"`;
}

/** Limite do PostgreSQL para o comprimento de um identificador (`NAMEDATALEN` - 1). */
const MAX_IDENTIFIER_LENGTH = 63;

/**
 * Nome único para uma base de dados de teste: `<prefixo>_<12 hexadecimais aleatórios>`.
 * O prefixo só pode ter letras minúsculas, algarismos e `_`, para dispensar aspas nos nomes.
 */
export function uniqueDatabaseName(prefix = 'og_test'): string {
  if (!/^[a-z][a-z0-9_]*$/.test(prefix)) {
    throw new Error(`Invalid database name prefix: ${prefix}`);
  }
  const name = `${prefix}_${randomBytes(6).toString('hex')}`;
  if (name.length > MAX_IDENTIFIER_LENGTH) {
    throw new Error(
      `Database name too long (${String(name.length)} > ${String(MAX_IDENTIFIER_LENGTH)}).`,
    );
  }
  return name;
}
