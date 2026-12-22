import type { FastifyRequest } from 'fastify';
import {
  ApiErrorBodySchema,
  CurrentUserResponseSchema,
  PasswordResetConfirmSchema,
  PasswordResetRequestSchema,
  PasswordResetResponseSchema,
  VerifyEmailRequestSchema,
  type PasswordResetResponse,
  type ValidationErrorDetails,
} from '@origuesser/shared';
import { and, eq, isNull, sql, TransactionRollbackError } from 'drizzle-orm';
import { z } from 'zod';
import type { AppConfig } from '../../config';
import type { OrmClient } from '../../db';
import { authTokens, sessions as sessionsTable, users } from '../../db/schema';
import { ApiHttpError } from '../../errors';
import type { BackgroundTasks } from '../../infra/background';
import type { Mailer } from '../../infra/mail';
import type { App } from '../../app';
import { toCurrentUser } from './current-user';
import { hashPassword, verifyPassword } from './password';
import { clientKey, consumeAll, createLimiter, networkKey, type Limiter } from './rate-limits';
import type { SessionManager } from './sessions';
import { consumeToken, findTokenUser, issueToken } from './tokens';

/** Validade da confirmação de e-mail: 24 horas. */
export const VERIFICATION_TTL_SECONDS = 24 * 3_600;
/** Validade da recuperação de palavra-passe: 30 minutos. */
export const PASSWORD_RESET_TTL_SECONDS = 30 * 60;

/**
 * Páginas da aplicação web para onde os e-mails apontam. O token segue no fragmento (`#`), que o navegador não
 * envia ao servidor: não fica em registos nem no cabeçalho `Referer`. A página lê-o e envia-o num `POST`, por
 * isso um programa que abra a ligação para a analisar não gasta o token.
 */
export const WEB_PATHS = {
  login: '/entrar',
  verifyEmail: '/confirmar-email',
  requestPasswordReset: '/recuperar-palavra-passe',
  resetPassword: '/nova-palavra-passe',
} as const;

/** Envio dos e-mails da conta, sempre depois da resposta: o tempo desta não revela se a conta existe. */
export interface AccountMails {
  /** Depois de um registo: confirmação, ou aviso a quem já tem conta confirmada. */
  registration(email: string): void;
  passwordReset(email: string): void;
  passwordChanged(email: string): void;
}

/** Cria o envio dos e-mails da conta. */
export function createAccountMails(options: {
  readonly orm: OrmClient;
  readonly mailer: Mailer;
  readonly background: BackgroundTasks;
  readonly config: Pick<AppConfig, 'appOrigin'>;
}): AccountMails {
  const { orm, mailer, background, config } = options;
  const link = (path: string, token?: string): string =>
    `${config.appOrigin}${path}${token === undefined ? '' : `#token=${token}`}`;
  const findAccount = async (email: string) => {
    const [user] = await orm.select().from(users).where(eq(users.email, email));
    // Envia para o endereço registado, e não para a grafia do pedido.
    return user?.email == null ? undefined : { ...user, email: user.email };
  };

  return {
    registration(email) {
      background.run('registration mail', async () => {
        const user = await findAccount(email);
        if (user === undefined) return;
        if (user.emailVerifiedAt !== null) {
          await mailer.send('account_exists', user.email, {
            loginUrl: link(WEB_PATHS.login),
            resetUrl: link(WEB_PATHS.requestPasswordReset),
          });
          return;
        }
        const token = await issueToken(orm, {
          purpose: 'email_verification',
          user,
          ttlSeconds: VERIFICATION_TTL_SECONDS,
        });
        await mailer.send('verify_email', user.email, {
          url: link(WEB_PATHS.verifyEmail, token),
          validHours: VERIFICATION_TTL_SECONDS / 3_600,
        });
      });
    },
    passwordReset(email) {
      background.run('password reset mail', async () => {
        const user = await findAccount(email);
        if (user === undefined) return;
        const token = await issueToken(orm, {
          purpose: 'password_reset',
          user,
          ttlSeconds: PASSWORD_RESET_TTL_SECONDS,
        });
        await mailer.send('password_reset', user.email, {
          url: link(WEB_PATHS.resetPassword, token),
          validMinutes: PASSWORD_RESET_TTL_SECONDS / 60,
        });
      });
    },
    passwordChanged(email) {
      background.run('password changed mail', () =>
        mailer.send('password_changed', email, { resetUrl: link(WEB_PATHS.requestPasswordReset) }),
      );
    },
  };
}

/** Limites de e-mails por destinatário, partilhados pelo registo e pela recuperação. */
export function createMailLimiters(
  app: App,
  emailKey: (request: FastifyRequest) => string,
): readonly Limiter[] {
  // Os subendereços (`nome+etiqueta@`) vão parar à mesma caixa de correio.
  const mailbox = (request: FastifyRequest) => emailKey(request).replace(/\+[^@]*(?=@)/, '');
  return [
    createLimiter(
      app,
      'mailPerNetworkAndEmail',
      (request) => `${networkKey(request)}|${mailbox(request)}`,
    ),
    createLimiter(app, 'mailPerEmail', mailbox),
  ];
}

function invalidToken(): ApiHttpError {
  return new ApiHttpError('not_found', 'Invalid, expired or already used token.');
}

