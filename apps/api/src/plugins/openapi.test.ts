import { afterEach, describe, expect, it } from 'vitest';
import { ApiErrorBodySchema, LatLngSchema, UserIdSchema } from '@origuesser/shared';
import { z } from 'zod';
import { buildApp, type App } from '../app';
import type { ApiModule } from '../modules';
import { createStubDatabase, createTestConfig } from '../testing';
import { convertRouteSchema } from './openapi';

let app: App | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

const docsModule: ApiModule = (api) => {
  api.post(
    '/places/:id',
    {
      schema: {
        params: z.strictObject({ id: UserIdSchema }),
        querystring: z.strictObject({ verbose: z.enum(['true', 'false']).optional() }),
        body: LatLngSchema,
        response: { 200: LatLngSchema, 400: ApiErrorBodySchema },
      },
    },
    (request) => request.body,
  );
  return Promise.resolve();
};

interface OpenApiDocument {
  openapi: string;
  info: { title: string };
  paths: Record<string, Record<string, Record<string, unknown>>>;
}

describe('OpenAPI at /docs', () => {
  it('is served in development, generated from the zod schemas of the routes', async () => {
    app = await buildApp({
      config: createTestConfig({ nodeEnv: 'development' }),
      db: createStubDatabase(),
      modules: [docsModule],
    });

    const response = await app.inject('/docs');

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toMatch(/^application\/json/);
    const document = response.json<OpenApiDocument>();
    expect(document.openapi).toBe('3.0.3');
    expect(document.info.title).toBe('OriGuesser API');
    expect(document.paths['/health']?.['get']).toBeDefined();
    expect(document.paths['/docs']).toBeUndefined();

    const operation = document.paths['/api/places/{id}']?.['post'];
    expect(operation).toBeDefined();
    expect(JSON.stringify(operation)).toContain('"lat"');
    expect(operation?.['parameters']).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'id', in: 'path', required: true }),
        expect.objectContaining({ name: 'verbose', in: 'query' }),
      ]),
    );
    expect(Object.keys(operation?.['responses'] as object)).toEqual(['200', '400']);
  });

  it.each(['production', 'test'] as const)(
    'is not served in %s: /docs answers 404 not_found',
    async (nodeEnv) => {
      app = await buildApp({ config: createTestConfig({ nodeEnv }), db: createStubDatabase() });

      const response = await app.inject('/docs');

      expect(response.statusCode).toBe(404);
      expect(ApiErrorBodySchema.parse(response.json()).error.code).toBe('not_found');
    },
  );
});

describe('convertRouteSchema', () => {
  it('keeps response objects tolerant: z.object has no additionalProperties:false, z.strictObject keeps it', () => {
    const converted = convertRouteSchema({
      body: z.strictObject({ name: z.string() }),
      response: {
        200: z.object({ ok: z.boolean() }),
        201: z.strictObject({ ok: z.boolean() }),
      },
    });

    const responses = converted.response as Record<string, Record<string, unknown>>;
    expect(responses['200']).not.toHaveProperty('additionalProperties', false);
    expect(responses['201']).toHaveProperty('additionalProperties', false);
    expect(converted.body).toHaveProperty('additionalProperties', false);
  });

  it('serves a tolerant 200 response for /health in the generated document', async () => {
    app = await buildApp({
      config: createTestConfig({ nodeEnv: 'development' }),
      db: createStubDatabase(),
    });

    const document = (await app.inject('/docs')).json<OpenApiDocument>();

    const ok = document.paths['/health']?.['get']?.['responses'] as Record<string, unknown>;
    expect(JSON.stringify(ok['200'])).not.toContain('"additionalProperties":false');
  });

  it('converts zod schemas into JSON Schema and leaves other keys alone', () => {
    const converted = convertRouteSchema({
      body: z.strictObject({ name: z.string() }),
      response: { 200: z.object({ ok: z.boolean() }) },
      tags: ['x'],
    });

    expect(converted.body).toMatchObject({
      type: 'object',
      required: ['name'],
      additionalProperties: false,
    });
    expect(converted.response).toMatchObject({ 200: { type: 'object', required: ['ok'] } });
    expect(converted).toMatchObject({ tags: ['x'] });
  });
});
