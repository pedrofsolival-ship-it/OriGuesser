import { afterEach, describe, expect, it, vi } from 'vitest';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import pg from 'pg';
import { buildApp, type App } from '../app';
import type { Database } from '../db';
import type { ApiModule } from '../modules';
import { createLogCapture, createStubDatabase, createTestConfig } from '../testing';
import { pathOnly, serializeError } from './log-serializers';

const EMAIL = 'maria.silva@example.com';
const HASH = '$argon2id$v=19$m=65536,t=3,p=4$c2VjcmV0c2FsdA$hash-secret-value';

/** Erro como o do PostgreSQL quando um e-mail já existe: o `detail` traz o valor da coluna. */
function uniqueViolation(): pg.DatabaseError {
  const error = new pg.DatabaseError(
    `duplicate key value violates unique constraint "users_email_key" (${EMAIL})`,
    0,
    'error',
  );
  error.severity = 'ERROR';
  error.code = '23505';
  error.detail = `Key (email)=(${EMAIL}) already exists.`;
  error.where = `SQL statement with ${HASH}`;
  error.hint = `try another than ${EMAIL}`;
  error.internalQuery = `insert ... ${EMAIL}`;
  error.constraint = 'users_email_key';
  error.table = 'users';
  error.column = 'email';
  error.routine = '_bt_check_unique';
  return error;
}

function drizzleError(): DrizzleQueryError {
  return new DrizzleQueryError(
    'insert into "users" ("email", "password_hash") values ($1, $2)',
    [EMAIL, HASH],
    uniqueViolation(),
  );
}

let app: App | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('serializeError', () => {
  it('keeps only structural fields of a DrizzleQueryError and its pg cause', () => {
    const serialized = serializeError(drizzleError());

    expect(serialized).toMatchObject({
      type: 'DrizzleQueryError',
      query: 'insert into "users" ("email", "password_hash") values ($1, $2)',
      cause: {
        type: 'DatabaseError',
        severity: 'ERROR',
        code: '23505',
        constraint: 'users_email_key',
        table: 'users',
        column: 'email',
        routine: '_bt_check_unique',
      },
    });
    const text = JSON.stringify(serialized);
    expect(text).not.toContain(EMAIL);
    expect(text).not.toContain(HASH);
    expect(text).not.toContain('"detail"');
    expect(text).not.toContain('"params"');
    expect(text).not.toContain('"message"');
  });

  it('drops the first lines of the stack, which repeat the message (query and params)', () => {
    const error = drizzleError();
    const serialized = serializeError(error);

    expect(error.stack).toContain(EMAIL);
    const stack = serialized['stack'];
    expect(typeof stack).toBe('string');
    expect(stack).toMatch(/^\s+at /);
    expect(stack).not.toContain(EMAIL);
  });

  it('keeps type, message and stack of ordinary errors', () => {
    const serialized = serializeError(new TypeError('boom'));

    expect(serialized).toMatchObject({ type: 'TypeError', message: 'boom' });
    expect(serialized['stack']).toEqual(expect.stringContaining(' at '));
  });

  it('keeps address and port of system errors found as the cause of a query error', () => {
    const cause = Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:1'), {
      code: 'ECONNREFUSED',
      syscall: 'connect',
      address: '127.0.0.1',
      port: 1,
    });
    const serialized = serializeError(new DrizzleQueryError('select 1', [], cause));

    expect(serialized['cause']).toMatchObject({
      code: 'ECONNREFUSED',
      syscall: 'connect',
      address: '127.0.0.1',
      port: 1,
    });
  });

  it('limits the depth of causes and tolerates non-error values', () => {
    let error: Error = new Error('level 0');
    for (let level = 1; level < 10; level++)
      error = new Error(`level ${String(level)}`, { cause: error });

    expect(JSON.stringify(serializeError(error))).not.toContain('level 0');
    expect(serializeError('text')).toEqual({ type: 'NonError' });
  });
});

describe('pathOnly', () => {
  it('removes the query string', () => {
    expect(pathOnly('/a/b?token=x')).toBe('/a/b');
    expect(pathOnly('/a/b')).toBe('/a/b');
  });
});

describe('logs never contain personal data from database errors', () => {
  const failingModule: ApiModule = (api) => {
    api.get('/drizzle', () => {
      throw drizzleError();
    });
    api.get('/pg', () => {
      throw uniqueViolation();
    });
    api.get('/log-raw', (request) => {
      // Último recurso: se alguém registar o erro dentro de outro objeto, a redação trata dos campos.
      request.log.warn({ context: { err: uniqueViolation(), params: [EMAIL, HASH] } }, 'raw');
      return { ok: true };
    });
    return Promise.resolve();
  };

  it.each(['/api/drizzle', '/api/pg', '/api/log-raw'])('%s', async (url) => {
    const logs = createLogCapture();
    app = await buildApp({
      config: createTestConfig({ logLevel: 'info' }),
      db: createStubDatabase(),
      modules: [failingModule],
      logStream: logs.stream,
    });

    await app.inject(url);

    expect(logs.text()).toContain('users_email_key');
    expect(logs.text()).not.toContain(EMAIL);
    expect(logs.text()).not.toContain(HASH);
    expect(logs.text()).not.toContain('already exists');
  });

  it('logs the failing health check without credentials or parameters', async () => {
    const logs = createLogCapture();
    const db = createStubDatabase({
      ping: vi.fn<Database['ping']>(() => Promise.reject(drizzleError())),
    });
    app = await buildApp({
      config: createTestConfig({ logLevel: 'warn' }),
      db,
      logStream: logs.stream,
    });

    await app.inject('/health');

    expect(logs.text()).toContain('database health check failed');
    expect(logs.text()).not.toContain(EMAIL);
    expect(logs.text()).not.toContain(HASH);
  });
});
