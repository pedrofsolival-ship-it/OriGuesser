import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('password hashing', () => {
  it('uses argon2id with the chosen parameters and a random salt', async () => {
    const first = await hashPassword('mapa bússola baliza');
    const second = await hashPassword('mapa bússola baliza');

    expect(first).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(second).not.toBe(first);
  });

  it('accepts only the right password', async () => {
    const stored = await hashPassword('mapa bússola baliza');

    await expect(verifyPassword(stored, 'mapa bússola baliza')).resolves.toBe(true);
    await expect(verifyPassword(stored, 'mapa bussola baliza')).resolves.toBe(false);
  });

  it('treats composed and decomposed accents as the same password', async () => {
    const stored = await hashPassword('bússola'.normalize('NFC'));

    await expect(verifyPassword(stored, 'bússola'.normalize('NFD'))).resolves.toBe(true);
  });

  it.each([null, undefined])('never accepts an account without a password (%s)', async (stored) => {
    await expect(verifyPassword(stored, 'qualquer coisa')).resolves.toBe(false);
  });
});
