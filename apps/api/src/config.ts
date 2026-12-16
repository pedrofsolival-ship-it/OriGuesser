import { z } from 'zod';

/** Níveis de registo aceites (os do pino, mais `silent`). */
export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

/** Ambientes de execução reconhecidos. */
export const NODE_ENVS = ['development', 'test', 'production'] as const;

/** Configuração validada da API. Construída por {@link loadConfig}; não se lê `process.env` fora dela. */
export interface AppConfig {
  /** Ambiente de execução. Sem `NODE_ENV`, assume-se `production` (o `/docs` fica desligado). */
  readonly nodeEnv: (typeof NODE_ENVS)[number];
  /** Endereço de escuta. Por omissão `127.0.0.1`; num contentor tem de ser `0.0.0.0`. */
  readonly host: string;
  /** Porta de escuta (1 a 65535). */
  readonly port: number;
  /** Nível mínimo de registo (pino). */
  readonly logLevel: (typeof LOG_LEVELS)[number];
  /** URL de ligação ao PostgreSQL; contém credenciais e nunca deve ser registada nem devolvida. */
  readonly databaseUrl: string;
  /** Prazo máximo do encerramento ordenado, em milissegundos; depois disso o processo termina à força. */
  readonly shutdownTimeoutMs: number;
  /** Prazo máximo para receber um pedido completo, em milissegundos; `0` desativa o prazo. */
  readonly requestTimeoutMs: number;
  /** Prazo máximo de cada instrução SQL (`statement_timeout`), em milissegundos; `0` desativa o prazo. */
  readonly databaseStatementTimeoutMs: number;
}

/** Um problema de configuração: nome da variável e motivo (nunca o valor, que pode ser um segredo). */
export interface ConfigIssue {
  readonly variable: string;
  readonly message: string;
}

/** Erro de configuração inválida; a mensagem lista todas as variáveis com problemas, sem os valores. */
export class ConfigError extends Error {
  readonly issues: readonly ConfigIssue[];

  constructor(issues: readonly ConfigIssue[]) {
    super(
      [
        'Invalid configuration. Fix the following environment variables and start again:',
        ...issues.map((issue) => `  - ${issue.variable}: ${issue.message}`),
      ].join('\n'),
    );
    this.name = 'ConfigError';
    this.issues = issues;
  }
}

function isPostgresUrl(value: string): boolean {
  try {
    const { protocol, hostname } = new URL(value);
    return (protocol === 'postgres:' || protocol === 'postgresql:') && hostname !== '';
  } catch {
    return false;
  }
}

/** Inteiro não negativo (milissegundos) lido de texto, com um valor por omissão. */
function milliseconds(defaultValue: number, min = 0) {
  const message =
    min === 0
      ? 'must be an integer number of milliseconds (0 or more)'
      : 'must be an integer number of milliseconds (1 or more)';
  return z
    .string()
    .regex(/^\d{1,9}$/, message)
    .transform(Number)
    .pipe(z.number().int().min(min, message))
    .default(defaultValue);
}

const EnvSchema = z.object({
  NODE_ENV: z
    .enum(NODE_ENVS, { error: `must be one of: ${NODE_ENVS.join(', ')}` })
    .default('production'),
  HOST: z.string().min(1, 'must not be empty').default('127.0.0.1'),
  PORT: z
    .string()
    .regex(/^\d{1,5}$/, 'must be an integer between 1 and 65535')
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(1, 'must be between 1 and 65535')
        .max(65535, 'must be between 1 and 65535'),
    )
    .default(3000),
  LOG_LEVEL: z
    .enum(LOG_LEVELS, { error: `must be one of: ${LOG_LEVELS.join(', ')}` })
    .default('info'),
  SHUTDOWN_TIMEOUT_MS: milliseconds(8_000, 1),
  REQUEST_TIMEOUT_MS: milliseconds(60_000),
  DATABASE_STATEMENT_TIMEOUT_MS: milliseconds(15_000),
  DATABASE_URL: z.string({ error: 'is required' }).refine(isPostgresUrl, {
    error: 'must be a PostgreSQL URL (postgres://user:password@host:port/database)',
  }),
});

/**
 * Valida as variáveis de ambiente e devolve a configuração da API.
 *
 * Variáveis definidas como texto vazio contam como não definidas (usa-se o valor por omissão).
 * É uma função pura: recebe o ambiente como argumento, para ser testável sem alterar `process.env`.
 * Em caso de erro lança {@link ConfigError} com todos os problemas encontrados; os valores
 * (por exemplo a palavra-passe em `DATABASE_URL`) nunca entram na mensagem.
 *
 * @param env Ambiente a validar; por omissão `process.env`.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const defined = Object.fromEntries(
    Object.entries(env).filter(([, value]) => value !== undefined && value !== ''),
  );
  const result = EnvSchema.safeParse(defined);
  if (!result.success) {
    throw new ConfigError(
      result.error.issues.map((issue) => ({
        variable: String(issue.path[0] ?? 'environment'),
        message: issue.message,
      })),
    );
  }
  const data = result.data;
  return {
    nodeEnv: data.NODE_ENV,
    host: data.HOST,
    port: data.PORT,
    logLevel: data.LOG_LEVEL,
    databaseUrl: data.DATABASE_URL,
    shutdownTimeoutMs: data.SHUTDOWN_TIMEOUT_MS,
    requestTimeoutMs: data.REQUEST_TIMEOUT_MS,
    databaseStatementTimeoutMs: data.DATABASE_STATEMENT_TIMEOUT_MS,
  };
}
