import rateLimit from '@fastify/rate-limit';
import type { FastifyRequest } from 'fastify';
import {
  ApiErrorBodySchema,
  CurrentUserResponseSchema,
  LoginRequestSchema,
  RegisterRequestSchema,
  RegisterResponseSchema,
  UserIdSchema,
  type CurrentUserResponse,
  type LoginRequest,
  type RegisterResponse,
} from '@origuesser/shared';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { users } from '../../db/schema';
import { ApiHttpError } from '../../errors';
import type { ZodTypeProvider } from '../../plugins/zod';
import type { ApiModule } from '..';
import { hashPassword, verifyPassword } from './password';
import { clientKey, createLimiter, networkKey } from './rate-limits';
import { createSessionManager, type UserRow } from './sessions';

function toCurrentUser(user: UserRow): CurrentUserResponse {
  return {
    user: {
      id: UserIdSchema.parse(user.id),
      // Só uma conta anonimizada não tem e-mail, e essa nunca tem sessão.
      email: user.email ?? '',
      displayName: user.displayName,
    },
  };
}

/** Erro único de login: não distingue os motivos (ver {@link authModule}). */
function invalidCredentials(): ApiHttpError {
  return new ApiHttpError('unauthorized', 'Invalid credentials or unverified e-mail.');
}

/**
 * Autenticação com e-mail e palavra-passe (AUT-01): `/api/auth/register`, `/login`, `/logout` e `/me`.
 *
 * Nenhuma resposta revela se um e-mail tem conta:
 *
 * - o registo responde sempre o mesmo e não inicia sessão;
 * - o login recusa com o mesmo erro a conta inexistente, a palavra-passe errada e a conta por
 *   confirmar. Este último caso é necessário: se uma conta por confirmar pudesse entrar, bastava
 *   registar um e-mail alheio e tentar o login para saber se já existia.
 */
export const authModule: ApiModule = async (app, { db, config }) => {
  await app.register(rateLimit, { global: false });
  const sessions = createSessionManager(db.orm, config);

  // O corpo já foi validado quando estas chaves são calculadas (dentro do handler).
  const emailKey = (request: FastifyRequest): string =>
    (request.body as LoginRequest).email.toLowerCase();
  const registerLimiters = [
    createLimiter(app, 'registerPerIp', clientKey),
    createLimiter(app, 'registerPerNetwork', networkKey),
  ];
  const loginTotalPerIp = createLimiter(app, 'loginTotalPerIp', clientKey);
  const loginSuccessPerEmail = createLimiter(app, 'loginSuccessPerEmail', emailKey);
  // A ordem importa: ver `AUTH_RATE_LIMITS`.
  const failedLoginLimiters = [
    createLimiter(
      app,
      'loginPerNetworkAndEmail',
      (request) => `${networkKey(request)}|${emailKey(request)}`,
    ),
    createLimiter(app, 'loginPerIp', clientKey),
    createLimiter(app, 'loginPerNetwork', networkKey),
    createLimiter(app, 'loginPerEmail', emailKey),
  ];

  app.addHook('onRequest', (_request, reply, done) => {
    void reply.header('cache-control', 'no-store');
    done();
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
      for (const limiter of registerLimiters) await limiter.consume(request);
      const { email, password, displayName } = request.body;
      // O hash calcula-se sempre, para o tempo de resposta não depender de a conta existir.
      const passwordHash = await hashPassword(password);
      await db.orm
        .insert(users)
        .values({ email, displayName, passwordHash })
        .onConflictDoNothing({ target: users.email });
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
      for (const limiter of failedLoginLimiters) await limiter.consume(request);
      await loginTotalPerIp.consume(request);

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
