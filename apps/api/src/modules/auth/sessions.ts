import { createHash, randomBytes } from 'node:crypto';
import type { CookieSerializeOptions } from '@fastify/cookie';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { and, desc, eq, gt, isNull, lt, notInArray, sql } from 'drizzle-orm';
import type { AppConfig } from '../../config';
import type { OrmClient } from '../../db';
import { sessions, users } from '../../db/schema';

/** Duração de uma sessão de conta, contada do login e sem renovação: 30 dias, em segundos. */
export const SESSION_TTL_SECONDS = 30 * 24 * 3_600;

/** Sessões simultâneas por conta; ao iniciar outra, terminam as mais antigas. */
export const MAX_SESSIONS_PER_USER = 20;

const DAY_MS = 24 * 3_600_000;

/** Linha da conta. */
export type UserRow = typeof users.$inferSelect;

/** Hash guardado na base de dados. O token tem 256 bits aleatórios, por isso um SHA-256 simples basta. */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Nome e atributos do cookie de sessão. Com HTTPS usa o prefixo `__Host-`: o navegador só o aceita
 * com `Secure`, sem `Domain` e com `Path=/`, e um subdomínio não o pode substituir. Só é
 * possível servir a aplicação em HTTP fora de produção (ver `loadConfig`).
 */
export function sessionCookie(appOrigin: string): {
  readonly name: string;
  readonly options: CookieSerializeOptions;
} {
  const secure = appOrigin.startsWith('https:');
  return {
    name: secure ? '__Host-og_session' : 'og_session',
    options: { httpOnly: true, secure, sameSite: 'lax', path: '/' },
  };
}

/** Operações sobre a sessão do pedido. */
export interface SessionManager {
  /**
   * Inicia uma sessão com um token novo e termina a que o pedido trouxer (rotação): um token
   * conhecido antes do login nunca passa a dar acesso à conta.
   *
   * @param user Conta tal como foi lida ao verificar as credenciais.
   * @returns `false`, sem iniciar sessão, se entretanto a palavra-passe mudou ou a conta foi apagada.
   */
  start(
    request: FastifyRequest,
    reply: FastifyReply,
    user: Pick<UserRow, 'id' | 'passwordHash'>,
  ): Promise<boolean>;
  /** Conta com sessão válida neste pedido; `undefined` sem sessão, com sessão expirada ou de convidado. */
  currentUser(request: FastifyRequest): Promise<UserRow | undefined>;
  /** Termina a sessão do pedido, se existir, e apaga o cookie. */
  end(request: FastifyRequest, reply: FastifyReply): Promise<void>;
}

/** Cria o gestor de sessões guardadas em PostgreSQL. */
export function createSessionManager(
  orm: OrmClient,
  config: Pick<AppConfig, 'appOrigin'>,
): SessionManager {
  const cookie = sessionCookie(config.appOrigin);

  /** Regista a utilização da conta, no máximo uma vez por dia, sem a dar como editada (`updated_at`). */
  const touch = async (userId: string): Promise<void> => {
    await orm
      .update(users)
      .set({ lastActiveAt: sql`now()`, updatedAt: sql`${users.updatedAt}` })
      .where(and(eq(users.id, userId), lt(users.lastActiveAt, sql`now() - interval '1 day'`)));
  };

  const requestTokenHash = (request: FastifyRequest): string | undefined => {
    const token = request.cookies[cookie.name];
    return token === undefined || token === '' ? undefined : hashToken(token);
  };

  return {
    async start(request, reply, user) {
      const token = randomBytes(32).toString('base64url');
      const previous = requestTokenHash(request);
      const started = await orm.transaction(async (tx) => {
        // Bloqueia a conta: uma mudança de palavra-passe ou um apagamento em simultâneo ou já terminou (e
        // a condição falha) ou espera por esta sessão e apaga-a.
        const [current] = await tx
          .select({ id: users.id })
          .from(users)
          .where(
            and(
              eq(users.id, user.id),
              isNull(users.deletedAt),
              sql`${users.passwordHash} is not distinct from ${user.passwordHash}`,
            ),
          )
          .for('update');
        if (current === undefined) return false;

        if (previous !== undefined) {
          await tx.delete(sessions).where(eq(sessions.tokenHash, previous));
        }
        const newest = tx
          .select({ id: sessions.id })
          .from(sessions)
          .where(and(eq(sessions.userId, user.id), gt(sessions.expiresAt, sql`now()`)))
          .orderBy(desc(sessions.createdAt))
          .limit(MAX_SESSIONS_PER_USER - 1);
        await tx
          .delete(sessions)
          .where(and(eq(sessions.userId, user.id), notInArray(sessions.id, newest)));
        await tx.insert(sessions).values({
          tokenHash: hashToken(token),
          userId: user.id,
          // Relógio da base de dados, o mesmo que decide se a sessão expirou.
          expiresAt: sql`now() + make_interval(secs => ${SESSION_TTL_SECONDS})`,
        });
        return true;
      });
      if (!started) return false;
      await touch(user.id);
      void reply.setCookie(cookie.name, token, { ...cookie.options, maxAge: SESSION_TTL_SECONDS });
      return true;
    },

    async currentUser(request) {
      const tokenHash = requestTokenHash(request);
      if (tokenHash === undefined) return undefined;
      const [row] = await orm
        .select({ user: users })
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.userId))
        .where(
          and(
            eq(sessions.tokenHash, tokenHash),
            gt(sessions.expiresAt, sql`now()`),
            isNull(users.deletedAt),
          ),
        );
      if (row === undefined) return undefined;
      if (Date.now() - row.user.lastActiveAt.getTime() > DAY_MS) await touch(row.user.id);
      return row.user;
    },

    async end(request, reply) {
      const tokenHash = requestTokenHash(request);
      if (tokenHash !== undefined) {
        await orm.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
      }
      void reply.clearCookie(cookie.name, cookie.options);
    },
  };
}
