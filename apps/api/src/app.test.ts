import { PassThrough } from 'node:stream';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorBodySchema } from '@origuesser/shared';
import { API_PREFIX, BODY_LIMIT_BYTES, buildApp, handleClientError, type App } from './app';
import type { ApiModule } from './modules';
import { createLogCapture, createStubDatabase, createTestConfig } from './testing';

let app: App | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('buildApp', () => {
  it('registers the modules below /api and hands them the database', async () => {
    const db = createStubDatabase();
    let received: unknown;
    const pingModule: ApiModule = (api, options) => {
      received = options.db;
      api.get('/ping', () => ({ pong: true }));
      return Promise.resolve();
    };
    app = await buildApp({ config: createTestConfig(), db, modules: [pingModule] });

    const response = await app.inject(`${API_PREFIX}/ping`);

    expect(response.json()).toEqual({ pong: true });
    expect(received).toBe(db);
    expect((await app.inject('/ping')).statusCode).toBe(404);
  });

  it('starts without modules (the default list is empty in ARQ-08)', async () => {
    app = await buildApp({ config: createTestConfig(), db: createStubDatabase() });

    expect((await app.inject('/health')).statusCode).toBe(200);
  });

  it('closes the database when the application closes', async () => {
    const db = createStubDatabase();
    const instance = await buildApp({ config: createTestConfig(), db });

    await instance.close();

    expect(db.close).toHaveBeenCalledOnce();
  });

  it('configures a body limit of 1 MiB', async () => {
    app = await buildApp({ config: createTestConfig(), db: createStubDatabase() });

    expect(app.initialConfig.bodyLimit).toBe(BODY_LIMIT_BYTES);
    expect(BODY_LIMIT_BYTES).toBe(1024 * 1024);
  });

  it('applies REQUEST_TIMEOUT_MS to the server (0 disables it)', async () => {
    app = await buildApp({
      config: createTestConfig({ requestTimeoutMs: 12_345 }),
      db: createStubDatabase(),
    });
    expect(app.server.requestTimeout).toBe(12_345);
    await app.close();

    app = await buildApp({
      config: createTestConfig({ requestTimeoutMs: 0 }),
      db: createStubDatabase(),
    });
    expect(app.server.requestTimeout).toBe(0);
  });

  it('answers a request during shutdown with 503 service_unavailable in the API error format', async () => {
    const db = createStubDatabase();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const holdModule: ApiModule = (api) => {
      api.addHook('onClose', async () => {
        await gate;
      });
      return Promise.resolve();
    };
    const instance = await buildApp({ config: createTestConfig(), db, modules: [holdModule] });
    app = instance;

    const closing = instance.close();
    // O hook `preClose` corre alguns ciclos depois de `close()`; até lá a resposta ainda é 200.
    const response = await vi.waitFor(async () => {
      const attempt = await instance.inject('/health');
      expect(attempt.statusCode).toBe(503);
      return attempt;
    });
    release();
    await closing;

    expect(ApiErrorBodySchema.parse(response.json()).error.code).toBe('service_unavailable');
    expect(response.headers.connection).toBe('close');
  });
});

describe('logging', () => {
  it('writes structured JSON logs with a request id and without the query string or IP address', async () => {
    const logs = createLogCapture();
    app = await buildApp({
      config: createTestConfig({ logLevel: 'info' }),
      db: createStubDatabase(),
      logStream: logs.stream,
    });

    await app.inject({ url: '/health?token=magic-link-secret', remoteAddress: '203.0.113.7' });

    const lines = logs.lines();
    const incoming = lines.find((line) => line['msg'] === 'incoming request');
    const completed = lines.find((line) => line['msg'] === 'request completed');
    expect(incoming?.['req']).toEqual({ method: 'GET', url: '/health' });
    expect(completed?.['res']).toEqual({ statusCode: 200 });
    expect(incoming?.['reqId']).toMatch(/^[0-9a-f-]{36}$/);
    expect(logs.text()).not.toContain('magic-link-secret');
    expect(logs.text()).not.toContain('203.0.113.7');
  });

  it('respects LOG_LEVEL', async () => {
    const logs = createLogCapture();
    app = await buildApp({
      config: createTestConfig({ logLevel: 'error' }),
      db: createStubDatabase(),
      logStream: logs.stream,
    });

    await app.inject('/health');

    expect(logs.lines()).toEqual([]);
  });
});

describe('handleClientError', () => {
  function fakeSocket(writable = true): PassThrough & { destroyed: boolean } {
    const socket = new PassThrough();
    Object.defineProperty(socket, 'writable', { value: writable });
    return socket;
  }

  it('answers a malformed HTTP request with the API error format', async () => {
    const socket = fakeSocket();
    const chunks: Buffer[] = [];
    socket.on('data', (chunk: Buffer) => chunks.push(chunk));

    handleClientError(
      Object.assign(new Error('bad header'), { code: 'HPE_INVALID_HEADER_TOKEN' }),
      socket,
    );
    await new Promise((resolve) => socket.on('end', resolve));

    const raw = Buffer.concat(chunks).toString('utf8');
    const [head = '', payload = ''] = raw.split('\r\n\r\n');
    expect(head).toMatch(/^HTTP\/1\.1 400 Bad Request/);
    expect(head).toContain('Content-Type: application/json');
    expect(head).toContain(`Content-Length: ${String(Buffer.byteLength(payload))}`);
    expect(ApiErrorBodySchema.parse(JSON.parse(payload)).error.code).toBe('validation_error');
  });

  it.each(['ECONNRESET', 'ERR_HTTP_REQUEST_TIMEOUT'])('destroys the socket on %s', (code) => {
    const socket = fakeSocket();
    const destroy = vi.spyOn(socket, 'destroy');

    handleClientError(Object.assign(new Error('x'), { code }), socket);

    expect(destroy).toHaveBeenCalledOnce();
  });

  it('destroys the socket when it is no longer writable', () => {
    const socket = fakeSocket(false);
    const destroy = vi.spyOn(socket, 'destroy');

    handleClientError(new Error('x'), socket);

    expect(destroy).toHaveBeenCalledOnce();
  });
});

describe('proxy configuration warning', () => {
  it.each([
    ['warns in production without trusted proxies', { nodeEnv: 'production' }, true],
    [
      'is silent with trusted proxies',
      { nodeEnv: 'production', trustedProxies: ['10.0.0.1'] },
      false,
    ],
    ['is silent outside production', {}, false],
  ] as const)('%s', async (_label, overrides, warns) => {
    const logs = createLogCapture();
    const instance = await buildApp({
      config: createTestConfig({ logLevel: 'warn', ...overrides }),
      db: createStubDatabase(),
      logStream: logs.stream,
    });
    await instance.close();

    expect(logs.text().includes('TRUSTED_PROXIES')).toBe(warns);
  });
});
