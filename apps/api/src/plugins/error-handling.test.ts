import { afterEach, describe, expect, it } from 'vitest';
import {
  API_ERROR_CODES,
  API_ERROR_HTTP_STATUS,
  ApiErrorBodySchema,
  LatLngSchema,
  UserIdSchema,
  type ApiErrorBody,
} from '@origuesser/shared';
import { z } from 'zod';
import { buildApp, type App } from '../app';
import { ApiHttpError } from '../errors';
import type { ApiModule } from '../modules';
import { createLogCapture, createStubDatabase, createTestConfig } from '../testing';
import type { AppConfig } from '../config';

let app: App | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

const testModule: ApiModule = (api) => {
  api.post('/echo', { schema: { body: LatLngSchema } }, (request) => request.body);
  api.get(
    '/items/:id',
    { schema: { params: z.strictObject({ id: UserIdSchema }) } },
    (request) => ({
      id: request.params.id,
    }),
  );
  api.get(
    '/search',
    { schema: { querystring: z.strictObject({ limit: z.coerce.number().int().max(50) }) } },
    (request) => ({
      limit: request.query.limit,
    }),
  );
  api.get('/boom', () => {
    throw new Error('secret SQL: select * from users where password = hunter2');
  });
  api.get('/rejects', () => Promise.reject(new Error('secret rejection')));
  api.get('/stray-zod', () => z.string().parse(42));
  api.get('/conflict', () => {
    throw new ApiHttpError('conflict', 'Email already in use.', { field: 'email' });
  });
  api.get('/forbidden', () => {
    throw new ApiHttpError('forbidden', 'Not allowed.');
  });
  api.get('/service-down', () => {
    throw new ApiHttpError('service_unavailable', 'Try again later.');
  });
  api.get('/native-4xx', () => {
    throw Object.assign(new Error('internal wording'), { statusCode: 429 });
  });
  api.get('/retry-later', () => {
    throw new ApiHttpError('rate_limited', 'Slow down.', undefined, {
      'Retry-After': '30',
      'X-Internal': 'must not be forwarded',
    });
  });
  api.get('/native-405', () => {
    throw Object.assign(new Error('internal wording'), {
      statusCode: 405,
      headers: { allow: 'GET, HEAD', 'x-leak': 'no' },
    });
  });
  api.get('/native-401', () => {
    throw Object.assign(new Error('internal wording'), {
      statusCode: 401,
      headers: { 'WWW-Authenticate': 'Bearer realm="origuesser"' },
    });
  });
  api.get('/native-406', () => {
    throw Object.assign(new Error('internal wording'), { statusCode: 406 });
  });
  return Promise.resolve();
};

/** Módulo com um hook `preSerialization` que lança sempre. */
const throwingPreSerializationModule: ApiModule = (api) => {
  api.addHook('preSerialization', () => {
    throw new Error('preSerialization secret');
  });
  api.get('/hooks/fine', () => ({ ok: true }));
  api.get('/hooks/conflict', () => {
    throw new ApiHttpError('conflict', 'Already there.');
  });
  return Promise.resolve();
};

/** Módulo com um hook `onSend` que lança no primeiro envio de cada pedido. */
const throwingOnSendModule: ApiModule = (api) => {
  const thrown = new WeakSet<object>();
  api.addHook('onSend', (request, _reply, _payload, done) => {
    if (!thrown.has(request)) {
      thrown.add(request);
      throw new Error('onSend secret');
    }
    done();
  });
  api.get('/onsend/once', () => ({ ok: true }));
  return Promise.resolve();
};

async function createApp(
  overrides: Partial<AppConfig> = {},
  logs = createLogCapture(),
): Promise<App> {
  app = await buildApp({
    config: createTestConfig({ logLevel: 'error', ...overrides }),
    db: createStubDatabase(),
    modules: [testModule, throwingPreSerializationModule, throwingOnSendModule],
    logStream: logs.stream,
  });
  return app;
}

