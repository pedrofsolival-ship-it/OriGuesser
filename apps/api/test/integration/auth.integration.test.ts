import { describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { ApiErrorBodySchema } from '@origuesser/shared';
import { eq, sql } from 'drizzle-orm';
import type { App } from '../../src/app';
import { sessions, users } from '../../src/db/schema';
import { hashPassword } from '../../src/modules/auth/password';
import { AUTH_RATE_LIMITS } from '../../src/modules/auth/rate-limits';
import { MAX_SESSIONS_PER_USER, SESSION_TTL_SECONDS } from '../../src/modules/auth/sessions';
import { createLogCapture, createTestConfig } from '../../src/testing';
import { buildApp } from '../../src/app';
import {
  createTestApp,
  sessionFactory,
  userFactory,
  useTestApp,
  useTestDatabase,
} from '../support';

const ORIGIN = createTestConfig().appOrigin;
const COOKIE = '__Host-og_session';
const PASSWORD = 'mapa bússola baliza';

type Response = Awaited<ReturnType<App['inject']>>;

interface PostOptions {
  readonly token?: string;
  readonly headers?: Record<string, string>;
  readonly ip?: string;
}

function post(app: App, path: string, payload?: object, options: PostOptions = {}) {
  return app.inject({
    method: 'POST',
    url: `/api/auth/${path}`,
    headers: { origin: ORIGIN, ...options.headers },
    ...(payload === undefined ? {} : { payload }),
    ...(options.token === undefined ? {} : { cookies: { [COOKIE]: options.token } }),
    ...(options.ip === undefined ? {} : { remoteAddress: options.ip }),
  });
}

function me(app: App, token?: string) {
  return app.inject({
    url: '/api/auth/me',
    ...(token === undefined ? {} : { cookies: { [COOKIE]: token } }),
  });
}

function sessionCookieOf(response: Response) {
  return response.cookies.find((cookie) => cookie.name === COOKIE);
}

function tokenOf(response: Response): string {
  const value = sessionCookieOf(response)?.value;
  if (value === undefined || value === '') throw new Error('the response set no session cookie');
  return value;
}

function expectError(response: Response, status: number, code: string): void {
  expect(response.statusCode).toBe(status);
  expect(ApiErrorBodySchema.parse(response.json()).error.code).toBe(code);
}

describe('authentication with e-mail and password (AUT-01)', () => {
  const getDatabase = useTestDatabase();
  const getApp = useTestApp(getDatabase);
  const orm = () => getDatabase().database.orm;

  /** Conta confirmada com a palavra-passe {@link PASSWORD}. */
  async function createAccount(overrides: Partial<typeof users.$inferInsert> = {}) {
    const user = await userFactory.create(getDatabase(), {
      passwordHash: await hashPassword(PASSWORD),
      emailVerifiedAt: new Date(),
      ...overrides,
    });
    return { ...user, email: user.email ?? '' };
  }

  it('registers, waits for the confirmation, logs in, identifies the account and logs out', async () => {
    const app = getApp();
    const email = 'Fluxo@Example.test';

    const registered = await post(app, 'register', {
      email,
      password: PASSWORD,
      displayName: 'Rui',
    });
    expect(registered.statusCode).toBe(202);
    expect(registered.json()).toEqual({ status: 'verification_pending' });
    expect(registered.cookies).toEqual([]);
    const [row] = await orm().select().from(users).where(eq(users.email, email));
    expect(row?.passwordHash).toMatch(/^\$argon2id\$/);

    expectError(await post(app, 'login', { email, password: PASSWORD }), 401, 'unauthorized');
    // A confirmação por e-mail é da AUT-02.
    await orm().update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.email, email));

    const login = await post(app, 'login', { email: email.toLowerCase(), password: PASSWORD });
    expect(login.statusCode).toBe(200);
    const token = tokenOf(login);
    const expected = { user: { id: row?.id, email, displayName: 'Rui' } };
    expect(login.json()).toEqual(expected);

    const current = await me(app, token);
    expect(current.json()).toEqual(expected);
    expect(current.headers['cache-control']).toBe('no-store');

    const logout = await post(app, 'logout', undefined, { token });
    expect(logout.statusCode).toBe(204);
    expect(logout.body).toBe('');
    expect(sessionCookieOf(logout)).toMatchObject({ value: '', path: '/', secure: true });
    expectError(await me(app, token), 401, 'unauthorized');
  });

  it('sets a protected cookie and stores only the hash of its token', async () => {
    const user = await createAccount();

    const login = await post(getApp(), 'login', { email: user.email, password: PASSWORD });

    const cookie = sessionCookieOf(login);
    expect(cookie).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: SESSION_TTL_SECONDS,
    });
    expect(cookie).not.toHaveProperty('domain');
    const [session] = await orm().select().from(sessions).where(eq(sessions.userId, user.id));
    expect(session?.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    const lifetime = (session?.expiresAt.getTime() ?? 0) - (session?.createdAt.getTime() ?? 0);
    expect(lifetime).toBe(SESSION_TTL_SECONDS * 1000);
  });

  describe('does not reveal whether an e-mail has an account', () => {
    it('answers the same to a wrong password, an unknown e-mail and accounts that cannot log in', async () => {
      const app = getApp();
      const known = await createAccount();
      const unverified = await createAccount({ emailVerifiedAt: null });
      const passwordless = await createAccount({ passwordHash: null });

      const responses = [
        await post(app, 'login', { email: known.email, password: 'outra palavra-passe' }),
        await post(app, 'login', { email: 'ninguem@example.test', password: PASSWORD }),
        await post(app, 'login', { email: unverified.email, password: PASSWORD }),
        await post(app, 'login', { email: passwordless.email, password: PASSWORD }),
      ];

      for (const response of responses) {
        expectError(response, 401, 'unauthorized');
        expect(response.json()).toEqual(responses[0]?.json());
        expect(response.cookies).toEqual([]);
      }
    });

    it('answers the same when registering an existing e-mail, and leaves that account untouched', async () => {
      const app = getApp();
      const existing = await createAccount();
      const body = { password: 'tentativa de apropriação', displayName: 'Intruso' };

      const taken = await post(app, 'register', { ...body, email: existing.email.toUpperCase() });
      const fresh = await post(app, 'register', { ...body, email: 'novo@example.test' });

      expect(taken.statusCode).toBe(fresh.statusCode);
      expect(taken.json()).toEqual(fresh.json());
      const [after] = await orm().select().from(users).where(eq(users.id, existing.id));
      expect(after).toEqual({ ...existing });
    });
  });

  it('rejects a weak password without echoing it or creating the account', async () => {
    const email = 'fraca@example.test';

    const response = await post(getApp(), 'register', {
      email,
      password: 'curta-1',
      displayName: 'Ana',
    });

    expectError(response, 400, 'validation_error');
    expect(response.body).not.toContain('curta-1');
    expect(await orm().$count(users, eq(users.email, email))).toBe(0);
  });

  it('issues a new token on login and ends the previous session of the browser', async () => {
    const app = getApp();
    const user = await createAccount();
    const credentials = { email: user.email, password: PASSWORD };
    const first = tokenOf(await post(app, 'login', credentials));
    const otherDevice = tokenOf(await post(app, 'login', credentials));

    const second = tokenOf(await post(app, 'login', credentials, { token: first }));

    expect(second).not.toBe(first);
    expect((await me(app, first)).statusCode).toBe(401);
    expect((await me(app, second)).statusCode).toBe(200);
    expect((await me(app, otherDevice)).statusCode).toBe(200);
  });

  it('records the last activity at most once a day, without marking the account as edited', async () => {
    const app = getApp();
    const longAgo = new Date(Date.now() - 48 * 3_600_000);
    const user = await createAccount({ lastActiveAt: longAgo, updatedAt: longAgo });
    const read = async () => (await orm().select().from(users).where(eq(users.id, user.id)))[0];

    const token = tokenOf(await post(app, 'login', { email: user.email, password: PASSWORD }));
    const afterLogin = await read();
    expect(afterLogin?.lastActiveAt.getTime()).toBeGreaterThan(longAgo.getTime());
    expect(afterLogin?.updatedAt).toEqual(longAgo);

    await me(app, token);
    expect((await read())?.lastActiveAt).toEqual(afterLogin?.lastActiveAt);

    await orm()
      .update(users)
      .set({ lastActiveAt: longAgo, updatedAt: longAgo })
      .where(eq(users.id, user.id));
    await me(app, token);
    expect((await read())?.lastActiveAt.getTime()).toBeGreaterThan(longAgo.getTime());
  });

  it('keeps a limited number of sessions per account, ending the oldest and the expired ones', async () => {
    const app = getApp();
    const user = await createAccount();
    const hour = 3_600_000;
    const old = await Promise.all(
      Array.from({ length: MAX_SESSIONS_PER_USER }, (_, index) =>
        sessionFactory.create(getDatabase(), {
          userId: user.id,
          createdAt: new Date(Date.now() - (index + 1) * hour),
        }),
      ),
    );
    const expired = await sessionFactory.create(getDatabase(), {
      userId: user.id,
      createdAt: new Date(Date.now() - 2_000),
      expiresAt: new Date(Date.now() - 1_000),
    });

    await post(app, 'login', { email: user.email, password: PASSWORD });

    const rows = await orm().select().from(sessions).where(eq(sessions.userId, user.id));
    const ids = rows.map((row) => row.id);
    expect(ids).toHaveLength(MAX_SESSIONS_PER_USER);
    expect(ids).toEqual(expect.arrayContaining(old.slice(0, -1).map((row) => row.id)));
    expect(ids).not.toContain(expired.id);
  });

  it('starts no session if the password changed while the login was being verified', async () => {
    const user = await createAccount();
    const other = await hashPassword('entretanto alterada');
    const client = new pg.Client({ connectionString: getDatabase().url });
    await client.connect();
    try {
      // A alteração fica por confirmar enquanto o login lê o hash antigo e espera pelo bloqueio da conta.
      await client.query('BEGIN');
      await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [other, user.id]);
      const login = post(getApp(), 'login', { email: user.email, password: PASSWORD });
      // O pedido do `inject` só parte quando alguém espera por ele.
      const settled = login.then((response) => response);
      await vi.waitFor(async () => {
        // Noutra ligação: dentro de uma transação, esta vista não se atualiza.
        const waiting = await orm().execute(
          sql`select 1 from pg_stat_activity
              where datname = current_database() and wait_event_type = 'Lock'`,
        );
        expect(waiting.rows).toHaveLength(1);
      });
      await client.query('COMMIT');

      expectError(await settled, 401, 'unauthorized');
      expect(await orm().$count(sessions, eq(sessions.userId, user.id))).toBe(0);
    } finally {
      await client.end();
    }
  });

  it('logs out when the client sends a JSON content type and no body', async () => {
    const app = getApp();
    const user = await createAccount();
    const token = tokenOf(await post(app, 'login', { email: user.email, password: PASSWORD }));

    const logout = await post(app, 'logout', undefined, {
      token,
      headers: { 'content-type': 'application/json' },
    });

    expect(logout.statusCode).toBe(204);
    expect((await me(app, token)).statusCode).toBe(401);
  });

  it('never adopts a token chosen by the client', async () => {
    const app = getApp();
    const user = await createAccount();
    const planted = 'token-escolhido-pelo-atacante';

    const login = await post(
      app,
      'login',
      { email: user.email, password: PASSWORD },
      { token: planted },
    );

    expect(tokenOf(login)).not.toBe(planted);
    expect((await me(app, planted)).statusCode).toBe(401);
  });

  describe('sessions that do not identify an account', () => {
    it('rejects an expired session', async () => {
      const app = getApp();
      const user = await createAccount();
      const token = tokenOf(await post(app, 'login', { email: user.email, password: PASSWORD }));
      await orm()
        .update(sessions)
        .set({ createdAt: new Date(Date.now() - 2_000), expiresAt: new Date(Date.now() - 1_000) })
        .where(eq(sessions.userId, user.id));

      expectError(await me(app, token), 401, 'unauthorized');
    });

    it('rejects a session left behind by an anonymized account', async () => {
      const app = getApp();
      const user = await createAccount();
      const token = tokenOf(await post(app, 'login', { email: user.email, password: PASSWORD }));
      await orm()
        .update(users)
        .set({
          email: null,
          displayName: null,
          passwordHash: null,
          emailVerifiedAt: null,
          deletedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      expectError(await me(app, token), 401, 'unauthorized');
    });

    it('rejects a missing cookie and the stored hash used as a token', async () => {
      const app = getApp();
      const session = await sessionFactory.create(getDatabase(), {
        userId: (await createAccount()).id,
      });

      expectError(await me(app), 401, 'unauthorized');
      expectError(await me(app, session.tokenHash), 401, 'unauthorized');
    });
  });

  describe('CSRF', () => {
    it.each([
      ['another site', 'https://evil.test'],
      ['a subdomain', 'https://sub.origuesser.test'],
      ['the same host over http', 'http://origuesser.test'],
      ['an opaque origin', 'null'],
      ['no origin', undefined],
    ])('rejects a logout from %s and keeps the session', async (_label, origin) => {
      const app = getApp();
      const user = await createAccount();
      const token = tokenOf(await post(app, 'login', { email: user.email, password: PASSWORD }));

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/logout',
        cookies: { [COOKIE]: token },
        headers: origin === undefined ? {} : { origin },
      });

      expectError(response, 403, 'forbidden');
      expect((await me(app, token)).statusCode).toBe(200);
    });

    it('rejects a login from another site', async () => {
      const user = await createAccount();

      const response = await post(
        getApp(),
        'login',
        { email: user.email, password: PASSWORD },
        { headers: { origin: 'https://evil.test' } },
      );

      expectError(response, 403, 'forbidden');
      expect(response.cookies).toEqual([]);
    });
  });

  describe('rate limits', () => {
    const { loginPerNetworkAndEmail, loginPerIp, registerPerIp } = AUTH_RATE_LIMITS;
    const wrong = (email: string) => ({ email, password: 'errada de propósito' });

    it('stops repeated attempts on an account, even with the right password, but not from elsewhere', async () => {
      const app = getApp();
      const user = await createAccount();
      // Em simultâneo e com grafias diferentes: nenhuma das duas coisas contorna o limite.
      const attempts = await Promise.all(
        Array.from({ length: loginPerNetworkAndEmail.max + 3 }, (_, index) =>
          post(app, 'login', wrong(index % 2 === 0 ? user.email : user.email.toUpperCase())),
        ),
      );
      expect(attempts.filter((attempt) => attempt.statusCode === 401)).toHaveLength(
        loginPerNetworkAndEmail.max,
      );

      const blocked = await post(app, 'login', { email: user.email, password: PASSWORD });
      expectError(blocked, 429, 'rate_limited');
      expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);

      const elsewhere = await post(
        app,
        'login',
        { email: user.email, password: PASSWORD },
        { ip: '203.0.113.7' },
      );
      expect(elsewhere.statusCode).toBe(200);
    });

    it('counts successful logins only towards their own, higher limit', async () => {
      const app = getApp();
      const user = await createAccount();
      const { max } = AUTH_RATE_LIMITS.loginSuccessPerEmail;

      for (let index = 0; index < max; index += 1) {
        const login = await post(app, 'login', { email: user.email, password: PASSWORD });
        expect(login.statusCode).toBe(200);
      }
      const next = await post(app, 'login', { email: user.email, password: PASSWORD });
      expectError(next, 429, 'rate_limited');
    });

    it('stops one address from trying many accounts', async () => {
      const app = getApp();
      const attempts = await Promise.all(
        Array.from({ length: loginPerIp.max + 1 }, (_, index) =>
          post(app, 'login', wrong(`alvo${String(index)}@example.test`)),
        ),
      );
      expect(attempts.filter((attempt) => attempt.statusCode === 429)).toHaveLength(1);
    });

    it('attempts refused for one account do not lock out the others behind the same address', async () => {
      const app = getApp();
      const user = await createAccount();
      await Promise.all(
        Array.from({ length: loginPerIp.max + 5 }, () =>
          post(app, 'login', wrong('a@example.test')),
        ),
      );

      const colleague = await post(app, 'login', { email: user.email, password: PASSWORD });

      expect(colleague.statusCode).toBe(200);
    });

    it('treats an IPv6 /48 as one network when it insists on an account', async () => {
      const app = getApp();
      const attempts = await Promise.all(
        Array.from({ length: loginPerNetworkAndEmail.max + 1 }, (_, index) =>
          post(app, 'login', wrong('alvo@example.test'), {
            ip: `2001:db8:1:${(index + 1).toString(16)}::1`,
          }),
        ),
      );
      expect(attempts.filter((attempt) => attempt.statusCode === 429)).toHaveLength(1);

      const elsewhere = await post(app, 'login', wrong('alvo@example.test'), {
        ip: '2001:db8:2::1',
      });
      expect(elsewhere.statusCode).toBe(401);
    });

    it('stops a distributed attack on one account', async () => {
      const app = getApp();
      const { max } = AUTH_RATE_LIMITS.loginPerEmail;
      const attempts = await Promise.all(
        Array.from({ length: max + 1 }, (_, index) =>
          post(app, 'login', wrong('alvo@example.test'), { ip: `198.51.100.${String(index + 1)}` }),
        ),
      );
      expect(attempts.filter((attempt) => attempt.statusCode === 429)).toHaveLength(1);
    });

    it('limits registrations per address', async () => {
      const app = getApp();
      const attempts = await Promise.all(
        Array.from({ length: registerPerIp.max + 1 }, (_, index) =>
          post(app, 'register', {
            email: `massa${String(index)}@example.test`,
            password: PASSWORD,
            displayName: 'Massa',
          }),
        ),
      );
      expect(attempts.filter((attempt) => attempt.statusCode === 429)).toHaveLength(1);
    });

    it('believes X-Forwarded-For only when it comes from a trusted proxy', async () => {
      const spoof = (app: App) =>
        Promise.all(
          Array.from({ length: loginPerNetworkAndEmail.max + 1 }, (_, index) =>
            post(app, 'login', wrong('proxy@example.test'), {
              headers: { 'x-forwarded-for': `203.0.113.${String(index + 1)}` },
            }),
          ),
        );
      const blocked = (responses: Response[]) =>
        responses.filter((response) => response.statusCode === 429).length;

      expect(blocked(await spoof(getApp()))).toBe(1);

      const behindProxy = await createTestApp(getDatabase(), { trustedProxies: ['127.0.0.1'] });
      try {
        expect(blocked(await spoof(behindProxy))).toBe(0);
      } finally {
        await behindProxy.close();
      }
    });
  });

  it('writes no personal data, password or token to the logs', async () => {
    const logs = createLogCapture();
    const app = await buildApp({
      config: createTestConfig({ databaseUrl: getDatabase().url, logLevel: 'trace' }),
      logStream: logs.stream,
    });
    const user = await createAccount({
      email: 'privado@example.test',
      displayName: 'Nome Privado',
    });
    try {
      const login = await post(app, 'login', { email: user.email, password: PASSWORD });
      await me(app, tokenOf(login));
      await post(app, 'login', { email: user.email, password: 'errada de propósito' });
      await post(app, 'register', {
        email: user.email,
        password: PASSWORD,
        displayName: 'Nome Privado',
      });

      await vi.waitFor(() => {
        expect(logs.lines().length).toBeGreaterThan(4);
      });
      for (const secret of [user.email, PASSWORD, 'errada', 'Nome Privado', tokenOf(login)]) {
        expect(logs.text()).not.toContain(secret);
      }
    } finally {
      await app.close();
    }
  });
});
