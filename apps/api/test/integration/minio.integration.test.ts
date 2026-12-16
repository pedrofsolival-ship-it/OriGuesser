import { describe, expect, it } from 'vitest';
import { createTestBucket, useTestBucket } from '../support';

describe('MinIO (S3-compatible storage)', () => {
  const getBucket = useTestBucket();

  it('stores an object and reads the same bytes back', async () => {
    const bucket = getBucket();

    await bucket.putText('photos/round-1.txt', 'olá, orientação');

    expect(await bucket.getText('photos/round-1.txt')).toBe('olá, orientação');
    expect(await bucket.listKeys()).toContain('photos/round-1.txt');
  });

  it('keeps text with quotes and shell characters intact', async () => {
    const bucket = getBucket();
    const text = `a "quoted" $HOME \`id\` 'single' ; echo done`;

    await bucket.putText('special.txt', text);

    expect(await bucket.getText('special.txt')).toBe(text);
  });

  it('refuses anonymous downloads until the bucket allows them', async () => {
    const bucket = getBucket();
    await bucket.putText('public.txt', 'visible');
    const url = `${bucket.endpoint}/${bucket.name}/public.txt`;

    expect((await fetch(url)).status).toBe(403);

    await bucket.allowAnonymousDownload();
    const response = await fetch(url);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('visible');
  });
});

describe('MinIO buckets', () => {
  it('are unique and isolated from each other', async () => {
    const first = await createTestBucket();
    const second = await createTestBucket();
    try {
      await first.putText('only-in-first.txt', '1');

      expect(first.name).not.toBe(second.name);
      expect(await first.listKeys()).toEqual(['only-in-first.txt']);
      expect(await second.listKeys()).toEqual([]);
    } finally {
      await Promise.all([first.remove(), second.remove()]);
    }
  });

  it('disappear when removed, and removing twice is harmless', async () => {
    const bucket = await createTestBucket();
    await bucket.putText('a.txt', 'a');

    await bucket.remove();
    await bucket.remove();

    await expect(bucket.listKeys()).rejects.toThrow(/mc ls failed/);
  });
});
