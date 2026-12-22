import { afterEach, beforeEach, describe, expect, inject, it, vi } from 'vitest';
import { ApiErrorBodySchema } from '@origuesser/shared';
import { eq } from 'drizzle-orm';
import type { App } from '../../src/app';
import { authTokens, sessions, users } from '../../src/db/schema';
import { createSmtpMailer } from '../../src/infra/mail';
import { hashPassword } from '../../src/modules/auth/password';
import { AUTH_RATE_LIMITS } from '../../src/modules/auth/rate-limits';
import {
  PASSWORD_RESET_TTL_SECONDS,
  VERIFICATION_TTL_SECONDS,
  WEB_PATHS,
} from '../../src/modules/auth/recovery';
import {
  createLogCapture,
  createRecordingMailer,
  createTestConfig,
  type RecordedMail,
  type RecordingMailer,
} from '../../src/testing';
import { buildApp } from '../../src/app';
import { createTestApp, fakeTokenHash, userFactory, useTestApp, useTestDatabase } from '../support';

const ORIGIN = createTestConfig().appOrigin;
const COOKIE = '__Host-og_session';
const PASSWORD = 'mapa bússola baliza';
const NEW_PASSWORD = 'floresta curvas de nível';

type Response = Awaited<ReturnType<App['inject']>>;

function post(app: App, path: string, payload: object, ip = '127.0.0.1') {
  return app.inject({
    method: 'POST',
    url: `/api/auth/${path}`,
    headers: { origin: ORIGIN },
    remoteAddress: ip,
    payload,
  });
}

/** Token da ligação de uma mensagem; falha se a ligação não for da página esperada. */
function tokenIn(mail: RecordedMail, path: string): string {
  const prefix = `${ORIGIN}${path}#token=`;
  const line = mail.text.split('\n').find((item) => item.startsWith(prefix));
  if (line === undefined) throw new Error(`the mail has no link to ${path}`);
  return line.slice(prefix.length);
}

function expectError(response: Response, status: number, code: string): void {
  expect(response.statusCode).toBe(status);
  expect(ApiErrorBodySchema.parse(response.json()).error.code).toBe(code);
}

