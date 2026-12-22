import { vi, type Mock } from 'vitest';
import type { AppConfig } from './config';
import type { Database } from './db';
import { renderMail, type Mailer, type MailTemplate } from './infra/mail';

/** Configuração de teste: `test`, sem registos, base de dados fictícia (nunca é usada de verdade). */
export function createTestConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    nodeEnv: 'test',
    host: '127.0.0.1',
    port: 3000,
    logLevel: 'silent',
    shutdownTimeoutMs: 8_000,
    requestTimeoutMs: 60_000,
    databaseStatementTimeoutMs: 15_000,
    appOrigin: 'https://origuesser.test',
    trustedProxies: [],
    smtpUrl: 'smtp://127.0.0.1:1',
    mailFrom: 'OriGuesser <nao-responder@origuesser.test>',
    databaseUrl: 'postgres://user:secret-password@127.0.0.1:5432/origuesser',
    accountsEnabled: true,
    storage: {
      type: 's3',
      endpoint: 'http://127.0.0.1:1',
      region: 'us-east-1',
      bucket: 'test',
      accessKeyId: 'test',
      secretAccessKey: 'test',
    },
    guestSessionTtlSeconds: 86_400,
    guessToleranceMs: 2_000,
    ...overrides,
  };
}

/** Base de dados simulada, com `ping` e `close` observáveis. */
export interface StubDatabase extends Database {
  readonly ping: Mock<Database['ping']>;
  readonly close: Mock<Database['close']>;
}

/** Base de dados simulada: responde bem ao `ping` e não tem cliente Drizzle real. */
export function createStubDatabase(
  overrides: { ping?: Mock<Database['ping']> } = {},
): StubDatabase {
  return {
    orm: null as never,
    ping: overrides.ping ?? vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
  };
}

/** Recolhe as linhas de registo (JSON do pino) escritas por uma aplicação. */
export function createLogCapture(): {
  readonly stream: { write(message: string): void };
  readonly lines: () => Record<string, unknown>[];
  readonly text: () => string;
} {
  const chunks: string[] = [];
  return {
    stream: {
      write(message) {
        chunks.push(message);
      },
    },
    lines: () =>
      chunks
        .join('')
        .split('\n')
        .filter((line) => line.length > 0)
        .map((line) => JSON.parse(line) as Record<string, unknown>),
    text: () => chunks.join(''),
  };
}

/** Como se comportam os testes de integração com PostgreSQL: correm, saltam (com aviso) ou falham. */
export type IntegrationMode = 'run' | 'skip' | 'fail';

/**
 * Decide o modo dos testes de integração. Com a base de dados disponível (`skipReason`
 * indefinido) correm. Sem ela, saltam, a não ser que `REQUIRE_DATABASE=1` (por exemplo, na CI
 * com um serviço PostgreSQL): nesse caso falham, para nunca ficarem silenciosamente por correr.
 *
 * @param skipReason Motivo pelo qual a base de dados não está disponível, ou `undefined`.
 * @param env Ambiente onde se lê `REQUIRE_DATABASE`.
 */
export function integrationMode(
  skipReason: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
): IntegrationMode {
  if (skipReason === undefined) return 'run';
  return env['REQUIRE_DATABASE'] === '1' ? 'fail' : 'skip';
}

/** Mensagem recebida por um {@link RecordingMailer}. */
export interface RecordedMail {
  readonly template: MailTemplate;
  readonly to: string;
  readonly text: string;
}

/** Correio simulado: guarda as mensagens em vez de as enviar. */
export interface RecordingMailer extends Mailer {
  readonly sent: readonly RecordedMail[];
  /** Espera pela mensagem `count` (a contar de 1) com este modelo e destinatário e devolve-a. */
  waitFor(template: MailTemplate, to: string, count?: number): Promise<RecordedMail>;
}

/** Cria um correio simulado. */
export function createRecordingMailer(): RecordingMailer {
  const sent: RecordedMail[] = [];
  return {
    sent,
    send(template, to, data) {
      sent.push({ template, to, text: renderMail(template, data).text });
      return Promise.resolve();
    },
    close: () => undefined,
    waitFor: (template, to, count = 1) =>
      vi.waitFor(() => {
        const mail = sent.filter((item) => item.template === template && item.to === to)[count - 1];
        if (mail === undefined) throw new Error(`no ${template} mail (${String(count)}) was sent`);
        return mail;
      }),
  };
}
