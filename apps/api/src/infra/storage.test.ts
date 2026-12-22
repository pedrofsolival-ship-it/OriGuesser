import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFolderStorage } from './storage';

const bytes = (text: string) => new Uint8Array(Buffer.from(text));

describe('createFolderStorage', () => {
  let folder: string;
  beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), 'og-storage-'));
  });
  afterEach(() => rm(folder, { recursive: true, force: true }));

  it('stores, replaces, reads and deletes a file', async () => {
    const storage = createFolderStorage(folder);
    await storage.put('photos/a.webp', bytes('first'), 'image/webp');
    await storage.put('photos/a.webp', bytes('second'), 'image/webp');
    const { body, contentType, size } = await storage.get('photos/a.webp');
    expect(await new Response(body).text()).toBe('second');
    expect({ contentType, size }).toEqual({ contentType: 'image/webp', size: 6 });
    expect(await readdir(path.join(folder, 'photos'))).toEqual(['a.webp']);

    await storage.delete('photos/a.webp');
    await storage.delete('photos/a.webp');
    await expect(storage.get('photos/a.webp')).rejects.toThrow(/ENOENT/);
  });

  it.each(['../a.webp', 'photos/../../a.webp', '/etc/passwd', 'photos//a', '.hidden', ''])(
    'rejects the key %j',
    async (key) => {
      const storage = createFolderStorage(folder);
      await expect(storage.get(key)).rejects.toThrow('Invalid object key.');
      await expect(storage.put(key, bytes('x'), 'image/webp')).rejects.toThrow(
        'Invalid object key.',
      );
      await expect(storage.delete(key)).rejects.toThrow('Invalid object key.');
    },
  );
});
