import { readFile } from 'node:fs/promises';
import {
  DEFAULT_SCORING_CONFIG,
  EARTH_MEAN_RADIUS_METERS,
  type ControlPoint,
  type LatLng,
} from '@origuesser/shared';
import { and, eq } from 'drizzle-orm';
import { cameras, DESCRIPTION, ORIGIN, SIZE, TITLE } from '../../web/demo/world.mjs';
import type { OrmClient } from '../src/db';
import {
  challengePhotos,
  challenges,
  orienteeringMaps,
  photos,
  scoringConfigs,
} from '../src/db/schema';
import type { ObjectStorage } from '../src/infra/storage';
import { setControlPoints } from '../src/modules/maps/control-points';

/** Identificadores fixos: repetir o comando atualiza os mesmos registos. */
export const DEMO_MAP_ID = 'de300000-0000-4000-8000-000000000001';
export const DEMO_CHALLENGE_ID = 'de300000-0000-4000-8000-000000000002';
const photoId = (id: number) => `de300000-0000-4000-8000-0000000001${String(id).padStart(2, '0')}`;

const IMAGE = { widthPx: 2000, heightPx: 1500 };
const METERS_PER_DEGREE = (EARTH_MEAN_RADIUS_METERS * Math.PI) / 180;

/** Canto do terreno fictício, em metros a partir da origem, como ponto de controlo do mapa. */
function controlPoint(east: number, north: number): ControlPoint {
  const latLng: LatLng = {
    lat: ORIGIN.lat + north / METERS_PER_DEGREE,
    lng: ORIGIN.lng + east / (METERS_PER_DEGREE * Math.cos((ORIGIN.lat * Math.PI) / 180)),
  };
  return { pixel: toPixel(east, north), latLng };
}

const toPixel = (east: number, north: number) => ({
  x: (east / SIZE.width) * IMAGE.widthPx,
  y: (1 - north / SIZE.height) * IMAGE.heightPx,
});

const readDemoFile = async (name: string) =>
  new Uint8Array(await readFile(new URL(`../../web/public/demo/${name}`, import.meta.url)));

/**
 * Carrega os dados de demonstração (BD-05): um mapa, cinco imagens e um desafio público. O terreno é fictício e foi
 * gerado por este projeto (`apps/web/demo`), por isso segue a licença do repositório e não tem dados pessoais.
 *
 * Pode repetir-se: os registos têm identificadores fixos e são atualizados.
 */
export async function seedDemo(orm: OrmClient, storage: ObjectStorage): Promise<void> {
  const mapKey = 'demo/map.png';
  const photoKey = (id: number) => `demo/photo-${String(id)}.jpg`;
  await Promise.all([
    storage.put(mapKey, await readDemoFile('map.png'), 'image/png'),
    ...cameras.map(async ({ id }) =>
      storage.put(photoKey(id), await readDemoFile(`photo-${String(id)}.jpg`), 'image/jpeg'),
    ),
  ]);

  await orm.transaction(async (tx) => {
    const map = {
      name: 'Campus fictício',
      standard: 'issprom' as const,
      scaleDenominator: 4000,
      attribution: 'Mapa fictício, gerado pelo OriGuesser',
      imageKey: mapKey,
      ...IMAGE,
    };
    await tx
      .insert(orienteeringMaps)
      .values({ id: DEMO_MAP_ID, ...map })
      .onConflictDoUpdate({ target: orienteeringMaps.id, set: map });
    const { width, height } = SIZE;
    const transform = await setControlPoints(tx, DEMO_MAP_ID, [
      controlPoint(0, 0),
      controlPoint(width, 0),
      controlPoint(width, height),
      controlPoint(0, height),
    ]);

    for (const { id, x, y, heading } of cameras) {
      const photo = {
        mapId: DEMO_MAP_ID,
        position: transform.toLatLng(toPixel(x, y)),
        positionSource: 'manual' as const,
        headingDegrees: heading,
        status: 'approved' as const,
        imageKey: photoKey(id),
      };
      await tx
        .insert(photos)
        .values({ id: photoId(id), ...photo })
        .onConflictDoUpdate({ target: photos.id, set: photo });
    }

    await tx.insert(scoringConfigs).values(DEFAULT_SCORING_CONFIG).onConflictDoNothing();
    const [scoring] = await tx
      .select({ id: scoringConfigs.id })
      .from(scoringConfigs)
      .where(
        and(
          eq(scoringConfigs.strategy, DEFAULT_SCORING_CONFIG.strategy),
          eq(scoringConfigs.version, DEFAULT_SCORING_CONFIG.version),
          eq(scoringConfigs.params, DEFAULT_SCORING_CONFIG.params),
        ),
      );
    if (scoring === undefined) throw new Error('The scoring configuration was not created.');

    const challenge = {
      title: TITLE,
      description: DESCRIPTION,
      mapId: DEMO_MAP_ID,
      visibility: 'public' as const,
      roundCount: cameras.length,
      scoringConfigId: scoring.id,
    };
    await tx
      .insert(challenges)
      .values({ id: DEMO_CHALLENGE_ID, ...challenge })
      .onConflictDoUpdate({ target: challenges.id, set: challenge });
    await tx
      .insert(challengePhotos)
      .values(
        cameras.map(({ id }) => ({
          challengeId: DEMO_CHALLENGE_ID,
          photoId: photoId(id),
          mapId: DEMO_MAP_ID,
        })),
      )
      .onConflictDoNothing();
  });
}
