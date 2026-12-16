import { describe, expect, it } from 'vitest';
import { SHARED_PACKAGE_NAME } from '@origuesser/shared';

describe('@origuesser/api', () => {
  it('can import @origuesser/shared', () => {
    expect(SHARED_PACKAGE_NAME).toBe('@origuesser/shared');
  });
});
