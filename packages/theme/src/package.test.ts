import { describe, expect, it } from 'vitest';
import pkg from '../package.json';

describe('@origuesser/theme', () => {
  it('is declared as a workspace package with the MIT license', () => {
    expect(pkg.name).toBe('@origuesser/theme');
    expect(pkg.license).toBe('MIT');
  });
});