/**
 * Confirmação de e-mail e recuperação da palavra-passe (AUT-02).
 *
 * Confirmar o e-mail exige também a palavra-passe do registo. Sem isso, alguém podia registar o e-mail
 * de outra pessoa com uma palavra-passe sua e esperar que ela abrisse a ligação. Quem receber uma confirmação de
 * uma conta que não criou, ou não souber a palavra-passe, usa a recuperação: substitui a palavra-passe e confirma o e-mail.
 */
export function registerRecoveryRoutes(
  app: App,
  options: {
    readonly orm: OrmClient;
    readonly sessions: SessionManager;
    readonly mails: AccountMails;
    readonly mailLimiters: readonly Limiter[];
    /** Apaga as tentativas de login falhadas desta rede nesta conta. */
    readonly forgetFailedLogins: (request: FastifyRequest, email: string) => Promise<void>;
  },
): void {
  const { orm, sessions, mails, mailLimiters, forgetFailedLogins } = options;
  const tokenLimiters = [
    createLimiter(app, 'tokenPerIp', clientKey),
    createLimiter(app, 'tokenPerNetwork', networkKey),
  ];

  app.post(
    '/auth/verify-email',
    {
      schema: {
        tags: ['auth'],
        summary: 'Confirmar o e-mail com o token recebido e a palavra-passe, e iniciar sessão',
        body: VerifyEmailRequestSchema,
        response: {
          200: CurrentUserResponseSchema,
          400: ApiErrorBodySchema,
          401: ApiErrorBodySchema,
          403: ApiErrorBodySchema,
          404: ApiErrorBodySchema,
          429: ApiErrorBodySchema,
        },
      },
    },
    async (request, reply) => {
      await consumeAll(tokenLimiters, request);
      const { token, password } = request.body;
      const user = await findTokenUser(orm, 'email_verification', token);
      if (user === undefined) throw invalidToken();
      // Quem tem o token já provou que lê este e-mail: aqui pode saber-se que a palavra-passe está errada.
      if (!(await verifyPassword(user.passwordHash, password))) {
        throw new ApiHttpError('unauthorized', 'Wrong password.');
      }
      const verified = await orm.transaction(async (tx) => {
        // Bloqueia a conta antes do token, pela mesma ordem da recuperação: ao contrário, haveria deadlocks.
        await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for('update');
        if (!(await consumeToken(tx, 'email_verification', token))) return false;
        await tx
          .update(users)
          .set({ emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())` })
          .where(and(eq(users.id, user.id), isNull(users.deletedAt)));
        return true;
      });
      if (!verified || !(await sessions.start(request, reply, user))) throw invalidToken();
      return toCurrentUser(user);
    },
  );

  app.post(
    '/auth/password-reset/request',
    {
      schema: {
        tags: ['auth'],
        summary: 'Pedir por e-mail uma ligação para definir uma nova palavra-passe',
        body: PasswordResetRequestSchema,
        response: {
          202: PasswordResetResponseSchema,
          400: ApiErrorBodySchema,
          403: ApiErrorBodySchema,
          429: ApiErrorBodySchema,
        },
      },
    },
    async (request, reply) => {
      await consumeAll([...tokenLimiters, ...mailLimiters], request);
      mails.passwordReset(request.body.email);
      void reply.status(202);
      return { status: 'email_requested' } satisfies PasswordResetResponse;
    },
  );

  app.post(
    '/auth/password-reset/confirm',
    {
      schema: {
        tags: ['auth'],
        summary: 'Definir uma nova palavra-passe com o token recebido; termina todas as sessões',
        body: PasswordResetConfirmSchema,
        response: {
          204: z.null(),
          400: ApiErrorBodySchema,
          403: ApiErrorBodySchema,
          404: ApiErrorBodySchema,
          429: ApiErrorBodySchema,
        },
      },
    },
    async (request, reply) => {
      await consumeAll(tokenLimiters, request);
      const { token, password } = request.body;
      const user = await findTokenUser(orm, 'password_reset', token);
      if (user?.email == null) throw invalidToken();
      const { email } = user;
      if (password.toLowerCase() === email.toLowerCase()) {
        throw new ApiHttpError('validation_error', 'Invalid password.', {
          issues: [
            { path: ['password'], code: 'custom', message: 'Must be different from the e-mail.' },
          ],
        } satisfies ValidationErrorDetails);
      }
      const passwordHash = await hashPassword(password);

      const changed = await orm
        .transaction(async (tx) => {
          // Bloqueia primeiro a conta, pela mesma ordem do início de sessão.
          const updated = await tx
            .update(users)
            .set({
              passwordHash,
              emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())`,
              // Numa conta por confirmar, o nome pode ter sido escolhido por outra pessoa.
              displayName: sql`case when ${users.emailVerifiedAt} is null then null else ${users.displayName} end`,
            })
            .where(and(eq(users.id, user.id), eq(users.email, email), isNull(users.deletedAt)))
            .returning({ id: users.id });
          if (updated.length === 0 || !(await consumeToken(tx, 'password_reset', token))) {
            tx.rollback();
          }
          await tx.delete(sessionsTable).where(eq(sessionsTable.userId, user.id));
          // Invalida também as outras ligações já enviadas por e-mail para esta conta.
          await tx
            .delete(authTokens)
            .where(and(eq(authTokens.userId, user.id), isNull(authTokens.consumedAt)));
          return true;
        })
        .catch((error: unknown) => {
          if (error instanceof TransactionRollbackError) return false;
          throw error;
        });
      if (!changed) throw invalidToken();

      await sessions.end(request, reply);
      await forgetFailedLogins(request, email);
      mails.passwordChanged(email);
      return reply.status(204).send(null);
    },
  );
}
