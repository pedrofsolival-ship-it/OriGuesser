import rateLimit from '@fastify/rate-limit';
import type { FastifyRequest } from 'fastify';
import {
  ApiErrorBodySchema,
  CurrentUserResponseSchema,
  LoginRequestSchema,
  RegisterRequestSchema,
  RegisterResponseSchema,
  type LoginRequest,
  type RegisterResponse,
} from '@origuesser/shared';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { users } from '../../db/schema';
import { ApiHttpError } from '../../errors';
import type { ZodTypeProvider } from '../../plugins/zod';
import type { ApiModule, ApiModuleOptions } from '..';
import { toCurrentUser } from './current-user';
import { hashPassword, verifyPassword } from './password';
import { clientKey, consumeAll, createLimiter, networkKey } from './rate-limits';
import { createAccountMails, createMailLimiters, registerRecoveryRoutes } from './recovery';
import { createSessionManager, type SessionManager } from './sessions';

/** Erro único de login: não distingue os motivos (ver {@link authModule}). */
function invalidCredentials(): ApiHttpError {
  return new ApiHttpError('unauthorized', 'Invalid credentials or unverified e-mail.');
}

/**
 * Autenticação com e-mail e palavra-passe (AUT-01): `/api/auth/register`, `/login`, `/logout` e `/me`.
 * A confirmação de e-mail e a recuperação (AUT-02) estão em `recovery.ts`.
 *
 * Nenhuma resposta revela se um e-mail tem conta:
 *
 * - o registo responde sempre o mesmo, não inicia sessão e o e-mail enviado é que distingue os casos. Repetir o
 *   registo de uma conta por confirmar reenvia a confirmação, sem alterar a conta;
 * - o login recusa com o mesmo erro a conta inexistente, a palavra-passe errada e a conta por
 *   confirmar. Este último caso é necessário: se uma conta por confirmar pudesse entrar, bastava
 *   registar um e-mail alheio e tentar o login para saber se já existia.
 */
export const authModule: ApiModule = async (app, { db, config, mailer, background }) => {
  await app.register(rateLimit, { global: false });
  app.addHook('onRequest', (_request, reply, done) => {
    void reply.header('cache-control', 'no-store');
    done();
  });

  const sessions = createSessionManager(db.orm, config);

  if (config.accountsEnabled)
    registerAccountRoutes(app, { db, config, mailer, background, sessions });

  await app.register((scope, _options, done) => {
    // Muitos clientes HTTP enviam `Content-Type: application/json` sem corpo; terminar a sessão não pode falhar por isso.
    const parseJson = scope.getDefaultJsonParser('error', 'error');
    scope.addContentTypeParser(
      'application/json',
      { parseAs: 'string' },
      (request, body: string, parsed) => {
        if (body === '') parsed(null, undefined);
        else void parseJson(request, body, parsed);
      },
    );
    scope.withTypeProvider<ZodTypeProvider>().post(
      '/auth/logout',
      {
        schema: {
          tags: ['auth'],
          summary: 'Terminar a sessão (sem efeito se não houver sessão)',
          response: { 204: z.null(), 403: ApiErrorBodySchema },
        },
      },
      async (request, reply) => {
        await sessions.end(request, reply);
        return reply.status(204).send(null);
      },
    );
    done();
  });

  const guestLimiters = [
    createLimiter(app, 'guestPerIp', clientKey),
    createLimiter(app, 'guestPerNetwork', networkKey),
  ];
  app.post(
    '/auth/guest',
    {
      schema: {
        tags: ['auth'],
        summary: 'Iniciar uma sessão de convidado (sem efeito se já houver sessão)',
        response: { 204: z.null(), 403: ApiErrorBodySchema, 429: ApiErrorBodySchema },
      },
    },
    async (request, reply) => {
      if ((await sessions.currentPlayer(request)) === undefined) {
        await consumeAll(guestLimiters, request);
        await sessions.startGuest(reply);
        background.run('delete-expired-sessions', () => sessions.deleteExpired());
      }
      return reply.status(204).send(null);
    },
  );

  app.get(
    '/auth/me',
    {
      schema: {
        tags: ['auth'],
        summary: 'Conta com sessão iniciada',
        response: { 200: CurrentUserResponseSchema, 401: ApiErrorBodySchema },
      },
    },
    async (request) => {
      const user = await sessions.currentUser(request);
      if (user === undefined) throw new ApiHttpError('unauthorized', 'Authentication required.');
      return toCurrentUser(user);
    },
  );
};

