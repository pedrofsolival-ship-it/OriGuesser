import type { UserRole } from '@origuesser/shared';
import { sql, type SQL } from 'drizzle-orm';
import {
  check,
  customType,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';

/**
 * Esquema do núcleo (BD-01): contas, sessões, tokens de autenticação, clubes e papéis.
 *
 * Apagamento de conta (RGPD): o esquema permite as duas formas, e a AUT-06 escolhe quando usar cada uma.
 * - Apagar a linha de `users`: as chaves estrangeiras deste ficheiro são todas `ON DELETE CASCADE`,
 *   porque sessões, tokens e papéis não têm sentido sem a conta.
 * - Anonimizar a linha (`deleted_at` preenchido): mantém o identificador para as partidas e os
 *   rankings; a restrição `users_active_or_anonymized` garante que não sobra nenhum dado pessoal em `users`.
 *   Neste caso não há cascata: quem anonimiza tem de apagar as sessões, os tokens e os papéis.
 *   Os tokens guardam o e-mail de destino, por isso apagam-se também pelo e-mail.
 */

/** Texto sem distinção de maiúsculas (extensão `citext`), que conserva a grafia original. */
const citext = customType<{ data: string }>({
  dataType() {
    return 'citext';
  },
});

const instant = () => timestamp({ withTimezone: true, mode: 'date' });
const createdAt = () => instant().notNull().defaultNow();
const updatedAt = () =>
  instant()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/** SHA-256 em hexadecimal: um token em claro (base64url) nunca cumpre esta forma. */
const isSha256Hex = (column: AnyPgColumn): SQL => sql`${column} ~ '^[0-9a-f]{64}$'`;

/** Um endereço sem espaços e com `@`: impede que ` ana@x.pt` e `ana@x.pt` sejam contas diferentes. */
const isTrimmedEmail = (column: AnyPgColumn): SQL =>
  sql`${column} ~ '^[^[:space:]]+@[^[:space:]]+$'`;

/**
 * Papéis possíveis num clube (MASTER_PLAN, ponto 4.7). `player` é o membro sem funções de gestão.
 * `guest` e `platform_admin` não existem ao nível do clube.
 */
export const organizationRole = pgEnum('organization_role', [
  'player',
  'moderator',
  'organizer',
  'org_admin',
] as const satisfies readonly UserRole[]);

/** Papéis atribuídos na plataforma. Qualquer conta é `player` sem precisar de registo. */
export const platformRole = pgEnum('platform_role', [
  'moderator',
  'platform_admin',
] as const satisfies readonly UserRole[]);

/** Finalidade de um token de autenticação enviado por e-mail. */
export const authTokenPurpose = pgEnum('auth_token_purpose', [
  'email_verification',
  'password_reset',
  'magic_link',
]);

/** Contas registadas. Os convidados não têm conta (ver `sessions`). */
export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Nulo só numa conta anonimizada. */
    email: citext().unique(),
    emailVerifiedAt: instant(),
    /** Hash argon2id (AUT-01). Nulo se a conta só usar a ligação mágica. */
    passwordHash: text(),
    /** Nulo enquanto não for escolhido (por exemplo, conta criada por ligação mágica). */
    displayName: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    /**
     * Última utilização com sessão iniciada, com a precisão de um dia (ver `modules/auth/sessions.ts`).
     * Serve para avisar e apagar contas inativas (P16, SEG-04).
     */
    lastActiveAt: instant().notNull().defaultNow(),
    /** Momento da anonimização da conta. */
    deletedAt: instant(),
  },
  (table) => [
    check('users_email_format', isTrimmedEmail(table.email)),
    check(
      'users_active_or_anonymized',
      sql`(${table.deletedAt} is null and ${table.email} is not null)
        or (${table.deletedAt} is not null and num_nonnulls(${table.email}, ${table.emailVerifiedAt}, ${table.passwordHash}, ${table.displayName}) = 0)`,
    ),
  ],
);

/** Sessões ativas. O cookie leva o token; aqui guarda-se só o hash. */
export const sessions = pgTable(
  'sessions',
  {
    id: uuid().primaryKey().defaultRandom(),
    tokenHash: text().notNull().unique('sessions_token_hash_unique'),
    /**
     * Conta da sessão; nulo numa sessão de convidado. É `CASCADE` e nunca `SET NULL`: apagar a
     * conta não pode transformar as suas sessões em sessões de convidado válidas.
     */
    userId: uuid().references(() => users.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
    expiresAt: instant().notNull(),
  },
  (table) => [
    index().on(table.userId),
    index().on(table.expiresAt),
    check('sessions_token_hash_sha256', isSha256Hex(table.tokenHash)),
    check('sessions_expires_after_creation', sql`${table.expiresAt} > ${table.createdAt}`),
  ],
);

/** Tokens de uso único enviados por e-mail: confirmação, recuperação e ligação mágica. */
export const authTokens = pgTable(
  'auth_tokens',
  {
    id: uuid().primaryKey().defaultRandom(),
    purpose: authTokenPurpose().notNull(),
    tokenHash: text().notNull().unique('auth_tokens_token_hash_unique'),
    /** Nulo só numa ligação mágica pedida para um e-mail ainda sem conta (AUT-03). */
    userId: uuid().references(() => users.id, { onDelete: 'cascade' }),
    /** Endereço para onde o token foi enviado (pode ser o novo e-mail, ainda por confirmar). */
    email: citext().notNull(),
    createdAt: createdAt(),
    expiresAt: instant().notNull(),
    /** Preenchido na primeira utilização; um token usado não volta a ser aceite. */
    consumedAt: instant(),
  },
  (table) => [
    index().on(table.userId),
    index().on(table.email, table.purpose),
    index().on(table.expiresAt),
    check('auth_tokens_email_format', isTrimmedEmail(table.email)),
    check('auth_tokens_token_hash_sha256', isSha256Hex(table.tokenHash)),
    check('auth_tokens_expires_after_creation', sql`${table.expiresAt} > ${table.createdAt}`),
    check(
      'auth_tokens_user_required',
      sql`${table.userId} is not null or ${table.purpose} = 'magic_link'`,
    ),
  ],
);

/** Clubes. O pedido de criação e a sua aprovação pertencem à ADM-07. */
export const organizations = pgTable('organizations', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Membros de cada clube, com um papel por clube. */
export const memberships = pgTable(
  'memberships',
  {
    organizationId: uuid()
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: organizationRole().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    primaryKey({ name: 'memberships_pkey', columns: [table.organizationId, table.userId] }),
    index().on(table.userId),
  ],
);

/** Papéis na plataforma, além de `player`. */
export const platformRoles = pgTable(
  'platform_roles',
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: platformRole().notNull(),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ name: 'platform_roles_pkey', columns: [table.userId, table.role] })],
);
