import { describe, expect, expectTypeOf, it } from 'vitest';
import { API_ERROR_CODES } from '../errors/api-error';
import {
  ErrorI18nKeySchema,
  errorI18nKey,
  I18N_KEYS,
  I18N_NAMESPACES,
  I18nKeySchema,
  isI18nKey,
} from './keys';
import type { I18nKey } from './keys';

describe('i18n keys', () => {
  it('derives one error key per API error code', () => {
    expect(I18N_KEYS).toEqual(API_ERROR_CODES.map((code) => `errors.${code}`));
    expect(errorI18nKey('not_found')).toBe('errors.not_found');
  });

  it('only uses declared namespaces', () => {
    for (const key of I18N_KEYS) {
      const namespace = key.split('.')[0];
      expect(I18N_NAMESPACES).toContain(namespace);
    }
  });

  it('accepts known keys and rejects unknown ones', () => {
    expect(isI18nKey('errors.forbidden')).toBe(true);
    expect(ErrorI18nKeySchema.parse('errors.conflict')).toBe('errors.conflict');
    expect(I18nKeySchema.parse('errors.forbidden')).toBe('errors.forbidden');
    for (const value of ['errors.teapot', 'forbidden', 'errors.', '', 42, null]) {
      expect(isI18nKey(value)).toBe(false);
      expect(I18nKeySchema.safeParse(value).success).toBe(false);
    }
  });

  it('is typed as template literals', () => {
    expectTypeOf<I18nKey>().not.toBeAny();
    expectTypeOf(errorI18nKey('conflict')).toEqualTypeOf<'errors.conflict'>();
    expectTypeOf<'errors.not_found'>().toExtend<I18nKey>();
    expectTypeOf<'errors.teapot'>().not.toExtend<I18nKey>();
  });
});
