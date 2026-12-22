import { DEFAULT_SCORING_CONFIG } from '@origuesser/shared';
import { eq } from 'drizzle-orm';
import {
  challengePhotos,
  challenges,
  orienteeringMaps,
  photos,
  scoringConfigs,
} from '../../src/db/schema';
import { setControlPoints } from '../../src/modules/maps/control-points';
import type { TestDatabase } from './database';

function only<Row>(rows: Row[]): Row {
  const [row] = rows;
  if (row === undefined) throw new Error('expected a row');
  return row;
}

/** Mapa de 1000 por 1000 píxeis, georreferenciado num quadrado de 0,01 graus a partir de (38, -40). */
export async function createMap(db: TestDatabase) {
  const { orm } = db.database;
  const map = only(
    await orm
      .insert(orienteeringMaps)
      .values({
        name: 'Test map',
        standard: 'issprom',
        scaleDenominator: 4000,
        imageKey: 'maps/secret-map.png',
        widthPx: 1000,
        heightPx: 1000,
      })
      .returning(),
  );
  await setControlPoints(orm, map.id, [
    { pixel: { x: 0, y: 1000 }, latLng: { lat: 38, lng: -40 } },
    { pixel: { x: 1000, y: 1000 }, latLng: { lat: 38, lng: -39.99 } },
    { pixel: { x: 0, y: 0 }, latLng: { lat: 38.01, lng: -40 } },
  ]);
  return map;
}

/** Fotografia aprovada; a posição depende de `index`. */
export async function createPhoto(
  db: TestDatabase,
  mapId: string,
  index: number,
  overrides: Partial<typeof photos.$inferInsert> = {},
) {
  return only(
    await db.database.orm
      .insert(photos)
      .values({
        mapId,
        position: { lat: 38.001 + index / 1000, lng: -39.995 },
        positionSource: 'manual',
        headingDegrees: 123.5,
        status: 'approved',
        imageKey: `photos/secret-photo-${String(index)}.jpg`,
        ...overrides,
      })
      .returning(),
  );
}

/** Configuração de pontuação por omissão. */
export async function createScoringConfig(db: TestDatabase) {
  const { orm } = db.database;
  await orm.insert(scoringConfigs).values(DEFAULT_SCORING_CONFIG).onConflictDoNothing();
  return only(
    await orm
      .select()
      .from(scoringConfigs)
      .where(eq(scoringConfigs.strategy, DEFAULT_SCORING_CONFIG.strategy)),
  );
}

/** Desafio público com `photoCount` fotografias aprovadas (por omissão, tantas quantas as rondas). */
export async function createChallenge(
  db: TestDatabase,
  overrides: Partial<typeof challenges.$inferInsert> = {},
  photoCount = overrides.roundCount ?? 2,
) {
  const { orm } = db.database;
  const map = await createMap(db);
  const { id: scoringConfigId } = await createScoringConfig(db);
  const challenge = only(
    await orm
      .insert(challenges)
      .values({
        title: 'Test challenge',
        mapId: map.id,
        visibility: 'public',
        roundCount: 2,
        scoringConfigId,
        ...overrides,
      })
      .returning(),
  );
  const created = [];
  for (let index = 0; index < photoCount; index += 1) {
    const photo = await createPhoto(db, map.id, index);
    await orm
      .insert(challengePhotos)
      .values({ challengeId: challenge.id, photoId: photo.id, mapId: map.id });
    created.push(photo);
  }
  return { challenge, map, photos: created };
}
