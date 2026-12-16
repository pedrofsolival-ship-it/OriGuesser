import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorBodySchema } from '@origuesser/shared';
import { buildApp, type App } from '../app';
import type { Database } from '../db';
import { createLogCapture, createStubDatabase, createTestConfig } from '../testing';
import { HEALTH_DATABASE_TIMEOUT_MS, HealthResponseSchema } from './health';

let app: App | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('GET /health', () => {
  it('reports the database as up', async () => {
    const db = createStubDatabase();
    app = await buildApp({ config: createTestConfig(), db });

    const response = await app.inject('/health');

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toMatch(/^application\/json/);
    expect(HealthResponseSchema.parse(response.json())).toEqual({ status: 'ok', database: 'up' });
    expect(db.ping).toHaveBeenCalledExactlyOnceWith(HEALTH_DATABASE_TIMEOUT_MS);
  });

  it('answers 503 service_unavailable when the database does not respond', async () => {
    const db = createStubDatabase({
      ping: vi.fn<Database['ping']>(() =>
        Promise.reject(new Error('password authentication failed for user "origuesser"')),
      ),
    });
    const logs = createLogCapture();
    app = await buildApp({
      config: createTestConfig({ logLevel: 'warn' }),
      db,
      logStream: logs.stream,
    });

    const response = await app.inject('/health');

    expect(response.statusCode).toBe(503);
    const body = ApiErrorBodySchema.parse(response.json());
    expect(body.error.code).toBe('service_unavailable');
    // O motivo da falha fica nos registos, nunca na resposta.
    expect(response.body).not.toContain('password authentication');
    expect(logs.text()).toContain('password authentication failed');
  });

  it('is served at the root, outside the /api prefix', async () => {
    app = await buildApp({ config: createTestConfig(), db: createStubDatabase() });

    expect((await app.inject('/api/health')).statusCode).toBe(404);
  });
});
