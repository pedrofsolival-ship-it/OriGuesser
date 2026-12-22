import { describe, expect, it } from 'vitest';
import { and, eq, sql } from 'drizzle-orm';
import {
  challengePhotos,
  challenges,
  gameRounds,
  games,
  guesses,
  mapControlPoints,
  orienteeringMaps,
  photos,
  scoringConfigs,
  sessions,
} from '../../src/db/schema';
import { setControlPoints } from '../../src/modules/maps/control-points';
import {
  createChallenge,
  createMap,
  createPhoto,
  sessionFactory,
  userFactory,
  useTestDatabase,
} from '../support';

const UNIQUE_VIOLATION = '23505';
const CHECK_VIOLATION = '23514';
const FOREIGN_KEY_VIOLATION = '23503';
const RESTRICT_VIOLATION = '23001';

async function codeOf(write: PromiseLike<unknown>): Promise<string | undefined> {
  const failure = await Promise.resolve(write).then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(failure, 'the write should have been rejected').toBeInstanceOf(Error);
  return ((failure as Error).cause as { code?: string }).code;
}

describe('maps, photos and games schema (BD-02, BD-03, BD-04)', () => {
  const getDatabase = useTestDatabase();
  const orm = () => getDatabase().database.orm;

  async function createGame() {
    const { challenge, photos: created } = await createChallenge(getDatabase());
    const session = await sessionFactory.create(getDatabase());
    const [game] = await orm()
      .insert(games)
      .values({
        challengeId: challenge.id,
        guestSessionId: session.id,
        scoringConfigId: challenge.scoringConfigId,
      })
      .returning();
    const [photo] = created;
    if (game === undefined || photo === undefined) throw new Error('missing row');
    const [round] = await orm()
      .insert(gameRounds)
      .values({ gameId: game.id, number: 1, photoId: photo.id })
      .returning();
    if (round === undefined) throw new Error('missing row');
    return { challenge, session, game, round, photo };
  }

  it('derives the extent of a map from its control points and finds the maps that contain a point', async () => {
    const map = await createMap(getDatabase());
    const containing = (lat: number, lng: number) =>
      orm()
        .select({ id: orienteeringMaps.id })
        .from(orienteeringMaps)
        .where(
          and(
            eq(orienteeringMaps.id, map.id),
            sql`ST_Contains(${orienteeringMaps.extent}, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326))`,
          ),
        );
    expect(await containing(38.005, -39.995)).toHaveLength(1);
    expect(await containing(39.005, -39.995)).toHaveLength(0);

    await setControlPoints(orm(), map.id, [
      { pixel: { x: 0, y: 1000 }, latLng: { lat: 39, lng: -40 } },
      { pixel: { x: 1000, y: 1000 }, latLng: { lat: 39, lng: -39.99 } },
      { pixel: { x: 0, y: 0 }, latLng: { lat: 39.01, lng: -40 } },
    ]);
    expect(await containing(38.005, -39.995)).toHaveLength(0);
    expect(await containing(39.005, -39.995)).toHaveLength(1);

    const [row] = await orm()
      .select()
      .from(orienteeringMaps)
      .where(eq(orienteeringMaps.id, map.id));
    const [topLeft, , bottomRight] = row?.extent ?? [];
    expect(topLeft?.lat).toBeCloseTo(39.01, 6);
    expect(topLeft?.lng).toBeCloseTo(-40, 6);
    expect(bottomRight?.lat).toBeCloseTo(39, 6);
    expect(bottomRight?.lng).toBeCloseTo(-39.99, 6);
  });

  it('keeps the previous control points when the new ones are unusable', async () => {
    const map = await createMap(getDatabase());
    const line = [0, 1, 2].map((n) => ({
      pixel: { x: n, y: n },
      latLng: { lat: 38 + n, lng: -40 + n },
    }));
    await expect(setControlPoints(orm(), map.id, line)).rejects.toThrow(/straight line/);
    const points = await orm()
      .select()
      .from(mapControlPoints)
      .where(eq(mapControlPoints.mapId, map.id));
    expect(points).toHaveLength(3);
    expect(points.map((point) => point.position)).toContainEqual({ lat: 38.01, lng: -40 });
  });

  it('does not approve a photo without a publishable image', async () => {
    const map = await createMap(getDatabase());
    expect(await codeOf(createPhoto(getDatabase(), map.id, 0, { imageKey: null }))).toBe(
      CHECK_VIOLATION,
    );
    await expect(
      createPhoto(getDatabase(), map.id, 0, { imageKey: null, status: 'pending' }),
    ).resolves.toMatchObject({ status: 'pending' });
  });

  it('rejects a photo of another map in a challenge', async () => {
    const { challenge, map } = await createChallenge(getDatabase());
    const other = await createPhoto(getDatabase(), (await createMap(getDatabase())).id, 0);
    for (const mapId of [map.id, other.mapId]) {
      expect(
        await codeOf(
          orm()
            .insert(challengePhotos)
            .values({ challengeId: challenge.id, photoId: other.id, mapId }),
        ),
      ).toBe(FOREIGN_KEY_VIOLATION);
    }
  });

  it('never changes a scoring configuration', async () => {
    const { challenge } = await createChallenge(getDatabase());
    expect(
      await codeOf(
        orm()
          .update(scoringConfigs)
          .set({ version: 2 })
          .where(eq(scoringConfigs.id, challenge.scoringConfigId)),
      ),
    ).toBe(RESTRICT_VIOLATION);
    expect(
      await codeOf(
        orm().delete(scoringConfigs).where(eq(scoringConfigs.id, challenge.scoringConfigId)),
      ),
    ).toMatch(/^23(001|503)$/);
  });

  it('requires an organization in a club challenge', async () => {
    const { challenge } = await createChallenge(getDatabase());
    expect(
      await codeOf(
        orm().update(challenges).set({ visibility: 'club' }).where(eq(challenges.id, challenge.id)),
      ),
    ).toBe(CHECK_VIOLATION);
  });

  it('gives a game exactly one player', async () => {
    const { game } = await createGame();
    const user = await userFactory.create(getDatabase());
    for (const player of [{ userId: user.id }, { guestSessionId: null }]) {
      expect(await codeOf(orm().update(games).set(player).where(eq(games.id, game.id)))).toBe(
        CHECK_VIOLATION,
      );
    }
  });

  it('keeps rounds consistent and accepts a single guess in each', async () => {
    const { round, photo } = await createGame();
    const change = (values: Partial<typeof gameRounds.$inferInsert>) =>
      orm().update(gameRounds).set(values).where(eq(gameRounds.id, round.id));
    const now = new Date();
    expect(await codeOf(change({ startedAt: now, finishedAt: now }))).toBe(CHECK_VIOLATION);
    expect(await codeOf(change({ finishedAt: now, target: photo.position, points: 1 }))).toBe(
      CHECK_VIOLATION,
    );

    const guess = { roundId: round.id, position: photo.position, distanceMeters: 0 };
    await orm().insert(guesses).values(guess);
    expect(await codeOf(orm().insert(guesses).values(guess))).toBe(UNIQUE_VIOLATION);
  });

  it('deletes the games of a guest with the session, but not the challenge or its photos', async () => {
    const { session, game, round, challenge, photo } = await createGame();
    await orm().delete(sessions).where(eq(sessions.id, session.id));
    expect(await orm().select().from(games).where(eq(games.id, game.id))).toEqual([]);
    expect(await orm().select().from(gameRounds).where(eq(gameRounds.id, round.id))).toEqual([]);
    expect(
      await orm().select().from(challenges).where(eq(challenges.id, challenge.id)),
    ).toHaveLength(1);
    expect(await orm().select().from(photos).where(eq(photos.id, photo.id))).toHaveLength(1);
  });
});
