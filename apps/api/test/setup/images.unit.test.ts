import { describe, expect, it } from 'vitest';
import {
  assertPinnedImage,
  DEFAULT_MAILPIT_IMAGE,
  DEFAULT_MINIO_CLIENT_IMAGE,
  DEFAULT_MINIO_IMAGE,
  DEFAULT_POSTGIS_IMAGE,
  DEFAULT_RYUK_IMAGE,
  resolveTestImages,
} from './images';

describe('resolveTestImages', () => {
  it('uses the pinned defaults when nothing is configured', () => {
    expect(resolveTestImages({})).toEqual({
      postgis: 'mirror.gcr.io/postgis/postgis:16-3.7',
      minio: DEFAULT_MINIO_IMAGE,
      minioClient: DEFAULT_MINIO_CLIENT_IMAGE,
      mailpit: DEFAULT_MAILPIT_IMAGE,
      ryuk: DEFAULT_RYUK_IMAGE,
    });
    expect(DEFAULT_MINIO_IMAGE).toContain(
      '@sha256:28f164c066f5ed71e8735361910308da83c38782dd239e9a1218f515063a4f9c',
    );
    expect(DEFAULT_MINIO_CLIENT_IMAGE).toContain(
      '@sha256:cc80d38b740d9360db207fea5f07d138f91f18e7c145c82674e7cd75efe49cdb',
    );
  });

  it('takes each image from its environment variable', () => {
    const images = resolveTestImages({
      TEST_POSTGIS_IMAGE: 'registry.example.test:5000/postgis/postgis:17-3.5',
      TEST_MINIO_IMAGE: 'registry.example.test/minio:1.0',
      TEST_MINIO_CLIENT: 'registry.example.test/mc:1.0',
      TEST_MAILPIT_IMAGE: 'registry.example.test/mailpit:1.0',
      RYUK_CONTAINER_IMAGE: 'registry.example.test/ryuk:0.14.0',
    });

    expect(images).toEqual({
      postgis: 'registry.example.test:5000/postgis/postgis:17-3.5',
      minio: 'registry.example.test/minio:1.0',
      minioClient: 'registry.example.test/mc:1.0',
      mailpit: 'registry.example.test/mailpit:1.0',
      ryuk: 'registry.example.test/ryuk:0.14.0',
    });
  });

  it('treats empty or blank variables as unset', () => {
    expect(resolveTestImages({ TEST_POSTGIS_IMAGE: '  ' }).postgis).toBe(DEFAULT_POSTGIS_IMAGE);
  });

  it('rejects an image that is not pinned, naming the variable', () => {
    expect(() => resolveTestImages({ TEST_MINIO_IMAGE: 'minio/minio:latest' })).toThrow(
      /TEST_MINIO_IMAGE.*pinned/,
    );
    expect(() => resolveTestImages({ TEST_POSTGIS_IMAGE: 'postgis/postgis' })).toThrow(
      /TEST_POSTGIS_IMAGE/,
    );
  });
});

describe('assertPinnedImage', () => {
  it.each([
    'postgis/postgis:16-3.7',
    'registry.example.test:5000/team/image:1.2.3',
    'cgr.dev/chainguard/minio@sha256:28f164c066f5ed71e8735361910308da83c38782dd239e9a1218f515063a4f9c',
    'image:latest@sha256:28f164c066f5ed71e8735361910308da83c38782dd239e9a1218f515063a4f9c',
  ])('accepts %s', (image) => {
    expect(() => {
      assertPinnedImage('VAR', image);
    }).not.toThrow();
  });

  it.each([
    'postgis/postgis',
    'postgis/postgis:latest',
    'postgis/postgis:',
    'registry.example.test:5000/team/image',
    'image@sha256:short',
  ])('rejects %s', (image) => {
    expect(() => {
      assertPinnedImage('VAR', image);
    }).toThrow(/VAR/);
  });
});
