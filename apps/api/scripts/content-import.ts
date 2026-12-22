import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { ContentSchema, DEFAULT_SCORING_CONFIG, type Content } from '@origuesser/shared';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { OrmClient, OrmTransaction } from '../src/db';
import { challengePhotos, challenges, orienteeringMaps } from '../src/db/schema';
import { detectImageType, openImage, processImage } from '../src/infra/images';
import type { ObjectStorage } from '../src/infra/storage';
import { setControlPoints } from '../src/modules/maps/control-points';
import { createMapDerivative } from '../src/modules/maps/derivative';
import { readGeoTiff } from '../src/modules/maps/importers/geotiff';
import type { ImportedMap } from '../src/modules/maps/importers/imported-map';
import { readKmz } from '../src/modules/maps/importers/kmz';
import { readWorldFile } from '../src/modules/maps/importers/world-file';
import { addPhoto } from '../src/modules/photos/photo-service';
import { ensureScoringConfig } from './scoring';

const DEFAULT_ROUNDS = 5;
/** Resultado de uma importação. */
export interface ImportReport {
  readonly mapId: string;
  readonly challengeId: string;
  readonly residualErrorMeters: number;
  readonly photos: readonly {
    readonly file: string;
    readonly lat: number;
    readonly lng: number;
    readonly source: 'exif' | 'manual';
    readonly blurRegions: number;
  }[];
}

class DryRun extends Error {
  readonly report: ImportReport;
  constructor(report: ImportReport) {
    super('dry run');
    this.report = report;
  }
}

/** Acrescenta o nome do ficheiro à mensagem de um erro. */
export async function naming<T>(file: string, work: () => Promise<T> | T): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw new Error(`${file}: ${error instanceof Error ? error.message : 'unknown error'}`, {
      cause: error,
    });
  }
}

/**
 * Carrega um mapa, as suas fotografias e um desafio a partir de uma pasta com `conteudo.json`. Ou entra tudo, ou nada.
 *
 * É o caminho de quem gere a instalação enquanto não há contas de administração (AUT-05): quem corre o comando já tem
 * acesso à base de dados, por isso as fotografias ficam logo aprovadas (P25).
 *
 * @param options.dryRun Verifica tudo sem gravar nada.
 */
export async function importContent(
  orm: OrmClient,
  storage: ObjectStorage,
  folder: string,
  options: { readonly dryRun?: boolean } = {},
): Promise<ImportReport> {
  const read = (name: string) =>
    naming(name, async () => new Uint8Array(await readFile(path.join(folder, name))));
  const content = await naming('conteudo.json', async () => {
    const parsed = ContentSchema.safeParse(
      JSON.parse(await readFile(path.join(folder, 'conteudo.json'), 'utf8')),
    );
    if (!parsed.success) throw new Error(`\n${z.prettifyError(parsed.error)}`);
    return parsed.data;
  });

  const written: string[] = [];
  const target: ObjectStorage = {
    ...storage,
    async put(key, body, contentType) {
      if (options.dryRun === true) return;
      written.push(key);
      await storage.put(key, body, contentType);
    },
  };

  try {
    return await orm.transaction(async (tx) => {
      const map = await importMap(tx, target, content.map, read);
      const imported = [];
      for (const photo of content.photos) {
        const file = await read(photo.file);
        const row = await naming(photo.file, () =>
          addPhoto(tx, target, {
            mapId: map.id,
            file,
            position: photo.position,
            blurRegions: photo.blur,
            status: 'approved',
          }),
        );
        imported.push({ row, photo });
      }

      const { title, description, timeLimitSeconds, rounds } = content.challenge;
      const roundCount = rounds ?? Math.min(DEFAULT_ROUNDS, imported.length);
      if (roundCount > imported.length) {
        throw new Error(
          `The challenge has ${String(roundCount)} rounds but only ${String(imported.length)} photos.`,
        );
      }
      const challengeId = randomUUID();
      await tx.insert(challenges).values({
        id: challengeId,
        title,
        description: description ?? null,
        mapId: map.id,
        // Os desafios de clube e privados dependem dos papéis (AUT-05): até lá, ninguém os poderia jogar.
        visibility: 'public',
        roundCount,
        timeLimitSeconds: timeLimitSeconds ?? null,
        scoringConfigId: await ensureScoringConfig(tx, DEFAULT_SCORING_CONFIG),
      });
      await tx
        .insert(challengePhotos)
        .values(imported.map(({ row }) => ({ challengeId, photoId: row.id, mapId: map.id })));

      const report: ImportReport = {
        mapId: map.id,
        challengeId,
        residualErrorMeters: map.residualErrorMeters,
        photos: imported.map(({ row, photo }) => ({
          file: photo.file,
          ...row.position,
          source: row.positionSource,
          blurRegions: photo.blur.length,
        })),
      };
      // Desfaz a transação: na verificação não fica nada gravado.
      if (options.dryRun === true) throw new DryRun(report);
      return report;
    });
  } catch (error) {
    if (error instanceof DryRun) return error.report;
    await Promise.allSettled(written.map((key) => storage.delete(key)));
    throw error;
  }
}

/** Lê um ficheiro da pasta. */
export type Read = (name: string) => Promise<Uint8Array<ArrayBuffer>>;

/** Lê a imagem do mapa e os pontos de controlo, conforme o formato. */
export async function readMap(
  map: Pick<Content['map'], 'image' | 'georeference'>,
  read: Read,
): Promise<ImportedMap> {
  const file = await read(map.image);
  const { georeference } = map;
  switch (georeference.type) {
    case 'kmz':
      return naming(map.image, () => readKmz(file));
    case 'geotiff':
      return naming(map.image, async () => ({
        image: file,
        points: await readGeoTiff(file, georeference.epsg),
      }));
    case 'world_file': {
      const { width, height } = await naming(map.image, () =>
        processImage(() => openImage(file, { tiff: true }).metadata()),
      );
      const text = new TextDecoder().decode(await read(georeference.file));
      const points = await naming(georeference.file, () =>
        readWorldFile(text, georeference.epsg, { width, height }),
      );
      return { image: file, points };
    }
    case 'control_points':
      return { image: file, points: georeference.points };
  }
}

async function importMap(
  tx: OrmTransaction,
  storage: ObjectStorage,
  map: Content['map'],
  read: Read,
): Promise<{ readonly id: string; readonly residualErrorMeters: number }> {
  const [existing] = await tx
    .select({ id: orienteeringMaps.id })
    .from(orienteeringMaps)
    .where(eq(orienteeringMaps.name, map.name));
  if (existing !== undefined) {
    throw new Error(`There is already a map named "${map.name}". Use another name.`);
  }
  const { image: original, points } = await readMap(map, read);
  const [type, image] = await naming(
    map.image,
    async () =>
      [detectImageType(original, { tiff: true }), await createMapDerivative(original)] as const,
  );

  const id = randomUUID();
  const originalKey = `originals/${randomUUID()}.${type.extension}`;
  const imageKey = `maps/${randomUUID()}.webp`;
  await storage.put(originalKey, original, type.contentType);
  await storage.put(imageKey, image.file, image.contentType);
  await tx.insert(orienteeringMaps).values({
    id,
    name: map.name,
    standard: map.standard,
    scaleDenominator: map.scale,
    attribution: map.attribution,
    originalKey,
    imageKey,
    widthPx: image.widthPx,
    heightPx: image.heightPx,
  });
  const { residualErrorMeters } = await setControlPoints(tx, id, points);
  return { id, residualErrorMeters };
}
