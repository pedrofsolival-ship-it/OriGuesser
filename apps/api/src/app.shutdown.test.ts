import { afterEach, describe, expect, it } from 'vitest';
import { buildApp, type App } from './app';
import type { ApiModule } from './modules';
import { createStubDatabase, createTestConfig } from './testing';

let app: App | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

/** Teste com servidor real (porta efémera em loopback): o encerramento espera pelo pedido em voo e não fica preso a ligações keep-alive. */
describe('graceful shutdown with a real server', () => {
  it('finishes the in-flight request with 200 and closes within a few seconds', async () => {
    let markStarted: () => void = () => undefined;
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    const slowModule: ApiModule = (api) => {
      api.get('/slow', async () => {
        markStarted();
        await new Promise((resolve) => setTimeout(resolve, 700));
        return { done: true };
      });
      return Promise.resolve();
    };
    const instance = await buildApp({
      config: createTestConfig(),
      db: createStubDatabase(),
      modules: [slowModule],
    });
    app = instance;
    await instance.listen({ host: '127.0.0.1', port: 0 });
    const address = instance.server.address();
    const port = typeof address === 'object' && address !== null ? address.port : 0;
    const base = `http://127.0.0.1:${String(port)}`;

    // Deixa uma ligação keep-alive inativa aberta e inicia um pedido lento.
    expect((await fetch(`${base}/health`)).status).toBe(200);
    const inFlight = fetch(`${base}/api/slow`);
    await started;

    const startedClosing = Date.now();
    const closing = instance.close();
    const response = await inFlight;
    await closing;

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ done: true });
    expect(response.headers.get('connection')).toBe('close');
    expect(Date.now() - startedClosing).toBeLessThan(3_000);
  });
});
