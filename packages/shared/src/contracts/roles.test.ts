import { describe, expect, expectTypeOf, it } from 'vitest';
import { isUserRole, USER_ROLES, UserRoleSchema } from './roles';
import type { UserRole } from './roles';

describe('UserRole', () => {
  it('lists the six roles of the master plan', () => {
    expect(USER_ROLES).toEqual([
      'guest',
      'player',
      'moderator',
      'organizer',
      'org_admin',
      'platform_admin',
    ]);
  });

  it.each(USER_ROLES)('accepts %s', (role) => {
    expect(UserRoleSchema.parse(role)).toBe(role);
    expect(isUserRole(role)).toBe(true);
  });

  it.each(['admin', 'Player', 'PLATFORM_ADMIN', '', ' guest', null, 1])('rejects %o', (value) => {
    expect(UserRoleSchema.safeParse(value).success).toBe(false);
    expect(isUserRole(value)).toBe(false);
  });

  it('infers a union of string literals', () => {
    expectTypeOf<UserRole>().not.toBeAny();
    expectTypeOf<UserRole>().toEqualTypeOf<
      'guest' | 'player' | 'moderator' | 'organizer' | 'org_admin' | 'platform_admin'
    >();
  });
});
