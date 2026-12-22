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
import type { ApiModule } from '..';
import { hashPassword, verifyPassword } from './password';
import { clientKey, createLimiter } from './rate-limits';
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
  const registerPerIp = createLimiter(app, 'registerPerIp', clientKey);
  const loginLimiters = [
    createLimiter(app, 'loginPerIp', clientKey),
    createLimiter(
      app,
      'loginPerIpAndEmail',
      (request) => `${clientKey(request)}|${emailKey(request)}`,
    ),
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
      await registerPerIp.consume(request);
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
      for (const limiter of loginLimiters) await limiter.consume(request);

      const { email, password } = request.body;
      const [user] = await db.orm.select().from(users).where(eq(users.email, email));
      const passwordMatches = await verifyPassword(user?.passwordHash, password);
      if (user === undefined || !passwordMatches || user.emailVerifiedAt === null) {
        throw new ApiHttpError('unauthorized', 'Invalid credentials or unverified e-mail.');
      }

      await sessions.start(request, reply, user.id);
      for (const limiter of loginLimiters) await limiter.refund(request);
      return toCurrentUser(user);
    },
  );

  app.post(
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
