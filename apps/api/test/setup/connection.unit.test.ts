import { describe, expect, it } from 'vitest';
import { buildConnectionUrl, quoteIdentifier, uniqueDatabaseName } from './connection';

describe('buildConnectionUrl', () => {
  it('builds a URL that round-trips special characters in the credentials', () => {
    const url = new URL(
      buildConnectionUrl(
        { host: '127.0.0.1', port: 5433, user: 'us er', password: 'p@ss/w:rd#?' },
        'my db',
      ),
    );

    expect(url.protocol).toBe('postgres:');
    expect(url.hostname).toBe('127.0.0.1');
    expect(url.port).toBe('5433');
    expect(decodeURIComponent(url.username)).toBe('us er');
    expect(decodeURIComponent(url.password)).toBe('p@ss/w:rd#?');
    expect(decodeURIComponent(url.pathname.slice(1))).toBe('my db');
  });
});

describe('quoteIdentifier', () => {
  it('wraps the identifier in double quotes and doubles embedded quotes', () => {
    expect(quoteIdentifier('og_test_1')).toBe('"og_test_1"');
    expect(quoteIdentifier('a"b')).toBe('"a""b"');
  });

  it('rejects empty identifiers and NUL characters', () => {
    expect(() => quoteIdentifier('')).toThrow('Invalid SQL identifier');
    expect(() => quoteIdentifier('a\0b')).toThrow('Invalid SQL identifier');
  });
});

describe('uniqueDatabaseName', () => {
  it('is unique, lower case and within the PostgreSQL identifier limit', () => {
    const names = new Set(Array.from({ length: 200 }, () => uniqueDatabaseName()));

    expect(names.size).toBe(200);
    for (const name of names) {
      expect(name).toMatch(/^og_test_[0-9a-f]{12}$/);
      expect(name.length).toBeLessThanOrEqual(63);
    }
  });

  it('rejects prefixes that would need quoting or exceed the limit', () => {
    expect(() => uniqueDatabaseName('Bad-Prefix')).toThrow('Invalid database name prefix');
    expect(() => uniqueDatabaseName(`a${'b'.repeat(60)}`)).toThrow('too long');
  });
});
