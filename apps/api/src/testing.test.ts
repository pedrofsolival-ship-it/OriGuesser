import { describe, expect, it } from 'vitest';
import { integrationMode } from './testing';

describe('integrationMode', () => {
  it('runs when the database is available, even with REQUIRE_DATABASE=1', () => {
    expect(integrationMode(undefined, {})).toBe('run');
    expect(integrationMode(undefined, { REQUIRE_DATABASE: '1' })).toBe('run');
  });

  it('skips when the database is unavailable and it is not required', () => {
    expect(integrationMode('DATABASE_URL is not set', {})).toBe('skip');
    expect(integrationMode('DATABASE_URL is not set', { REQUIRE_DATABASE: '0' })).toBe('skip');
  });

  it('fails instead of skipping when REQUIRE_DATABASE=1', () => {
    expect(integrationMode('DATABASE_URL is not set', { REQUIRE_DATABASE: '1' })).toBe('fail');
    expect(integrationMode('PostgreSQL did not respond', { REQUIRE_DATABASE: '1' })).toBe('fail');
  });
});