function expectApiError(body: unknown, code: (typeof API_ERROR_CODES)[number]): ApiErrorBody {
  const parsed = ApiErrorBodySchema.parse(body);
  expect(parsed.error.code).toBe(code);
  return parsed;
}

/** Cabeçalho exigido pela proteção CSRF nos pedidos que alteram estado. */
const WEB_ORIGIN = { origin: createTestConfig().appOrigin };

describe('error handling: every error response follows ApiErrorBodySchema', () => {
  it('answers 404 not_found for an unknown route, in every environment', async () => {
    for (const nodeEnv of ['test', 'production', 'development'] as const) {
      const instance = await createApp({ nodeEnv });
      const response = await instance.inject('/does-not-exist');
      expect(response.statusCode).toBe(404);
      expectApiError(response.json(), 'not_found');
      await instance.close();
    }
  });

  it('answers 404 not_found for a known path with the wrong method (the catalog has no 405 code)', async () => {
    const instance = await createApp();
    const response = await instance.inject({ method: 'POST', url: '/health' });
    expect(response.statusCode).toBe(404);
    expectApiError(response.json(), 'not_found');
  });

  it('answers 404 not_found for an unknown route below /api', async () => {
    const instance = await createApp();
    const response = await instance.inject('/api/nothing-here');
    expect(response.statusCode).toBe(404);
    expectApiError(response.json(), 'not_found');
  });

  it('answers 400 validation_error with issues prefixed by the request part (body)', async () => {
    const instance = await createApp();
    const response = await instance.inject({
      method: 'POST',
      url: '/api/echo',
      headers: WEB_ORIGIN,
      payload: { lat: 200, lng: 0 },
    });
    expect(response.statusCode).toBe(400);
    const body = expectApiError(response.json(), 'validation_error');
    expect(body.error.details).toMatchObject({ issues: [{ path: ['body', 'lat'] }] });
  });

  it('rejects unknown properties in the body (strict objects) and normalizes valid input', async () => {
    const instance = await createApp();
    const invalid = await instance.inject({
      method: 'POST',
      url: '/api/echo',
      headers: WEB_ORIGIN,
      payload: { lat: 1, lng: 2, extra: true },
    });
    expect(invalid.statusCode).toBe(400);
    const valid = await instance.inject({
      method: 'POST',
      url: '/api/echo',
      headers: WEB_ORIGIN,
      payload: { lat: 38.7, lng: -9.1 },
    });
    expect(valid.statusCode).toBe(200);
    expect(valid.json()).toEqual({ lat: 38.7, lng: -9.1 });
  });

  it('validates path parameters and normalizes them with the schema', async () => {
    const instance = await createApp();
    const invalid = await instance.inject('/api/items/not-a-uuid');
    expect(invalid.statusCode).toBe(400);
    expect(expectApiError(invalid.json(), 'validation_error').error.details).toMatchObject({
      issues: [{ path: ['params', 'id'] }],
    });
    const upper = '3F2504E0-4F89-41D3-9A0C-0305E82C3301';
    const valid = await instance.inject(`/api/items/${upper}`);
    expect(valid.json()).toEqual({ id: upper.toLowerCase() });
  });

  it('validates the query string and coerces values', async () => {
    const instance = await createApp();
    expect((await instance.inject('/api/search?limit=10')).json()).toEqual({ limit: 10 });
    const invalid = await instance.inject('/api/search?limit=500');
    expect(invalid.statusCode).toBe(400);
    expect(expectApiError(invalid.json(), 'validation_error').error.details).toMatchObject({
      issues: [{ path: ['querystring', 'limit'] }],
    });
    expect((await instance.inject('/api/search?limit=1&unknown=1')).statusCode).toBe(400);
  });

  it('answers 400 validation_error for malformed JSON without echoing the body', async () => {
    const instance = await createApp();
    const response = await instance.inject({
      method: 'POST',
      url: '/api/echo',
      headers: { ...WEB_ORIGIN, 'content-type': 'application/json' },
      payload: '{"password": "hunter2"',
    });
    expect(response.statusCode).toBe(400);
    expectApiError(response.json(), 'validation_error');
    expect(response.body).not.toContain('hunter2');
  });

  it('answers 400 validation_error for an empty JSON body', async () => {
    const instance = await createApp();
    const response = await instance.inject({
      method: 'POST',
      url: '/api/echo',
      headers: { ...WEB_ORIGIN, 'content-type': 'application/json' },
      payload: '',
    });
    expect(response.statusCode).toBe(400);
    expectApiError(response.json(), 'validation_error');
  });

  it('answers 400 validation_error for a malformed URL', async () => {
    const instance = await createApp();
    const response = await instance.inject('/%E0%A4%A');
    expect(response.statusCode).toBe(400);
    expectApiError(response.json(), 'validation_error');
  });

  it('answers 413 payload_too_large above the body limit', async () => {
    const instance = await createApp();
    const response = await instance.inject({
      method: 'POST',
      url: '/api/echo',
      headers: { ...WEB_ORIGIN, 'content-type': 'application/json' },
      payload: JSON.stringify({ filler: 'x'.repeat(1_048_576) }),
    });
    expect(response.statusCode).toBe(413);
    expectApiError(response.json(), 'payload_too_large');
  });

  it('answers 415 unsupported_media_type for an unsupported content type', async () => {
    const instance = await createApp();
    const response = await instance.inject({
      method: 'POST',
      url: '/api/echo',
      headers: { ...WEB_ORIGIN, 'content-type': 'application/xml' },
      payload: '<a/>',
    });
    expect(response.statusCode).toBe(415);
    expectApiError(response.json(), 'unsupported_media_type');
  });

  it('uses the status of the catalog for ApiHttpError and sends its message and details', async () => {
    const instance = await createApp();
    const conflict = await instance.inject('/api/conflict');
    expect(conflict.statusCode).toBe(API_ERROR_HTTP_STATUS.conflict);
    expect(expectApiError(conflict.json(), 'conflict').error).toEqual({
      code: 'conflict',
      message: 'Email already in use.',
      details: { field: 'email' },
    });
    const forbidden = await instance.inject('/api/forbidden');
    expect(forbidden.statusCode).toBe(403);
    expect(expectApiError(forbidden.json(), 'forbidden').error).not.toHaveProperty('details');
    const down = await instance.inject('/api/service-down');
    expect(down.statusCode).toBe(503);
    expectApiError(down.json(), 'service_unavailable');
  });

  it('maps other errors with a 4xx status to the catalog without echoing their message', async () => {
    const instance = await createApp();
    const tooMany = await instance.inject('/api/native-4xx');
    expect(tooMany.statusCode).toBe(429);
    expectApiError(tooMany.json(), 'rate_limited');
    expect(tooMany.body).not.toContain('internal wording');
    const other = await instance.inject('/api/native-406');
    expect(other.statusCode).toBe(400);
    expectApiError(other.json(), 'validation_error');
    expect(other.body).not.toContain('internal wording');
  });

  it.each(['production', 'development', 'test'] as const)(
    'answers 500 internal_error without stack trace or error message in %s',
    async (nodeEnv) => {
      const logs = createLogCapture();
      const instance = await createApp({ nodeEnv }, logs);
      for (const url of ['/api/boom', '/api/rejects']) {
        const response = await instance.inject(url);
        expect(response.statusCode).toBe(500);
        const body = expectApiError(response.json(), 'internal_error');
        expect(body.error).toEqual({ code: 'internal_error', message: 'Internal server error.' });
        expect(response.body).not.toMatch(/secret|hunter2|stack|\.ts|node_modules| at /);
      }
    },
  );

  it('logs the original error with its stack trace in pino, only on the server side', async () => {
    const logs = createLogCapture();
    const instance = await createApp({ nodeEnv: 'production' }, logs);
    await instance.inject('/api/boom');
    const entry = logs.lines().find((line) => line['msg'] === 'request failed');
    expect(entry).toBeDefined();
    expect(entry?.['level']).toBe(50);
    expect(JSON.stringify(entry?.['err'])).toContain('secret SQL');
    expect(JSON.stringify(entry?.['err'])).toContain('"stack"');
  });

  it('treats a stray ZodError thrown by a handler as a server error, not as a client error', async () => {
    const instance = await createApp({ nodeEnv: 'production' });
    const response = await instance.inject('/api/stray-zod');
    expect(response.statusCode).toBe(500);
    expectApiError(response.json(), 'internal_error');
  });

  it('adds a request id header', async () => {
    const instance = await createApp();
    const first = await instance.inject('/health');
    const second = await instance.inject('/health');
    expect(first.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.headers['x-request-id']).not.toBe(second.headers['x-request-id']);
  });

  it('answers 415 unsupported_media_type for text/plain bodies (the text parser was removed)', async () => {
    const instance = await createApp();
    const response = await instance.inject({
      method: 'POST',
      url: '/api/echo',
      headers: { ...WEB_ORIGIN, 'content-type': 'text/plain' },
      payload: 'hello',
    });
    expect(response.statusCode).toBe(415);
    expectApiError(response.json(), 'unsupported_media_type');
  });

  it('forwards Retry-After from an ApiHttpError and ignores other headers', async () => {
    const instance = await createApp();
    const response = await instance.inject('/api/retry-later');
    expect(response.statusCode).toBe(429);
    expectApiError(response.json(), 'rate_limited');
    expect(response.headers['retry-after']).toBe('30');
    expect(response.headers['x-internal']).toBeUndefined();
  });

  it('forwards Allow and WWW-Authenticate from handled 4xx errors, keeping the catalog status', async () => {
    const instance = await createApp();
    const notAllowed = await instance.inject('/api/native-405');
    expect(notAllowed.statusCode).toBe(400);
    expectApiError(notAllowed.json(), 'validation_error');
    expect(notAllowed.headers.allow).toBe('GET, HEAD');
    expect(notAllowed.headers['x-leak']).toBeUndefined();
    const unauthorized = await instance.inject('/api/native-401');
    expect(unauthorized.statusCode).toBe(401);
    expectApiError(unauthorized.json(), 'unauthorized');
    expect(unauthorized.headers['www-authenticate']).toBe('Bearer realm="origuesser"');
  });

  describe('hooks that throw', () => {
    it('a throwing preSerialization hook gives a contract-compliant 500 on success responses', async () => {
      const instance = await createApp();
      const response = await instance.inject('/api/hooks/fine');
      expect(response.statusCode).toBe(500);
      const body = expectApiError(response.json(), 'internal_error');
      expect(body.error.message).toBe('Internal server error.');
      expect(response.body).not.toContain('secret');
    });

    it('error responses are sent already serialized: a throwing preSerialization hook does not affect them', async () => {
      const instance = await createApp();
      const response = await instance.inject('/api/hooks/conflict');
      expect(response.statusCode).toBe(409);
      expect(expectApiError(response.json(), 'conflict').error.message).toBe('Already there.');
      const notFound = await instance.inject('/api/hooks/nope');
      expect(notFound.statusCode).toBe(404);
      expectApiError(notFound.json(), 'not_found');
    });

    it('an onSend hook that throws once gives a contract-compliant 500 without its message', async () => {
      const instance = await createApp();
      const response = await instance.inject('/api/onsend/once');
      expect(response.statusCode).toBe(500);
      expectApiError(response.json(), 'internal_error');
      expect(response.body).not.toContain('secret');
    });
  });
});
