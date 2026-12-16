import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyBaseLogger } from 'fastify';
import { shutdown, type Closable } from './shutdown';

function fakeApp(close: () => Promise<undefined>): {
  app: Closable;
  error: ReturnType<typeof vi.fn>;
} {
  const error = vi.fn();
  const log = { error } as unknown as FastifyBaseLogger;
  return { app: { close, log }, error };
}

describe('shutdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns 0 and does not force the exit when close finishes in time', async () => {
    const exit = vi.fn();
    const { app } = fakeApp(() => Promise.resolve(undefined));

    const code = await shutdown(app, 8_000, exit);
    await vi.advanceTimersByTimeAsync(20_000);

    expect(code).toBe(0);
    expect(exit).not.toHaveBeenCalled();
  });

  it('logs and forces exit(1) when close does not finish within the deadline', async () => {
    const exit = vi.fn();
    const { app, error } = fakeApp(() => new Promise<undefined>(() => undefined));

    void shutdown(app, 8_000, exit);
    await vi.advanceTimersByTimeAsync(7_999);
    expect(exit).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);

    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
    expect(error).toHaveBeenCalledWith({ timeoutMs: 8_000 }, 'shutdown timed out, forcing exit');
  });

  it('returns 1 and logs when close fails', async () => {
    const exit = vi.fn();
    const { app, error } = fakeApp(() => Promise.reject(new Error('pool.end failed')));

    const code = await shutdown(app, 8_000, exit);

    expect(code).toBe(1);
    expect(error).toHaveBeenCalledOnce();
    expect(exit).not.toHaveBeenCalled();
  });

  it('uses an unref timer, which never keeps the process alive by itself', async () => {
    const unref = vi.spyOn(globalThis, 'setTimeout');
    const { app } = fakeApp(() => Promise.resolve(undefined));

    await shutdown(app, 8_000, vi.fn());

    const timer = unref.mock.results[0]?.value as { hasRef?: () => boolean } | undefined;
    expect(timer?.hasRef?.()).toBe(false);
  });
});
