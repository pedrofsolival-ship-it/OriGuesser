import { describe, expect, it } from 'vitest';

describe('CI failure demonstration (temporary, not to be merged)', () => {
  it('fails on purpose', () => {
    expect(1 + 1).toBe(3);
  });
});
