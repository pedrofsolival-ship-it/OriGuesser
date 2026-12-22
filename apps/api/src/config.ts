import { isIP } from 'node:net';
import { isAbsolute } from 'node:path';
import { z } from 'zod';

/** Níveis de registo aceites (os do pino, mais `silent`). */
export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

/** Ambientes de execução reconhecidos. */
export const NODE_ENVS = ['development', 'test', 'production'] as const;

/** Armazenamento das imagens: uma pasta deste servidor, ou um serviço compatível com S3 (contém credenciais). */
export type StorageConfig =
  | { readonly type: 'folder'; readonly path: string }
  | {
      readonly type: 's3';
      readonly endpoint: string;
      readonly region: string;
      readonly bucket: string;
      readonly accessKeyId: string;
      readonly secretAccessKey: string;
    };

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
  /**
   * Origem pública da aplicação web (por exemplo `https://exemplo.pt`), sem caminho. É a única
   * aceite nos pedidos que alteram estado (CSRF). Em produção tem de ser HTTPS.
   */
  readonly appOrigin: string;
  /**
   * Endereços ou redes (CIDR) dos proxies inversos de confiança. Sem isto, atrás de um proxy todos os
   * clientes partilham o endereço do proxy e, portanto, os limites de pedidos.
   */
  readonly trustedProxies: readonly string[];
  /** Se há registo e login. Sem contas só se joga como convidado, e o servidor de e-mail é opcional. */
  readonly accountsEnabled: boolean;
  /** Servidor de e-mail (`smtp://` ou `smtps://`); contém credenciais e nunca deve ser registado. */
  readonly smtpUrl: string | undefined;
  /** Remetente dos e-mails: um endereço, ou `Nome <endereço>`. */
  readonly mailFrom: string | undefined;
  /** URL de ligação ao PostgreSQL; contém credenciais e nunca deve ser registada nem devolvida. */
  readonly databaseUrl: string;
  /** Onde estão as imagens. */
  readonly storage: StorageConfig;
  /** Duração de uma sessão de convidado, em segundos (P16: 24 horas). */
  readonly guestSessionTtlSeconds: number;
  /** Atraso de rede tolerado num palpite enviado no fim do tempo da ronda, em milissegundos. */
  readonly guessToleranceMs: number;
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

function isSmtpUrl(value: string): boolean {
  try {
    const { protocol, hostname, username, password } = new URL(value);
    // Lança se as credenciais estiverem mal codificadas.
    decodeURIComponent(username);
    decodeURIComponent(password);
    return (protocol === 'smtp:' || protocol === 'smtps:') && hostname !== '';
  } catch {
    return false;
  }
}