describe('e-mail verification and password recovery (AUT-02)', () => {
  let mailer: RecordingMailer;
  beforeEach(() => {
    mailer = createRecordingMailer();
  });
  const getDatabase = useTestDatabase();
  const getApp = useTestApp(getDatabase, () => mailer);
  const orm = () => getDatabase().database.orm;

  async function createAccount(overrides: Partial<typeof users.$inferInsert> = {}) {
    const user = await userFactory.create(getDatabase(), {
      passwordHash: await hashPassword(PASSWORD),
      emailVerifiedAt: new Date(),
      ...overrides,
    });
    return { ...user, email: user.email ?? '' };
  }
  const readUser = async (email: string) =>
    (await orm().select().from(users).where(eq(users.email, email)))[0];
  const register = (email: string, password = PASSWORD) =>
    post(getApp(), 'register', { email, password, displayName: 'Rui' });
  const login = (email: string, password = PASSWORD) =>
    post(getApp(), 'login', { email, password });

  async function requestReset(email: string, count = 1): Promise<string> {
    const response = await post(getApp(), 'password-reset/request', { email });
    expect(response.statusCode).toBe(202);
    return tokenIn(await mailer.waitFor('password_reset', email, count), WEB_PATHS.resetPassword);
  }

  describe('verification', () => {
    async function registerAndGetToken(email: string): Promise<string> {
      expect((await register(email)).statusCode).toBe(202);
      return tokenIn(await mailer.waitFor('verify_email', email), WEB_PATHS.verifyEmail);
    }

    it('verifies a new account with the token and the password, and logs in', async () => {
      const email = 'nova@example.test';
      const token = await registerAndGetToken(email);

      const verified = await post(getApp(), 'verify-email', { token, password: PASSWORD });

      expect(verified.statusCode).toBe(200);
      expect(verified.json()).toMatchObject({ user: { email, displayName: 'Rui' } });
      const session = verified.cookies.find((cookie) => cookie.name === COOKIE)?.value ?? '';
      const me = await getApp().inject({ url: '/api/auth/me', cookies: { [COOKIE]: session } });
      expect(me.statusCode).toBe(200);
      expect((await login(email)).statusCode).toBe(200);
    });

    it('stores only the hash of the token, valid for a day', async () => {
      const email = 'hash@example.test';
      const token = await registerAndGetToken(email);

      const [row] = await orm().select().from(authTokens).where(eq(authTokens.email, email));

      expect(JSON.stringify(row)).not.toContain(token);
      expect((row?.expiresAt.getTime() ?? 0) - (row?.createdAt.getTime() ?? 0)).toBe(
        VERIFICATION_TTL_SECONDS * 1000,
      );
    });

    it('does not verify with the wrong password, and leaves the token usable', async () => {
      const email = 'alheio@example.test';
      const token = await registerAndGetToken(email);

      const wrong = await post(getApp(), 'verify-email', {
        token,
        password: 'não fui eu que criei',
      });

      expectError(wrong, 401, 'unauthorized');
      expect((await readUser(email))?.emailVerifiedAt).toBeNull();
      expect((await post(getApp(), 'verify-email', { token, password: PASSWORD })).statusCode).toBe(
        200,
      );
    });

    it('rejects a used, an expired and an unknown token', async () => {
      const email = 'repetido@example.test';
      const token = await registerAndGetToken(email);
      const verify = (value: string) =>
        post(getApp(), 'verify-email', { token: value, password: PASSWORD });

      // Dois pedidos em simultâneo: só um pode ganhar.
      const statuses = (await Promise.all([verify(token), verify(token)])).map(
        (response) => response.statusCode,
      );
      expect(statuses.sort()).toEqual([200, 404]);
      expectError(await verify(token), 404, 'not_found');

      const expired = await registerAndGetToken('expirado@example.test');
      await orm()
        .update(authTokens)
        .set({ createdAt: new Date(Date.now() - 2_000), expiresAt: new Date(Date.now() - 1_000) })
        .where(eq(authTokens.email, 'expirado@example.test'));
      expectError(await verify(expired), 404, 'not_found');
      expect((await readUser('expirado@example.test'))?.emailVerifiedAt).toBeNull();

      expectError(await verify(fakeTokenHash().slice(0, 43)), 404, 'not_found');
    });

    it('registering again resends the link without changing the unverified account', async () => {
      const email = 'outra-vez@example.test';
      await registerAndGetToken(email);
      const before = await readUser(email);

      expect((await register(email.toUpperCase(), NEW_PASSWORD)).statusCode).toBe(202);

      const second = tokenIn(await mailer.waitFor('verify_email', email, 2), WEB_PATHS.verifyEmail);
      expect(await readUser(email)).toEqual(before);
      expect(
        (await post(getApp(), 'verify-email', { token: second, password: PASSWORD })).statusCode,
      ).toBe(200);
    });

    it('tells the owner of a verified account that it already exists, without a token', async () => {
      const user = await createAccount();

      await register(user.email);

      const mail = await mailer.waitFor('account_exists', user.email);
      expect(mail.text).not.toContain('token');
      expect(await orm().$count(authTokens, eq(authTokens.userId, user.id))).toBe(0);
    });

    it('never puts text chosen by the requester in the mail', async () => {
      const email = 'vitima@example.test';
      await post(getApp(), 'register', {
        email,
        password: PASSWORD,
        displayName: 'Prémio em evil.test',
      });

      expect((await mailer.waitFor('verify_email', email)).text).not.toContain('evil.test');
    });
  });

  describe('password reset', () => {
    it('sets the new password, ends every session and warns the owner', async () => {
      const user = await createAccount();
      await login(user.email);
      await login(user.email);
      const other = await createAccount();
      await login(other.email);

      const token = await requestReset(user.email);
      const response = await post(getApp(), 'password-reset/confirm', {
        token,
        password: NEW_PASSWORD,
      });

      expect(response.statusCode).toBe(204);
      expect(await orm().$count(sessions, eq(sessions.userId, user.id))).toBe(0);
      expect(await orm().$count(sessions, eq(sessions.userId, other.id))).toBe(1);
      expect((await login(user.email)).statusCode).toBe(401);
      expect((await login(user.email, NEW_PASSWORD)).statusCode).toBe(200);
      await mailer.waitFor('password_changed', user.email);
    });

    it('lets the owner of an address take over an account someone else registered with it', async () => {
      const email = 'apropriada@example.test';
      await register(email, 'palavra do atacante');
      const verification = tokenIn(
        await mailer.waitFor('verify_email', email),
        WEB_PATHS.verifyEmail,
      );

      const token = await requestReset(email);
      await post(getApp(), 'password-reset/confirm', { token, password: NEW_PASSWORD });

      expect((await login(email, NEW_PASSWORD)).statusCode).toBe(200);
      expect((await login(email, 'palavra do atacante')).statusCode).toBe(401);
      expect((await readUser(email))?.displayName).toBeNull();
      // A confirmação antiga deixou de servir.
      expectError(
        await post(getApp(), 'verify-email', { token: verification, password: NEW_PASSWORD }),
        404,
        'not_found',
      );
    });

    it('rejects a used token, the other tokens already sent and an expired one', async () => {
      const user = await createAccount();
      const first = await requestReset(user.email);
      const second = await requestReset(user.email, 2);
      const confirm = (token: string) =>
        post(getApp(), 'password-reset/confirm', { token, password: NEW_PASSWORD });

      const statuses = (await Promise.all([confirm(first), confirm(first)])).map(
        (response) => response.statusCode,
      );
      expect(statuses.sort()).toEqual([204, 404]);
      expectError(await confirm(first), 404, 'not_found');
      expectError(await confirm(second), 404, 'not_found');

      const other = await createAccount();
      const expired = await requestReset(other.email);
      const [row] = await orm().select().from(authTokens).where(eq(authTokens.userId, other.id));
      expect((row?.expiresAt.getTime() ?? 0) - (row?.createdAt.getTime() ?? 0)).toBe(
        PASSWORD_RESET_TTL_SECONDS * 1000,
      );
      await orm()
        .update(authTokens)
        .set({ createdAt: new Date(Date.now() - 2_000), expiresAt: new Date(Date.now() - 1_000) })
        .where(eq(authTokens.userId, other.id));
      expectError(await confirm(expired), 404, 'not_found');
      expect((await login(other.email)).statusCode).toBe(200);
    });

    it('does not accept a token issued for another purpose or for a previous e-mail', async () => {
      const email = 'finalidade@example.test';
      await register(email);
      const verification = tokenIn(
        await mailer.waitFor('verify_email', email),
        WEB_PATHS.verifyEmail,
      );
      expectError(
        await post(getApp(), 'password-reset/confirm', {
          token: verification,
          password: NEW_PASSWORD,
        }),
        404,
        'not_found',
      );

      const user = await createAccount();
      const token = await requestReset(user.email);
      await orm().update(users).set({ email: 'mudou@example.test' }).where(eq(users.id, user.id));
      expectError(
        await post(getApp(), 'password-reset/confirm', { token, password: NEW_PASSWORD }),
        404,
        'not_found',
      );
    });

    it('survives a verification and a reset of the same account at the same time', async () => {
      for (let index = 0; index < 12; index += 1) {
        const email = `corrida-${String(index)}@example.test`;
        await register(email);
        const verification = tokenIn(
          await mailer.waitFor('verify_email', email),
          WEB_PATHS.verifyEmail,
        );
        const reset = await requestReset(email);

        const [verified, changed] = await Promise.all([
          post(getApp(), 'verify-email', { token: verification, password: PASSWORD }),
          post(getApp(), 'password-reset/confirm', { token: reset, password: NEW_PASSWORD }),
        ]);

        expect(changed.statusCode).toBe(204);
        expect([200, 401, 404]).toContain(verified.statusCode);
        expect((await login(email, NEW_PASSWORD)).statusCode).toBe(200);
      }
    });

    it('lets the owner in right after a reset, even when blocked by failed logins', async () => {
      const user = await createAccount();
      for (let index = 0; index <= AUTH_RATE_LIMITS.loginPerNetworkAndEmail.max; index += 1) {
        await login(user.email, 'errada errada');
      }
      expect((await login(user.email)).statusCode).toBe(429);

      const token = await requestReset(user.email);
      await post(getApp(), 'password-reset/confirm', { token, password: NEW_PASSWORD });

      expect((await login(user.email, NEW_PASSWORD)).statusCode).toBe(200);
    });

    it('rejects the e-mail as the new password', async () => {
      const user = await createAccount({ email: 'nome.comprido@example.test' });
      const token = await requestReset(user.email);

      expectError(
        await post(getApp(), 'password-reset/confirm', {
          token,
          password: user.email.toUpperCase(),
        }),
        400,
        'validation_error',
      );
    });

    it('rejects a weak password without using the token', async () => {
      const user = await createAccount();
      const token = await requestReset(user.email);

      expectError(
        await post(getApp(), 'password-reset/confirm', { token, password: 'curta' }),
        400,
        'validation_error',
      );
      expect(
        (await post(getApp(), 'password-reset/confirm', { token, password: NEW_PASSWORD }))
          .statusCode,
      ).toBe(204);
    });

    it('answers the same for an unknown e-mail, and sends nothing', async () => {
      const user = await createAccount();

      const unknown = await post(getApp(), 'password-reset/request', {
        email: 'ninguem@example.test',
      });
      const known = await post(getApp(), 'password-reset/request', { email: user.email });

      expect(unknown.statusCode).toBe(known.statusCode);
      expect(unknown.json()).toEqual(known.json());
      await mailer.waitFor('password_reset', user.email);
      // O encerramento espera pelas tarefas em curso: depois dele, nada mais pode ser enviado.
      await getApp().close();
      expect(mailer.sent.map((mail) => mail.to)).toEqual([user.email]);
    });
  });

  it('limits the mails sent to one address, over registration and recovery together', async () => {
    const email = 'inundada@example.test';
    const { max } = AUTH_RATE_LIMITS.mailPerNetworkAndEmail;
    for (let index = 0; index < max; index += 1) {
      const response =
        index % 2 === 0
          ? await register(email)
          : await post(getApp(), 'password-reset/request', { email });
      expect(response.statusCode).toBe(202);
    }

    expectError(await register(email), 429, 'rate_limited');
    expectError(await register(email.replace('@', '+outra@')), 429, 'rate_limited');
    expectError(await post(getApp(), 'password-reset/request', { email }), 429, 'rate_limited');
    const elsewhere = await post(getApp(), 'password-reset/request', { email }, '203.0.113.7');
    expect(elsewhere.statusCode).toBe(202);
  });

  describe('delivery', () => {
    let app: App | undefined;
    afterEach(async () => {
      await app?.close();
      app = undefined;
    });

    it('sends plain text in Portuguese through SMTP, received by Mailpit', async () => {
      const { smtpUrl, apiUrl } = inject('infrastructure').mailpit;
      const config = {
        ...createTestConfig(),
        smtpUrl,
        mailFrom: 'OriGuesser <nao-responder@origuesser.test>',
      };
      app = await createTestApp(getDatabase(), {}, createSmtpMailer(config));
      const email = 'correio@example.test';

      await post(app, 'register', { email, password: PASSWORD, displayName: 'Rui' });

      const id = await vi.waitFor(
        async () => {
          const found = (await (
            await fetch(`${apiUrl}/search?query=${encodeURIComponent(`to:${email}`)}`)
          ).json()) as { messages: { ID: string }[] };
          const [message] = found.messages;
          if (message === undefined) throw new Error('no message yet');
          return message.ID;
        },
        { timeout: 10_000, interval: 100 },
      );
      const message = (await (await fetch(`${apiUrl}/message/${id}`)).json()) as {
        Subject: string;
        From: { Name: string; Address: string };
        Text: string;
        HTML: string;
      };
      expect(message.Subject).toBe('Confirme o seu e-mail');
      expect(message.From).toMatchObject({
        Name: 'OriGuesser',
        Address: 'nao-responder@origuesser.test',
      });
      expect(message.HTML).toBe('');
      const token = tokenIn(
        { template: 'verify_email', to: email, text: message.Text.replaceAll('\r\n', '\n') },
        WEB_PATHS.verifyEmail,
      );
      expect((await post(app, 'verify-email', { token, password: PASSWORD })).statusCode).toBe(200);
    });

    it('answers normally when the mail server is down, and logs the failure without personal data', async () => {
      const logs = createLogCapture();
      app = await buildApp({
        config: createTestConfig({ databaseUrl: getDatabase().url, logLevel: 'info' }),
        logStream: logs.stream,
      });
      const user = await createAccount({ email: 'privado@example.test' });

      const response = await post(app, 'password-reset/request', { email: user.email });
      expect(response.statusCode).toBe(202);
      await app.close();

      expect(logs.text()).toContain('background task failed');
      expect(logs.text()).toMatch(/Mail delivery failed \(E[A-Z]+\)/);
      expect(logs.text()).not.toContain(user.email);
      expect(logs.text()).not.toContain('token=');
    });
  });
});
