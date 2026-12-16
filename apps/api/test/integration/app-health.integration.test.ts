import { describe, expect, it } from 'vitest';
import { ApiErrorBodySchema } from '@origuesser/shared';
import { createTestApp, useTestApp, useTestDatabase } from '../support';

describe('GET /health against a real database', () => {
  const getDatabase = useTestDatabase();
  const getApp = useTestApp(getDatabase);

  it('reports the database as up', async () => {
    const response = await getApp().inject('/health');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok', database: 'up' });
  });
});

describe('GET /health when the database disappears', () => {
  const getDatabase = useTestDatabase({ scope: 'test' });

  it('answers 503 in the API error format once the database is dropped', async () => {
    const database = getDatabase();
    const app = await createTestApp(database);
    try {
      expect((await app.inject('/health')).statusCode).toBe(200);

      await database.drop();
      const response = await app.inject('/health');

      expect(response.statusCode).toBe(503);
      expect(ApiErrorBodySchema.parse(response.json()).error.code).toBe('service_unavailable');
    } finally {
      await app.close();
    }
  });
});
