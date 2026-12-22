import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import type { OrmClient } from '../../db';
import { authTokens, users, type authTokenPurpose } from '../../db/schema';
import type { UserRow } from './sessions';

/** Finalidade de um token enviado por e-mail. */
export type TokenPurpose = (typeof authTokenPurpose.enumValues)[number];

/** Cliente Drizzle ou transação. */
export type Executor = Pick<OrmClient, 'select' | 'insert' | 'update' | 'delete'>;

/** Gera um token de 256 bits, em base64url. */
export function generateToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Hash guardado na base de dados. O token é aleatório, por isso um SHA-256 simples basta. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Cria um token para uma conta e devolve o valor a enviar por e-mail, que não fica guardado. */
export async function issueToken(
  db: Executor,
  options: {
    readonly purpose: TokenPurpose;
    readonly user: { readonly id: string; readonly email: string };
    readonly ttlSeconds: number;
  },
): Promise<string> {
  const token = generateToken();
  await db.insert(authTokens).values({
    purpose: options.purpose,
    tokenHash: hashToken(token),
    userId: options.user.id,
    email: options.user.email,
    expiresAt: sql`now() + make_interval(secs => ${options.ttlSeconds})`,
  });
  return token;
}

/** Condições de um token que ainda pode ser usado. */
const usable = (purpose: TokenPurpose, token: string) =>
  and(
    eq(authTokens.tokenHash, hashToken(token)),
    eq(authTokens.purpose, purpose),
    isNull(authTokens.consumedAt),
    gt(authTokens.expiresAt, sql`now()`),
  );

/**
 * Conta a que pertence um token válido, sem o gastar. O e-mail da conta tem de ser ainda aquele para
 * onde o token foi enviado.
 */
export async function findTokenUser(
  db: Executor,
  purpose: TokenPurpose,
  token: string,
): Promise<UserRow | undefined> {
  const [row] = await db
    .select({ user: users })
    .from(authTokens)
    .innerJoin(users, and(eq(users.id, authTokens.userId), eq(users.email, authTokens.email)))
    .where(and(usable(purpose, token), isNull(users.deletedAt)));
  return row?.user;
}

/** Gasta um token. Devolve `false` se já não for válido: de dois pedidos em simultâneo, só um o consegue. */
export async function consumeToken(
  db: Executor,
  purpose: TokenPurpose,
  token: string,
): Promise<boolean> {
  const consumed = await db
    .update(authTokens)
    .set({ consumedAt: sql`now()` })
    .where(usable(purpose, token))
    .returning({ id: authTokens.id });
  return consumed.length === 1;
}
