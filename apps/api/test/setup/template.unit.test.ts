import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { resolveMigrationsFolder } from './template';

describe('resolveMigrationsFolder', () => {
  const folders: string[] = [];
  afterEach(() => {
    for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
  });

  function makeMigrationsFolder(withJournal: boolean): string {
    const folder = mkdtempSync(path.join(tmpdir(), 'og-migrations-'));
    folders.push(folder);
    if (withJournal) {
      mkdirSync(path.join(folder, 'meta'));
      writeFileSync(path.join(folder, 'meta', '_journal.json'), '{}');
    }
    return folder;
  }

  it('uses the folder from TEST_MIGRATIONS_DIR when it has a Drizzle journal', () => {
    const folder = makeMigrationsFolder(true);

    expect(resolveMigrationsFolder({ TEST_MIGRATIONS_DIR: folder })).toBe(folder);
  });

  it('fails when TEST_MIGRATIONS_DIR has no journal, instead of silently skipping migrations', () => {
    const folder = makeMigrationsFolder(false);

    expect(() => resolveMigrationsFolder({ TEST_MIGRATIONS_DIR: folder })).toThrow(
      /TEST_MIGRATIONS_DIR.*journal/,
    );
  });

  it('does not require migrations by default (the first migration arrives with BD-01)', () => {
    const resolved = resolveMigrationsFolder({});

    // Antes da BD-01 não há migrações; depois, a pasta partilhada `infra/db/migrations`.
    expect(
      resolved === undefined || resolved.endsWith(path.join('infra', 'db', 'migrations')),
    ).toBe(true);
  });
});