/** Registo, login e recuperação: só existem nas instalações com contas (`ACCOUNTS_ENABLED`). */
function registerAccountRoutes(
  app: Parameters<ApiModule>[0],
  {
    db,
    config,
    mailer,
    background,
    sessions,
  }: Pick<ApiModuleOptions, 'db' | 'config' | 'mailer' | 'background'> & {
    readonly sessions: SessionManager;
  },
): void {
  // O corpo já foi validado quando estas chaves são calculadas (dentro do handler).
  const emailKey = (request: FastifyRequest): string =>
    (request.body as LoginRequest).email.toLowerCase();
  const mails = createAccountMails({ orm: db.orm, mailer, background, config });
  const mailLimiters = createMailLimiters(app, emailKey);
  const registerLimiters = [
    ...mailLimiters,
    createLimiter(app, 'registerPerIp', clientKey),
    createLimiter(app, 'registerPerNetwork', networkKey),
  ];
  const loginTotalPerIp = createLimiter(app, 'loginTotalPerIp', clientKey);
  const loginSuccessPerEmail = createLimiter(app, 'loginSuccessPerEmail', emailKey);
  const loginPerNetworkAndEmail = createLimiter(
    app,
    'loginPerNetworkAndEmail',
    (request) => `${networkKey(request)}|${emailKey(request)}`,
  );
  const failedLoginLimiters = [
    loginPerNetworkAndEmail,
    createLimiter(app, 'loginPerIp', clientKey),
    createLimiter(app, 'loginPerNetwork', networkKey),
    createLimiter(app, 'loginPerEmail', emailKey),
  ];

  registerRecoveryRoutes(app, {
    orm: db.orm,
    sessions,
    mails,
    mailLimiters,
    // Quem falhou até ser bloqueado e recuperou a conta tem de poder entrar logo.
    async forgetFailedLogins(request, email) {
      const asLogin = Object.assign(Object.create(request) as FastifyRequest, { body: { email } });
      await loginPerNetworkAndEmail.clear(asLogin);
    },
  });

  app.post(
    '/auth/register',
    {
      schema: {
        tags: ['auth'],
        summary: 'Criar uma conta com e-mail e palavra-passe',
        body: RegisterRequestSchema,
        response: {
          202: RegisterResponseSchema,
          400: ApiErrorBodySchema,
          403: ApiErrorBodySchema,
          429: ApiErrorBodySchema,
        },
      },
    },
    async (request, reply) => {
      await consumeAll(registerLimiters, request);
      const { email, password, displayName } = request.body;
      // O hash calcula-se sempre, para o tempo de resposta não depender de a conta existir.
      const passwordHash = await hashPassword(password);
      await db.orm
        .insert(users)
        .values({ email, displayName, passwordHash })
        .onConflictDoNothing({ target: users.email });
      mails.registration(email);
      void reply.status(202);
      return { status: 'verification_pending' } satisfies RegisterResponse;
    },
  );

  app.post(
    '/auth/login',
    {
      schema: {
        tags: ['auth'],
        summary: 'Iniciar sessão com e-mail e palavra-passe',
        body: LoginRequestSchema,
        response: {
          200: CurrentUserResponseSchema,
          400: ApiErrorBodySchema,
          401: ApiErrorBodySchema,
          403: ApiErrorBodySchema,
          429: ApiErrorBodySchema,
        },
      },
    },
    async (request, reply) => {
      // Conta antes de verificar e devolve em caso de sucesso: tentativas simultâneas não escapam.
      await consumeAll([...failedLoginLimiters, loginTotalPerIp], request);

      const { email, password } = request.body;
      const [user] = await db.orm.select().from(users).where(eq(users.email, email));
      const passwordMatches = await verifyPassword(user?.passwordHash, password);
      if (user === undefined || !passwordMatches || user.emailVerifiedAt === null) {
        throw invalidCredentials();
      }
      for (const limiter of failedLoginLimiters) await limiter.refund(request);

      await loginSuccessPerEmail.consume(request);
      // Falso se a palavra-passe mudou ou a conta foi apagada desde a leitura acima.
      if (!(await sessions.start(request, reply, user))) throw invalidCredentials();
      return toCurrentUser(user);
    },
  );
}
