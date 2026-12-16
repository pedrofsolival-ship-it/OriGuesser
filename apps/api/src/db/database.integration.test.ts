import { afterEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { ApiErrorBodySchema } from '@origuesser/shared';
import { buildApp, type App } from '../app';
import { createLogCapture, createTestConfig } from '../testing';
import { createDatabase, type Database } from './client';

/**
 * Teste de integração com PostgreSQL real. Corre só se `DATABASE_URL` estiver definido e o
 * serviço responder (por exemplo, com `docker compose -f infra/docker/docker-compose.dev.yml up -d db`).
 * Caso contrário fica explicitamente saltado, com o motivo no título: nunca passa em falso.
 */
async function probeDatabase(url: string | undefined): Promise<string | undefined> {
  if (url === undefined || url === '') return 'DATABASE_URL is not set';
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 2_000 });
  client.on('error', () => undefined);
  try {
    await client.connect();
    await client.query('select 1');
    return undefined;
  } catch (error) {
    return `PostgreSQL did not respond (${error instanceof Error ? error.message : 'unknown error'})`;
  } finally {
    await client.end().catch(() => undefined);
  }
}

const databaseUrl = process.env['DATABASE_URL'];
const skipReason = await probeDatabase(databaseUrl);
if (skipReason !== undefined) {
  console.warn(`[integration] PostgreSQL tests SKIPPED: ${skipReason}`);
}

describe.skipIf(skipReason !== undefined)(
  skipReason === undefined
    ? 'PostgreSQL integration'
    : `PostgreSQL integration (SKIPPED: ${skipReason})`,
  () => {
    let db: Database | undefined;
    let app: App | undefined;

    afterEach(async () => {
      await app?.close();
      app = undefined;
      await db?.close();
      db = undefined;
    });

    it('createDatabase().ping succeeds against the real database', async () => {
      db = createDatabase({ connectionString: databaseUrl ?? '', onError: () => undefined });

      await expect(db.ping(2_000)).resolves.toBeUndefined();
    });

    it('GET /health reports the real database as up', async () => {
      app = await buildApp({ config: createTestConfig({ databaseUrl: databaseUrl ?? '' }) });

      const response = await app.inject('/health');

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ status: 'ok', database: 'up' });
    });

    it('GET /health answers 503 without leaking credentials when the database is unreachable', async () => {
      const url = new URL(databaseUrl ?? '');
      url.port = '1';
      url.password = 'integration-secret';
      const logs = createLogCapture();
      app = await buildApp({
        config: createTestConfig({ databaseUrl: url.toString(), logLevel: 'warn' }),
        logStream: logs.stream,
      });

      const response = await app.inject('/health');

      expect(response.statusCode).toBe(503);
      expect(ApiErrorBodySchema.parse(response.json()).error.code).toBe('service_unavailable');
      expect(response.body).not.toContain('integration-secret');
    });
  },
);
