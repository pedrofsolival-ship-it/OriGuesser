import { describe, expect, it } from 'vitest';
import {
  ChallengeListResponseSchema,
  GameSchema,
  RoundResultSchema,
  RoundSchema,
} from '@origuesser/shared';
import { count } from 'drizzle-orm';
import { challengePhotos, challenges, photos, scoringConfigs } from '../../src/db/schema';
import { createS3Storage } from '../../src/infra/storage';
import { createTestConfig } from '../../src/testing';
import { DEMO_CHALLENGE_ID, seedDemo } from '../../scripts/seed-demo';
import { createTestApp, useTestBucket, useTestDatabase } from '../support';

describe('demo data (BD-05)', () => {
  const getDatabase = useTestDatabase();
  const getBucket = useTestBucket();

  it('loads twice without duplicates and can be played with the real object storage', async () => {
    const { orm } = getDatabase().database;
    const bucket = getBucket();
    const storage = {
      type: 's3' as const,
      endpoint: bucket.endpoint,
      region: bucket.region,
      bucket: bucket.name,
      accessKeyId: bucket.accessKey,
      secretAccessKey: bucket.secretKey,
    };
    await seedDemo(orm, createS3Storage(storage));
    await seedDemo(orm, createS3Storage(storage));
    for (const [table, expected] of [
      [challenges, 1],
      [photos, 5],
      [challengePhotos, 5],
      [scoringConfigs, 1],
    ] as const) {
      expect(await orm.select({ value: count() }).from(table)).toEqual([{ value: expected }]);
    }
    expect(await bucket.listKeys()).toHaveLength(6);

    const app = await createTestApp(getDatabase(), { storage });
    try {
      const listed = ChallengeListResponseSchema.parse(
        (await app.inject({ url: '/api/challenges' })).json(),
      );
      expect(listed.challenges.map(({ id }) => id)).toEqual([DEMO_CHALLENGE_ID]);

      const headers = { origin: createTestConfig().appOrigin };
      const guest = await app.inject({ method: 'POST', url: '/api/auth/guest', headers });
      const cookies = Object.fromEntries(guest.cookies.map(({ name, value }) => [name, value]));
      const post = (path: string, payload?: object) =>
        app.inject({
          method: 'POST',
          url: `/api${path}`,
          headers,
          cookies,
          ...(payload === undefined ? {} : { payload }),
        });
      const game = GameSchema.parse(
        (await post('/games', { challengeId: DEMO_CHALLENGE_ID })).json(),
      );
      const map = await app.inject({ url: `/api${game.map.imagePath}`, cookies });
      expect(map.headers['content-type']).toBe('image/png');
      expect(map.rawPayload.subarray(1, 4).toString()).toBe('PNG');

      const round = RoundSchema.parse((await post(`/games/${game.id}/rounds/1/start`)).json());
      const photo = await app.inject({ url: `/api${round.photoPath}`, cookies });
      expect(photo.headers['content-type']).toBe('image/jpeg');
      expect(Number(photo.headers['content-length'])).toBe(photo.rawPayload.length);
      // Sem metadados EXIF, que poderiam trazer as coordenadas.
      expect(photo.rawPayload.includes('Exif')).toBe(false);

      const position = { lat: 38.001, lng: -39.998 };
      const guess = await post(`/games/${game.id}/rounds/1/guess`, { position });
      const { target } = RoundResultSchema.parse(guess.json());
      const [topLeft, , bottomRight] = game.map.corners;
      expect(target.lat).toBeGreaterThan(bottomRight.lat);
      expect(target.lat).toBeLessThan(topLeft.lat);
    } finally {
      await app.close();
    }
  });
});
