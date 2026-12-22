import { randomUUID } from 'node:crypto';
import type { BlurRegion, LatLng } from '@origuesser/shared';
import { eq, sql } from 'drizzle-orm';
import type { OrmTransaction } from '../../db';
import { orienteeringMaps, photoBlurRegions, photos } from '../../db/schema';
import { detectImageType } from '../../infra/images';
import type { ObjectStorage } from '../../infra/storage';
import { createPhotoDerivative } from './derivative';
import { readPhotoMetadata } from './exif';

/** A fotografia não pode ser colocada no mapa. */
export class PhotoPositionError extends Error {
  readonly reason: 'missing_position' | 'outside_map';

  constructor(reason: PhotoPositionError['reason'], message: string) {
    super(message);
    this.name = 'PhotoPositionError';
    this.reason = reason;
  }
}

export interface NewPhoto {
  readonly mapId: string;
  readonly file: Uint8Array<ArrayBuffer>;
  /** Posição marcada por uma pessoa; sem ela, usa-se a dos metadados. */
  readonly position?: LatLng | undefined;
  /** Regiões a desfocar. É obrigatório indicá-las, mesmo que não haja nenhuma: alguém tem de ter verificado. */
  readonly blurRegions: readonly BlurRegion[];
  readonly status: (typeof photos.$inferInsert)['status'];
  readonly authorId?: string;
}

const newImageKey = () => `photos/${randomUUID()}.webp`;

/**
 * Guarda uma fotografia: o original em privado e a imagem a publicar já desfocada e sem metadados. As chaves são
 * aleatórias, por isso o nome do ficheiro original nunca é usado.
 *
 * @throws ImageError Se o ficheiro não for uma imagem aceite.
 * @throws PhotoPositionError Se não houver posição, ou se ficar fora do mapa.
 */
export async function addPhoto(
  tx: OrmTransaction,
  storage: ObjectStorage,
  photo: NewPhoto,
): Promise<typeof photos.$inferSelect> {
  const { contentType, extension } = detectImageType(photo.file);
  const metadata = await readPhotoMetadata(photo.file);
  const position = photo.position ?? metadata.position;
  if (position === null) {
    throw new PhotoPositionError(
      'missing_position',
      'The photo has no GPS position. Set it by hand.',
    );
  }
  const [map] = await tx
    .select({
      contains: sql<boolean | null>`ST_Covers(${orienteeringMaps.extent},
        ST_SetSRID(ST_MakePoint(${position.lng}, ${position.lat}), 4326))`,
    })
    .from(orienteeringMaps)
    .where(eq(orienteeringMaps.id, photo.mapId));
  if (map?.contains !== true) {
    throw new PhotoPositionError('outside_map', 'The position of the photo is outside the map.');
  }

  const published = await createPhotoDerivative(photo.file, photo.blurRegions);
  const originalKey = `originals/${randomUUID()}.${extension}`;
  const imageKey = newImageKey();
  await storage.put(originalKey, photo.file, contentType);
  await storage.put(imageKey, published.file, published.contentType);

  const [row] = await tx
    .insert(photos)
    .values({
      mapId: photo.mapId,
      authorId: photo.authorId ?? null,
      position,
      positionSource: photo.position === undefined ? 'exif' : 'manual',
      headingDegrees: metadata.headingDegrees,
      takenAt: metadata.takenAt,
      status: photo.status,
      originalKey,
      imageKey,
    })
    .returning();
  if (row === undefined) throw new Error('insert returned no row');
  await saveRegions(tx, row.id, photo.blurRegions);
  return row;
}

async function saveRegions(
  tx: OrmTransaction,
  photoId: string,
  regions: readonly BlurRegion[],
): Promise<void> {
  await tx.delete(photoBlurRegions).where(eq(photoBlurRegions.photoId, photoId));
  if (regions.length > 0) {
    await tx.insert(photoBlurRegions).values(regions.map((region) => ({ photoId, ...region })));
  }
}

/**
 * Substitui as regiões desfocadas de uma fotografia e gera de novo a imagem a publicar, a partir do original. A imagem
 * anterior é apagada do armazenamento, porque pode mostrar o que agora se quis esconder.
 */
export async function setBlurRegions(
  orm: Pick<OrmTransaction, 'transaction'>,
  storage: ObjectStorage,
  photoId: string,
  regions: readonly BlurRegion[],
): Promise<void> {
  const imageKey = newImageKey();
  let previous: string | null;
  try {
    previous = await orm.transaction(async (tx) => {
      // Bloqueia a fotografia: de duas alterações em simultâneo, vale a última, com a imagem correspondente.
      const [photo] = await tx.select().from(photos).where(eq(photos.id, photoId)).for('update');
      if (photo === undefined) throw new Error('Unknown photo.');
      if (photo.originalKey === null) throw new Error('The original photo was already deleted.');
      const original = await storage.get(photo.originalKey);
      const file = new Uint8Array(await new Response(original.body).arrayBuffer());
      const published = await createPhotoDerivative(file, regions);
      await saveRegions(tx, photoId, regions);
      await tx.update(photos).set({ imageKey }).where(eq(photos.id, photoId));
      await storage.put(imageKey, published.file, published.contentType);
      return photo.imageKey;
    });
  } catch (error) {
    // Apagar uma chave que não chegou a existir não tem efeito.
    await storage.delete(imageKey).catch(() => undefined);
    throw error;
  }
  if (previous !== null) await storage.delete(previous);
}
