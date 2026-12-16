import { describe, expect, it } from 'vitest';
import { SHARED_PACKAGE_NAME } from './index';

describe('@origuesser/shared', () => {
  it('exports its package name constant', () => {
    expect(SHARED_PACKAGE_NAME).toBe('@origuesser/shared');
  });
});
