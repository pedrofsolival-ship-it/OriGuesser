import { I18N_KEYS } from '@origuesser/shared';
import { describe, expect, it } from 'vitest';
import { catalogues } from './messages';

describe('message catalogues', () => {
  it('have the same keys in every locale', () => {
    const reference = Object.keys(catalogues['pt-PT']).sort();
    expect(Object.keys(catalogues.en).sort()).toEqual(reference);
  });

  it('contain every shared translation key with a non-empty text', () => {
    for (const messages of Object.values(catalogues)) {
      for (const key of I18N_KEYS) {
        expect(messages[key]).toEqual(expect.any(String));
        expect(messages[key]).not.toBe('');
      }
    }
  });
});
