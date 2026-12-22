import { createHash, randomUUID } from 'node:crypto';
import { authTokens, organizations, sessions, users } from '../../src/db/schema';
import type { TestDatabase } from './database';
import { definePersistedFactory } from './factories';

const HOUR_MS = 3_600_000;

/** Hash SHA-256 (hexadecimal) de um token aleatório, no formato que a base de dados exige. */
export function fakeTokenHash(): string {
  return createHash('sha256').update(randomUUID()).digest('hex');
}

function only<Row>(rows: Row[]): Row {
  const [row] = rows;
  if (row === undefined) throw new Error('insert returned no row');
  return row;
}

/** Conta ativa com e-mail e nome. */
export const userFactory = definePersistedFactory<
  typeof users.$inferInsert,
  typeof users.$inferSelect
>(
  ({ sequence }) => ({
    email: `user${String(sequence)}@example.test`,
    displayName: `User ${String(sequence)}`,
  }),
  async (db: TestDatabase, values) =>
    only(await db.database.orm.insert(users).values(values).returning()),
);

/** Sessão de convidado (sem conta) válida durante uma hora; indicar `userId` para uma sessão de conta. */
export const sessionFactory = definePersistedFactory<
  typeof sessions.$inferInsert,
  typeof sessions.$inferSelect
>(
  () => ({ tokenHash: fakeTokenHash(), expiresAt: new Date(Date.now() + HOUR_MS) }),
  async (db: TestDatabase, values) =>
    only(await db.database.orm.insert(sessions).values(values).returning()),
);

/** Token de ligação mágica ainda sem conta associada. */
export const authTokenFactory = definePersistedFactory<
  typeof authTokens.$inferInsert,
  typeof authTokens.$inferSelect
>(
  ({ sequence }) => ({
    purpose: 'magic_link',
    email: `token${String(sequence)}@example.test`,
    tokenHash: fakeTokenHash(),
    expiresAt: new Date(Date.now() + HOUR_MS),
  }),
  async (db: TestDatabase, values) =>
    only(await db.database.orm.insert(authTokens).values(values).returning()),
);

/** Clube. */
export const organizationFactory = definePersistedFactory<
  typeof organizations.$inferInsert,
  typeof organizations.$inferSelect
>(
  ({ sequence }) => ({ name: `Club ${String(sequence)}` }),
  async (db: TestDatabase, values) =>
    only(await db.database.orm.insert(organizations).values(values).returning()),
);
