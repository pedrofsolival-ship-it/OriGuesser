import { afterEach, beforeEach } from 'vitest';
import { buildApp, type App } from '../../src/app';
import type { AppConfig } from '../../src/config';
import type { Mailer } from '../../src/infra/mail';
import { createRecordingMailer, createTestConfig } from '../../src/testing';
import type { TestDatabase } from './database';

/**
 * Constrói a aplicação ligada a uma base de dados de teste real. A aplicação abre o seu próprio
 * pool e fecha-o em `app.close()`.
 *
 * @param database Base de dados de teste (ver {@link createTestDatabase}).
 * @param overrides Alterações à configuração de teste.
 * @param mailer Envio de e-mails; por omissão, simulado.
 */
export async function createTestApp(
  database: Pick<TestDatabase, 'url'>,
  overrides: Partial<AppConfig> = {},
  mailer: Mailer = createRecordingMailer(),
): Promise<App> {
  return buildApp({
    config: createTestConfig({ databaseUrl: database.url, ...overrides }),
    mailer,
  });
}

/**
 * Regista os *hooks* que dão a cada teste uma aplicação nova (e a fecham no fim).
 *
 * @param getDatabase Base de dados a usar (por exemplo, a devolvida por `useTestDatabase`).
 * @param getMailer Envio de e-mails a usar; por omissão, simulado.
 * @returns Função que devolve a aplicação do teste atual.
 */
export function useTestApp(
  getDatabase: () => Pick<TestDatabase, 'url'>,
  getMailer?: () => Mailer,
): () => App {
  let current: App | undefined;
  beforeEach(async () => {
    current = await createTestApp(getDatabase(), {}, getMailer?.());
  });
  afterEach(async () => {
    const app = current;
    current = undefined;
    await app?.close();
  });
  return () => {
    if (current === undefined) {
      throw new Error('The test app is only available inside tests.');
    }
    return current;
  };
}