function isHttpUrl(value: string): boolean {
  try {
    const { protocol, username, password } = new URL(value);
    return (protocol === 'http:' || protocol === 'https:') && username === '' && password === '';
  } catch {
    return false;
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

/** Devolve a origem normalizada de um URL HTTP(S) sem caminho, ou `undefined` se não o for. */
function parseOrigin(value: string): string | undefined {
  try {
    const url = new URL(value);
    const isBare = url.href === `${url.origin}/`;
    return isBare && (url.protocol === 'https:' || url.protocol === 'http:')
      ? url.origin
      : undefined;
  } catch {
    return undefined;
  }
}

/** Endereço IP ou rede CIDR. Recusa `/0`, que confiaria em qualquer cliente. */
function isAddressOrNetwork(value: string): boolean {
  const [address = '', prefix, ...rest] = value.split('/');
  const version = isIP(address);
  if (version === 0 || rest.length > 0) return false;
  if (prefix === undefined) return true;
  const bits = Number(prefix);
  return /^\d{1,3}$/.test(prefix) && bits >= 1 && bits <= (version === 4 ? 32 : 128);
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

/** Variáveis obrigatórias só em algumas instalações. */
interface Needs {
  readonly mail: boolean;
  readonly s3: boolean;
}

const createEnvSchema = (needs: Needs) => {
  const forMail = <T extends z.ZodType>(schema: T) => (needs.mail ? schema : schema.optional());
  const forS3 = <T extends z.ZodType>(schema: T) => (needs.s3 ? schema : schema.optional());
  return z
    .object({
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
      APP_ORIGIN: z.string({ error: 'is required' }).transform((value, context) => {
        const origin = parseOrigin(value);
        if (origin !== undefined) return origin;
        context.addIssue({
          code: 'custom',
          message: 'must be an http(s) origin without a path (https://example.com)',
        });
        return z.NEVER;
      }),
      ACCOUNTS_ENABLED: z
        .enum(['true', 'false'], { error: 'must be true or false' })
        .default('true')
        .transform((value) => value === 'true'),
      SMTP_URL: forMail(
        z.string({ error: 'is required' }).refine(isSmtpUrl, {
          error: 'must be an SMTP URL (smtps://user:password@host:port)',
        }),
      ),
      MAIL_FROM: forMail(
        z
          .string({ error: 'is required' })
          .regex(/^(?:[^<>@"\r\n]+ <[^\s<>@,]+@[^\s<>@,]+>|[^\s<>@,]+@[^\s<>@,]+)$/, {
            error: 'must be an address or "Name <address>"',
          }),
      ),
      TRUSTED_PROXIES: z
        .string()
        .transform((value) => value.split(',').map((item) => item.trim()))
        .refine((items) => items.every(isAddressOrNetwork), {
          error: 'must be a comma-separated list of IP addresses or CIDR networks',
        })
        .default([]),
      STORAGE_DIR: z.string().refine(isAbsolute, { error: 'must be an absolute path' }).optional(),
      S3_ENDPOINT: forS3(
        z.string({ error: 'is required' }).refine(isHttpUrl, {
          error: 'must be an http(s) URL without credentials (https://storage.example.com)',
        }),
      ),
      S3_REGION: z.string().default('us-east-1'),
      S3_BUCKET: forS3(
        z.string({ error: 'is required' }).regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/, {
          error: 'must be a valid bucket name',
        }),
      ),
      S3_ACCESS_KEY_ID: forS3(z.string({ error: 'is required' })),
      S3_SECRET_ACCESS_KEY: forS3(z.string({ error: 'is required' })),
      GUEST_SESSION_TTL_HOURS: z
        .string()
        .regex(/^\d{1,3}$/, 'must be an integer number of hours (1 to 720)')
        .transform(Number)
        .pipe(
          z
            .number()
            .min(1, 'must be an integer number of hours (1 to 720)')
            .max(720, 'must be an integer number of hours (1 to 720)'),
        )
        .default(24),
      GUESS_TOLERANCE_MS: milliseconds(2_000),
      DATABASE_URL: z.string({ error: 'is required' }).refine(isPostgresUrl, {
        error: 'must be a PostgreSQL URL (postgres://user:password@host:port/database)',
      }),
    })
    .refine((env) => env.NODE_ENV !== 'production' || env.APP_ORIGIN.startsWith('https:'), {
      path: ['APP_ORIGIN'],
      error: 'must use https in production',
    });
};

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
  const result = createEnvSchema({
    mail: defined['ACCOUNTS_ENABLED'] !== 'false',
    s3: defined['STORAGE_DIR'] === undefined,
  }).safeParse(defined);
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
    appOrigin: data.APP_ORIGIN,
    trustedProxies: data.TRUSTED_PROXIES,
    accountsEnabled: data.ACCOUNTS_ENABLED,
    smtpUrl: data.SMTP_URL,
    mailFrom: data.MAIL_FROM,
    databaseUrl: data.DATABASE_URL,
    storage:
      data.STORAGE_DIR === undefined
        ? {
            type: 's3',
            // Obrigatórias neste caso: já verificadas acima.
            endpoint: data.S3_ENDPOINT ?? '',
            region: data.S3_REGION,
            bucket: data.S3_BUCKET ?? '',
            accessKeyId: data.S3_ACCESS_KEY_ID ?? '',
            secretAccessKey: data.S3_SECRET_ACCESS_KEY ?? '',
          }
        : { type: 'folder', path: data.STORAGE_DIR },
    guestSessionTtlSeconds: data.GUEST_SESSION_TTL_HOURS * 3_600,
    guessToleranceMs: data.GUESS_TOLERANCE_MS,
    shutdownTimeoutMs: data.SHUTDOWN_TIMEOUT_MS,
    requestTimeoutMs: data.REQUEST_TIMEOUT_MS,
    databaseStatementTimeoutMs: data.DATABASE_STATEMENT_TIMEOUT_MS,
  };
}
