import { createServer, type Server } from 'node:net';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createDatabase, type Database } from './client';

let server: Server | undefined;
let db: Database | undefined;
const sockets: { destroy(): void }[] = [];

afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.destroy();
  await db?.close();
  db = undefined;
  const listening = server;
  server = undefined;
  if (listening) await new Promise((resolve) => listening.close(resolve));
});

describe('createDatabase().ping', () => {
  it('rejects within the connection deadline when the server accepts the connection but never answers', async () => {
    // Servidor TCP local (só em loopback) que aceita ligações e nunca responde.
    server = createServer((socket) => {
      sockets.push(socket);
    });
    await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    db = createDatabase({
      connectionString: `postgres://user:pw@127.0.0.1:${String(port)}/db`,
      onError: () => undefined,
      connectionTimeoutMs: 300,
    });

    const started = Date.now();
    await expect(db.ping(300)).rejects.toThrow(/timeout/i);

    expect(Date.now() - started).toBeLessThan(2_000);
  });

  it('rejects when nothing is listening', async () => {
    db = createDatabase({
      connectionString: 'postgres://user:pw@127.0.0.1:1/db',
      onError: () => undefined,
    });

    await expect(db.ping(1_000)).rejects.toThrow();
  });
});
