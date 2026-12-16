import { z } from 'zod';

/**
 * Lista ordenada de todos os papéis de utilizador (MASTER_PLAN, ponto 4.7).
 *
 * - `guest`: sessão efémera de convidado, sem histórico nem rankings;
 * - `player`: jogador registado;
 * - `moderator`: modera fotografias e desfocagem (organização ou plataforma);
 * - `organizer`: gere mapas, fotografias e desafios de um clube;
 * - `org_admin`: gere membros e papéis de um clube;
 * - `platform_admin`: administração global da plataforma.
 *
 * A ordem é apenas de apresentação; não define hierarquia nem permissões. As
 * regras de autorização pertencem à política central (tarefa AUT-05).
 */
export const USER_ROLES = [
  'guest',
  'player',
  'moderator',
  'organizer',
  'org_admin',
  'platform_admin',
] as const;

/** Esquema de um papel de utilizador; aceita apenas os valores de {@link USER_ROLES}. */
export const UserRoleSchema = z.enum(USER_ROLES);

/** Papel de utilizador, inferido de {@link UserRoleSchema}. */
export type UserRole = z.infer<typeof UserRoleSchema>;

/** Indica se um valor arbitrário é um {@link UserRole} válido. */
export function isUserRole(value: unknown): value is UserRole {
  return UserRoleSchema.safeParse(value).success;
}
