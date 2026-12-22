import { describe, expect, it } from 'vitest';
import { DisplayNameSchema, LoginRequestSchema, RegisterRequestSchema } from './auth';

const VALID = {
  email: 'Ana@Example.test',
  password: 'mapa bússola baliza',
  displayName: 'Ana',
};

describe('RegisterRequestSchema', () => {
  it('accepts a passphrase and keeps the e-mail spelling', () => {
    expect(RegisterRequestSchema.parse(VALID)).toEqual(VALID);
  });

  it.each([
    ['too short', 'curta123456'],
    ['too short in characters, although long in UTF-16 units', '🧭🌲🗻🏃🚩🥾🌧'],
    ['too long', 'abcdef'.repeat(22)],
    ['a repeated character', 'aaaaaaaaaaaaaaaa'],
    ['a repeated pattern', '121212121212'],
    ['the e-mail itself', 'ana@example.TEST'],
  ])('rejects a password that is %s, without echoing it', (_label, password) => {
    const result = RegisterRequestSchema.safeParse({ ...VALID, password });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['password']);
    expect(JSON.stringify(result.error?.issues)).not.toContain(password);
  });

  it('rejects unknown fields, such as a role', () => {
    expect(RegisterRequestSchema.safeParse({ ...VALID, role: 'platform_admin' }).success).toBe(
      false,
    );
  });
});

describe('DisplayNameSchema', () => {
  it('trims the name', () => {
    expect(DisplayNameSchema.parse('  Zé da Bússola ')).toBe('Zé da Bússola');
  });

  it.each(['', '   ', 'a'.repeat(51), 'a\nb', 'a\u202Eb', 'a\u200Bb'])('rejects %j', (name) => {
    expect(DisplayNameSchema.safeParse(name).success).toBe(false);
  });
});

it('LoginRequestSchema accepts a password that the current policy would reject', () => {
  expect(LoginRequestSchema.safeParse({ email: VALID.email, password: 'antiga' }).success).toBe(
    true,
  );
});
