import { describe, expect, it } from 'vitest';
import { eq, sql } from 'drizzle-orm';
import {
  authTokens,
  memberships,
  organizations,
  platformRoles,
  sessions,
  users,
} from '../../src/db/schema';
import {
  authTokenFactory,
  fakeTokenHash,
  organizationFactory,
  sessionFactory,
  userFactory,
  useTestDatabase,
} from '../support';

const UNIQUE_VIOLATION = '23505';
const CHECK_VIOLATION = '23514';
const NOT_NULL_VIOLATION = '23502';

/** Espera que a escrita falhe com o SQLSTATE e, se indicada, a restrição dados. */
async function expectViolation(
  write: PromiseLike<unknown>,
  code: string,
  constraint?: string,
): Promise<void> {
  const failure = await Promise.resolve(write).then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(failure, 'the write should have been rejected').toBeInstanceOf(Error);
  const cause = (failure as Error).cause as { code?: string; constraint?: string };
  expect(cause.code).toBe(code);
  if (constraint !== undefined) expect(cause.constraint).toBe(constraint);
}

describe('core schema (BD-01)', () => {
  const getDatabase = useTestDatabase();
  const orm = () => getDatabase().database.orm;

  describe('users', () => {
    it('rejects the same e-mail in different case', async () => {
      await userFactory.create(getDatabase(), { email: 'Ana@Example.test' });

      await expectViolation(
        userFactory.create(getDatabase(), { email: 'ana@example.TEST' }),
        UNIQUE_VIOLATION,
        'users_email_unique',
      );
    });

    it('finds an account by e-mail ignoring case and keeps the original spelling', async () => {
      const user = await userFactory.create(getDatabase(), { email: 'Rui@Example.test' });

      const found = await orm().select().from(users).where(eq(users.email, 'RUI@example.test'));

      expect(found).toEqual([user]);
      expect(user.email).toBe('Rui@Example.test');
    });

    it.each(['', ' ana@example.test', 'ana@example.test ', 'ana'])(
      'rejects %j as an e-mail',
      async (email) => {
        await expectViolation(
          userFactory.create(getDatabase(), { email }),
          CHECK_VIOLATION,
          'users_email_format',
        );
        await expectViolation(
          authTokenFactory.create(getDatabase(), { email }),
          CHECK_VIOLATION,
          'auth_tokens_email_format',
        );
      },
    );

    it('requires an e-mail while the account is active', async () => {
      await expectViolation(
        userFactory.create(getDatabase(), { email: null }),
        CHECK_VIOLATION,
        'users_active_or_anonymized',
      );
    });

    it.each([
      ['e-mail', { email: 'left@example.test' }],
      ['name', { displayName: 'Left behind' }],
      ['password hash', { passwordHash: 'left-behind' }],
      ['e-mail confirmation', { emailVerifiedAt: new Date() }],
    ])('does not let a deleted account keep its %s', async (_label, leftover) => {
      await expectViolation(
        userFactory.create(getDatabase(), {
          email: null,
          displayName: null,
          deletedAt: new Date(),
          ...leftover,
        }),
        CHECK_VIOLATION,
        'users_active_or_anonymized',
      );
    });

    it('accepts several anonymized accounts and frees their e-mail', async () => {
      const first = await userFactory.create(getDatabase(), { email: 'gone@example.test' });
      const second = await userFactory.create(getDatabase());
      const anonymized = { email: null, displayName: null, deletedAt: new Date() };
      await orm().update(users).set(anonymized).where(eq(users.id, first.id));
      await orm().update(users).set(anonymized).where(eq(users.id, second.id));

      const again = await userFactory.create(getDatabase(), { email: 'gone@example.test' });

      expect(again.id).not.toBe(first.id);
    });

    it('updates updated_at when the row changes', async () => {
      const past = new Date('2020-01-01T00:00:00Z');
      const user = await userFactory.create(getDatabase(), { updatedAt: past });

      const [changed] = await orm()
        .update(users)
        .set({ displayName: 'New name' })
        .where(eq(users.id, user.id))
        .returning();

      expect(changed?.updatedAt.getTime()).toBeGreaterThan(past.getTime());
    });
  });

  describe('tokens are stored only as hashes', () => {
    const rawToken = 'q3VxT0t1bWFfY2hhdmVfYWxlYXRvcmlhXzI1Nl9iaXRz';

    it('rejects a raw token in sessions and auth_tokens', async () => {
      await expectViolation(
        sessionFactory.create(getDatabase(), { tokenHash: rawToken }),
        CHECK_VIOLATION,
        'sessions_token_hash_sha256',
      );
      await expectViolation(
        authTokenFactory.create(getDatabase(), { tokenHash: rawToken }),
        CHECK_VIOLATION,
        'auth_tokens_token_hash_sha256',
      );
    });

    it('rejects a repeated hash', async () => {
      const tokenHash = fakeTokenHash();
      await sessionFactory.create(getDatabase(), { tokenHash });
      await authTokenFactory.create(getDatabase(), { tokenHash });

      await expectViolation(
        sessionFactory.create(getDatabase(), { tokenHash }),
        UNIQUE_VIOLATION,
        'sessions_token_hash_unique',
      );
      await expectViolation(
        authTokenFactory.create(getDatabase(), { tokenHash }),
        UNIQUE_VIOLATION,
        'auth_tokens_token_hash_unique',
      );
    });
  });

  it('requires sessions and tokens to expire after they are created', async () => {
    const expiresAt = new Date('2020-01-01T00:00:00Z');

    await expectViolation(
      sessionFactory.create(getDatabase(), { expiresAt }),
      CHECK_VIOLATION,
      'sessions_expires_after_creation',
    );
    await expectViolation(
      authTokenFactory.create(getDatabase(), { expiresAt }),
      CHECK_VIOLATION,
      'auth_tokens_expires_after_creation',
    );
  });

  it('allows a token without an account only for magic links', async () => {
    await expect(authTokenFactory.create(getDatabase())).resolves.toMatchObject({ userId: null });

    for (const purpose of ['email_verification', 'password_reset'] as const) {
      await expectViolation(
        authTokenFactory.create(getDatabase(), { purpose }),
        CHECK_VIOLATION,
        'auth_tokens_user_required',
      );
    }
  });

  it('keeps one role per member in each organization', async () => {
    const user = await userFactory.create(getDatabase());
    const [first, second] = [
      await organizationFactory.create(getDatabase()),
      await organizationFactory.create(getDatabase()),
    ];
    await orm()
      .insert(memberships)
      .values([
        { organizationId: first.id, userId: user.id, role: 'organizer' },
        { organizationId: second.id, userId: user.id, role: 'player' },
      ]);

    await expectViolation(
      orm()
        .insert(memberships)
        .values({ organizationId: first.id, userId: user.id, role: 'player' }),
      UNIQUE_VIOLATION,
      'memberships_pkey',
    );
  });

  it('does not accept platform-only roles in an organization, nor the reverse', async () => {
    const user = await userFactory.create(getDatabase());
    const club = await organizationFactory.create(getDatabase());
    const INVALID_ENUM_VALUE = '22P02';

    await expectViolation(
      orm().execute(
        sql`insert into memberships (organization_id, user_id, role) values (${club.id}, ${user.id}, 'platform_admin')`,
      ),
      INVALID_ENUM_VALUE,
    );
    await expectViolation(
      orm().execute(
        sql`insert into platform_roles (user_id, role) values (${user.id}, 'org_admin')`,
      ),
      INVALID_ENUM_VALUE,
    );
  });

  it('requires an explicit role in a membership', async () => {
    const user = await userFactory.create(getDatabase());
    const club = await organizationFactory.create(getDatabase());

    await expectViolation(
      orm().execute(
        sql`insert into memberships (organization_id, user_id) values (${club.id}, ${user.id})`,
      ),
      NOT_NULL_VIOLATION,
    );
  });

  it('deleting an account removes its sessions, tokens and roles, and nothing else', async () => {
    const [leaving, staying] = [
      await userFactory.create(getDatabase()),
      await userFactory.create(getDatabase()),
    ];
    const club = await organizationFactory.create(getDatabase());
    for (const { id: userId } of [leaving, staying]) {
      await sessionFactory.create(getDatabase(), { userId });
      await authTokenFactory.create(getDatabase(), { userId, purpose: 'password_reset' });
      await orm().insert(memberships).values({ organizationId: club.id, userId, role: 'player' });
      await orm().insert(platformRoles).values({ userId, role: 'moderator' });
    }

    const tables = [sessions, authTokens, memberships, platformRoles];
    const countAll = () => Promise.all(tables.map((table) => orm().$count(table)));
    const before = await countAll();

    await orm().delete(users).where(eq(users.id, leaving.id));

    // O total desce uma linha em cada tabela: a linha desapareceu, não ficou só sem conta
    // (uma sessão sem conta seria uma sessão de convidado válida).
    expect(await countAll()).toEqual(before.map((total) => total - 1));

    for (const table of tables) {
      expect(await orm().$count(table, eq(table.userId, staying.id))).toBe(1);
    }
    const clubs = await orm().execute(sql`select 1 from organizations where id = ${club.id}`);
    expect(clubs.rows).toHaveLength(1);
  });

  it('deleting an organization removes its memberships and keeps the accounts', async () => {
    const user = await userFactory.create(getDatabase());
    const club = await organizationFactory.create(getDatabase());
    await orm()
      .insert(memberships)
      .values({ organizationId: club.id, userId: user.id, role: 'org_admin' });

    await orm().delete(organizations).where(eq(organizations.id, club.id));

    expect(await orm().$count(memberships, eq(memberships.userId, user.id))).toBe(0);
    expect(await orm().$count(users, eq(users.id, user.id))).toBe(1);
  });

  it('indexes every foreign key and the columns used by the cleanup jobs', async () => {
    const result = await orm().execute<{ column: string }>(
      sql`select distinct c.relname || '.' || a.attname as "column"
          from pg_index i
          join pg_class c on c.oid = i.indrelid
          join pg_attribute a on a.attrelid = c.oid and a.attnum = i.indkey[0]
          where c.relnamespace = 'public'::regnamespace`,
    );
    const leading = result.rows.map((row) => row.column);

    expect(leading).toEqual(
      expect.arrayContaining([
        'users.email',
        'sessions.token_hash',
        'sessions.user_id',
        'sessions.expires_at',
        'auth_tokens.token_hash',
        'auth_tokens.user_id',
        'auth_tokens.email',
        'auth_tokens.expires_at',
        'memberships.organization_id',
        'memberships.user_id',
        'platform_roles.user_id',
      ]),
    );
  });
});
