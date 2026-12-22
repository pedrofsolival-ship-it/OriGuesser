import type { CookieSerializeOptions } from '@fastify/cookie';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { and, desc, eq, gt, inArray, isNull, lt, notInArray, sql } from 'drizzle-orm';
import type { AppConfig } from '../../config';
import type { OrmClient } from '../../db';
import { games, sessions, users } from '../../db/schema';
import { generateToken, hashToken } from './tokens';

/** Duração de uma sessão de conta, contada do login e sem renovação: 30 dias, em segundos. */
export const SESSION_TTL_SECONDS = 30 * 24 * 3_600;

/** Sessões simultâneas por conta; ao iniciar outra, terminam as mais antigas. */
export const MAX_SESSIONS_PER_USER = 20;

/** Partidas de convidado apagadas em cada instrução da limpeza. */
export const CLEANUP_BATCH_SIZE = 1_000;

const DAY_MS = 24 * 3_600_000;

/** Linha da conta. */
export type UserRow = typeof users.$inferSelect;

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

/** Quem joga: uma conta ou uma sessão de convidado. */
export type Player = { readonly userId: string } | { readonly guestSessionId: string };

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
  /**
   * Quem joga neste pedido: uma conta ou um convidado; `undefined` sem sessão válida. Uma partida pertence à
   * sessão do convidado e desaparece com ela.
   */
  currentPlayer(request: FastifyRequest): Promise<Player | undefined>;
  /** Inicia uma sessão de convidado, sem qualquer dado pessoal. */
  startGuest(reply: FastifyReply): Promise<void>;
  /** Apaga as sessões expiradas e, com as de convidado, as suas partidas. */
  deleteExpired(): Promise<void>;
  /** Termina a sessão do pedido, se existir, e apaga o cookie. */
  end(request: FastifyRequest, reply: FastifyReply): Promise<void>;
}

/** Cria o gestor de sessões guardadas em PostgreSQL. */
export function createSessionManager(
  orm: OrmClient,
  config: Pick<AppConfig, 'appOrigin' | 'guestSessionTtlSeconds'>,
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

  // Só uma limpeza de cada vez: várias em simultâneo esperariam umas pelas outras e esgotariam as ligações.
  let cleanup: Promise<void> | undefined;
  const deleteExpiredInBatches = async (): Promise<void> => {
    // As partidas primeiro e em lotes: uma só sessão pode ter milhares, demasiadas para uma única instrução.
    for (;;) {
      const expired = orm
        .select({ id: games.id })
        .from(games)
        .innerJoin(sessions, eq(sessions.id, games.guestSessionId))
        .where(lt(sessions.expiresAt, sql`now()`))
        .limit(CLEANUP_BATCH_SIZE);
      const { rowCount } = await orm.delete(games).where(inArray(games.id, expired));
      if ((rowCount ?? 0) < CLEANUP_BATCH_SIZE) break;
    }
    await orm.delete(sessions).where(lt(sessions.expiresAt, sql`now()`));
  };

  return {
    async start(request, reply, user) {
      const token = generateToken();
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

    async currentPlayer(request) {
      const tokenHash = requestTokenHash(request);
      if (tokenHash === undefined) return undefined;
      const [row] = await orm
        .select({ sessionId: sessions.id, userId: sessions.userId })
        .from(sessions)
        .leftJoin(users, eq(users.id, sessions.userId))
        .where(
          and(
            eq(sessions.tokenHash, tokenHash),
            gt(sessions.expiresAt, sql`now()`),
            isNull(users.deletedAt),
          ),
        );
      if (row === undefined) return undefined;
      return row.userId === null ? { guestSessionId: row.sessionId } : { userId: row.userId };
    },

    async startGuest(reply) {
      const token = generateToken();
      const maxAge = config.guestSessionTtlSeconds;
      await orm.insert(sessions).values({
        tokenHash: hashToken(token),
        expiresAt: sql`now() + make_interval(secs => ${maxAge})`,
      });
      void reply.setCookie(cookie.name, token, { ...cookie.options, maxAge });
    },

    deleteExpired() {
      cleanup ??= deleteExpiredInBatches().finally(() => {
        cleanup = undefined;
      });
      return cleanup;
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
