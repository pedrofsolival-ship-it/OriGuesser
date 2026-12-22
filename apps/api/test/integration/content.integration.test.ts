import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { count, eq } from 'drizzle-orm';
import { strToU8, zipSync } from 'fflate';
import sharp from 'sharp';
import { importContent } from '../../scripts/content-import';
import {
  challengePhotos,
  challenges,
  orienteeringMaps,
  photoBlurRegions,
  photos,
} from '../../src/db/schema';
import { createS3Storage, type ObjectStorage } from '../../src/infra/storage';
import { setBlurRegions } from '../../src/modules/photos/photo-service';
import { useTestBucket, useTestDatabase } from '../support';

const GPS = {
  IFD3: {
    GPSLatitudeRef: 'N',
    GPSLatitude: '32/1 38/1 5850/100',
    GPSLongitudeRef: 'W',
    GPSLongitude: '16/1 55/1 2600/100',
  },
};
const REGION = { x: 0.1, y: 0.1, width: 0.2, height: 0.2 };

describe('loading a real map with its photos (MAP-02, MAP-03, FOT-02 to FOT-04)', () => {
  const getDatabase = useTestDatabase({ scope: 'test' });
  const getBucket = useTestBucket();
  const orm = () => getDatabase().database.orm;
  let folder: string;
  let storage: ObjectStorage;

  /** Mapa de 1000 por 800 m junto ao Funchal, em PTRA08 / UTM 28N, e uma fotografia com GPS. */
  const content = {
    map: {
      name: 'Centro',
      scale: 4000,
      attribution: 'Clube X, com autorização',
      image: 'mapa.png',
      georeference: { type: 'world_file', file: 'mapa.pgw', epsg: 5016 },
    },
    photos: [
      { file: 'com-gps.jpg', blur: [REGION] },
      { file: 'sem-gps.jpg', position: { lat: 32.648, lng: -16.922 }, blur: [] },
    ],
    challenge: { title: 'Centro' },
  };
  const save = (value: object) =>
    writeFile(path.join(folder, 'conteudo.json'), JSON.stringify(value));

  beforeEach(async () => {
    const bucket = getBucket();
    storage = createS3Storage({
      endpoint: bucket.endpoint,
      region: bucket.region,
      bucket: bucket.name,
      accessKeyId: bucket.accessKey,
      secretAccessKey: bucket.secretKey,
    });
    folder = await mkdtemp(path.join(tmpdir(), 'og-content-'));
    const blank = (width: number, height: number) =>
      sharp({ create: { width, height, channels: 3, background: '#fc6' } });
    await writeFile(path.join(folder, 'mapa.png'), await blank(2000, 1600).png().toBuffer());
    await writeFile(path.join(folder, 'mapa.pgw'), '0.5\n0\n0\n-0.5\n319200\n3614500\n');
    const photo = blank(300, 200);
    await writeFile(
      path.join(folder, 'com-gps.jpg'),
      await photo.clone().withExif(GPS).jpeg().toBuffer(),
    );
    await writeFile(path.join(folder, 'sem-gps.jpg'), await photo.jpeg().toBuffer());
    await save(content);
  });
  afterEach(() => rm(folder, { recursive: true, force: true }));

  const rows = async () => {
    const totals = [];
    for (const table of [orienteeringMaps, photos, challenges, challengePhotos]) {
      totals.push((await orm().select({ value: count() }).from(table))[0]?.value);
    }
    return totals;
  };

  it('loads the map, the photos and a challenge ready to play', async () => {
    const before = (await getBucket().listKeys()).length;
    const report = await importContent(orm(), storage, folder);
    expect(report.residualErrorMeters).toBeLessThan(0.1);
    expect(report.photos.map(({ source, blurRegions }) => [source, blurRegions])).toEqual([
      ['exif', 1],
      ['manual', 0],
    ]);
    expect(report.photos[0]?.lat).toBeCloseTo(32.64958, 4);
    expect(await rows()).toEqual([1, 2, 1, 2]);
    expect(await getBucket().listKeys()).toHaveLength(before + 6);

    const [challenge] = await orm().select().from(challenges);
    expect(challenge).toMatchObject({ roundCount: 2, visibility: 'public' });
    const [photo] = await orm().select().from(photos).where(eq(photos.positionSource, 'exif'));
    expect(photo?.imageKey).toMatch(/^photos\/[0-9a-f-]{36}\.webp$/);
    expect(photo?.originalKey).toMatch(/^originals\/[0-9a-f-]{36}\.jpg$/);
    const image = await storage.get(photo?.imageKey ?? '');
    const file = Buffer.from(await new Response(image.body).arrayBuffer());
    expect(image.contentType).toBe('image/webp');
    expect((await sharp(file).metadata()).exif).toBeUndefined();
  });

  it('loads a KMZ and a GeoTIFF', async () => {
    const box = '<north>32.66</north><south>32.64</south><east>-16.91</east><west>-16.93</west>';
    const kml = `<kml><GroundOverlay><Icon><href>m.png</href></Icon><LatLonBox>${box}</LatLonBox></GroundOverlay></kml>`;
    const png = await readFile(path.join(folder, 'mapa.png'));
    const kmz = zipSync({ 'doc.kml': strToU8(kml), 'm.png': new Uint8Array(png) });
    await writeFile(path.join(folder, 'mapa.kmz'), kmz);
    const georeference = { type: 'kmz' };
    await save({ ...content, map: { ...content.map, image: 'mapa.kmz', georeference } });
    expect((await importContent(orm(), storage, folder)).photos).toHaveLength(2);

    const fixture = '../../src/modules/maps/importers/fixtures/madeira.tif';
    await copyFile(new URL(fixture, import.meta.url), path.join(folder, 'mapa.tif'));
    const map = {
      ...content.map,
      name: 'Outro',
      image: 'mapa.tif',
      georeference: { type: 'geotiff' },
    };
    const position = { lat: 32.64952, lng: -16.924 };
    await save({ ...content, map, photos: [{ file: 'sem-gps.jpg', position, blur: [] }] });
    const report = await importContent(orm(), storage, folder);
    const [row] = await orm()
      .select()
      .from(orienteeringMaps)
      .where(eq(orienteeringMaps.id, report.mapId));
    expect(row).toMatchObject({ widthPx: 40, heightPx: 30 });
    expect(row?.originalKey).toMatch(/\.tif$/);
  });

  it('checks everything without writing anything', async () => {
    const before = await getBucket().listKeys();
    const report = await importContent(orm(), storage, folder, { dryRun: true });
    expect(report.photos).toHaveLength(2);
    expect(await rows()).toEqual([0, 0, 0, 0]);
    expect(await getBucket().listKeys()).toEqual(before);
  });

  it.each([
    [
      'a photo without position',
      { photos: [content.photos[0], { file: 'sem-gps.jpg', blur: [] }] },
      /sem-gps\.jpg: The photo has no GPS position/,
    ],
    [
      'a photo outside the map',
      { photos: [{ file: 'com-gps.jpg', position: { lat: 33, lng: -16.9 }, blur: [] }] },
      /com-gps\.jpg: The position of the photo is outside the map/,
    ],
    ['photos without a blur decision', { photos: [{ file: 'com-gps.jpg' }] }, /blur/],
    ['a missing file', { photos: [content.photos[0], { file: 'x.jpg', blur: [] }] }, /x\.jpg/],
    ['too many rounds', { challenge: { title: 'T', rounds: 3 } }, /3 rounds but only 2 photos/],
  ])('rejects %s and leaves nothing behind', async (_label, change, message) => {
    const before = await getBucket().listKeys();
    await save({ ...content, ...change });
    await expect(importContent(orm(), storage, folder)).rejects.toThrow(message);
    expect(await rows()).toEqual([0, 0, 0, 0]);
    expect(await getBucket().listKeys()).toEqual(before);
  });

  it('rejects control points that disagree with each other', async () => {
    const point = (x: number, y: number, lat: number, lng: number) => ({
      pixel: { x, y },
      latLng: { lat, lng },
    });
    const points = [
      point(0, 0, 32.653, -16.927),
      point(2000, 0, 32.653, -16.917),
      point(2000, 1600, 32.646, -16.917),
      // Deslocado cerca de 100 m.
      point(0, 1600, 32.647, -16.927),
    ];
    const map = { ...content.map, georeference: { type: 'control_points', points } };
    await save({ ...content, map });
    await expect(importContent(orm(), storage, folder)).rejects.toThrow(/disagree by \d+\.\d m/);
  });

  it('does not load the same map twice', async () => {
    await importContent(orm(), storage, folder);
    await expect(importContent(orm(), storage, folder)).rejects.toThrow(/already a map named/);
  });

  it('publishes a new image when the blur changes and deletes the previous one', async () => {
    await importContent(orm(), storage, folder);
    const [photo] = await orm().select().from(photos).where(eq(photos.positionSource, 'exif'));
    if (photo === undefined) throw new Error('missing photo');
    const other = { x: 0.5, y: 0.5, width: 0.25, height: 0.25 };
    await setBlurRegions(orm(), storage, photo.id, [REGION, other]);

    const [updated] = await orm().select().from(photos).where(eq(photos.id, photo.id));
    expect(updated?.imageKey).not.toBe(photo.imageKey);
    expect(updated?.originalKey).toBe(photo.originalKey);
    const keys = await getBucket().listKeys();
    expect(keys).toContain(updated?.imageKey);
    expect(keys).not.toContain(photo.imageKey);
    const regions = await orm()
      .select({ x: photoBlurRegions.x })
      .from(photoBlurRegions)
      .where(eq(photoBlurRegions.photoId, photo.id));
    expect(regions.map(({ x }) => x).sort()).toEqual([0.1, 0.5]);

    await expect(setBlurRegions(orm(), storage, photo.id, [{ ...other, x: 2 }])).rejects.toThrow();
    const [unchanged] = await orm().select().from(photos).where(eq(photos.id, photo.id));
    expect(unchanged?.imageKey).toBe(updated?.imageKey);
    expect(await getBucket().listKeys()).toEqual(keys);
  });
});
