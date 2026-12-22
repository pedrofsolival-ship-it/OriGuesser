import exifr from 'exifr';
import sharp, { type Exif, type Region } from 'sharp';
import { describe, expect, it } from 'vitest';
import { createPhotoDerivative, PHOTO_MAX_SIDE } from './derivative';
import { readPhotoMetadata } from './exif';

const gps = (
  [latRef, lat, lngRef, lng]: readonly [string, string, string, string],
  extra: Record<string, string> = {},
): Exif => ({
  IFD3: {
    GPSLatitudeRef: latRef,
    GPSLatitude: lat,
    GPSLongitudeRef: lngRef,
    GPSLongitude: lng,
    ...extra,
  },
});
const FUNCHAL = ['N', '32/1 39/1 0/1', 'W', '16/1 54/1 36/1'] as const;

const jpegWith = (exif: Exif) =>
  sharp({ create: { width: 30, height: 20, channels: 3, background: '#888' } })
    .withExif(exif)
    .jpeg()
    .toBuffer();

describe('readPhotoMetadata', () => {
  it.each([
    ['north and west', FUNCHAL, 32.65, -16.91],
    ['south and east', ['S', '33/1 51/1 0/1', 'E', '151/1 12/1 36/1'] as const, -33.85, 151.21],
  ])('reads a position in the %s hemispheres', async (_label, values, lat, lng) => {
    const { position } = await readPhotoMetadata(await jpegWith(gps(values)));
    expect(position?.lat).toBeCloseTo(lat, 6);
    expect(position?.lng).toBeCloseTo(lng, 6);
  });

  it('reads the direction and the date with its time zone', async () => {
    const file = await jpegWith({
      ...gps(FUNCHAL, { GPSImgDirectionRef: 'T', GPSImgDirection: '1235/10' }),
      IFD2: { DateTimeOriginal: '2026:05:01 10:20:30', OffsetTimeOriginal: '+01:00' },
    });
    expect(await readPhotoMetadata(file)).toMatchObject({
      headingDegrees: 123.5,
      takenAt: new Date('2026-05-01T09:20:30Z'),
    });
  });

  it('ignores ambiguous values: magnetic direction and date without time zone', async () => {
    const file = await jpegWith({
      ...gps(FUNCHAL, { GPSImgDirectionRef: 'M', GPSImgDirection: '10/1' }),
      IFD2: { DateTimeOriginal: '2026:05:01 10:20:30' },
    });
    expect(await readPhotoMetadata(file)).toMatchObject({ headingDegrees: null, takenAt: null });
  });

  it('has no position without GPS, without signal (0, 0) or with an unreadable file', async () => {
    const files = [
      await jpegWith({ IFD0: { Make: 'Camera' } }),
      await jpegWith(gps(['N', '0/1 0/1 0/1', 'E', '0/1 0/1 0/1'])),
      new Uint8Array([1, 2, 3]),
    ];
    for (const file of files) expect((await readPhotoMetadata(file)).position).toBeNull();
  });
});

/** Riscas verticais pretas e brancas, com 4 píxeis cada: muito contraste, como os caracteres de uma matrícula. */
function stripes(width: number, height: number) {
  const data = Buffer.alloc(width * height * 3);
  for (let index = 0; index < width * height; index += 1) {
    data.fill(((index % width) >> 2) % 2 === 0 ? 0 : 255, index * 3, index * 3 + 3);
  }
  return sharp(data, { raw: { width, height, channels: 3 } });
}

/** Diferença entre o píxel mais claro e o mais escuro de uma zona. */
async function contrast(file: Uint8Array, box: Region): Promise<number> {
  const { channels } = await sharp(await sharp(file).extract(box).png().toBuffer()).stats();
  return Math.max(...channels.map(({ min, max }) => max - min));
}

describe('createPhotoDerivative', () => {
  it('removes every trace of metadata, including the position', async () => {
    const original = await sharp(await jpegWith(gps(FUNCHAL)))
      .keepMetadata()
      .withXmp('<x:xmpmeta xmlns:x="adobe:ns:meta/"><secret/></x:xmpmeta>')
      .jpeg()
      .toBuffer();
    expect((await sharp(original).metadata()).xmp).toBeDefined();

    const { file, contentType } = await createPhotoDerivative(original, []);
    expect(contentType).toBe('image/webp');
    const metadata = await sharp(file).metadata();
    expect(metadata.format).toBe('webp');
    for (const key of ['exif', 'xmp', 'iptc', 'icc'] as const)
      expect(metadata[key]).toBeUndefined();
    const all: unknown = await exifr
      .parse(await sharp(file).jpeg().toBuffer(), true)
      .catch(() => undefined);
    expect(JSON.stringify(all ?? {})).not.toMatch(/GPS|latitude|secret/i);
  });

  it('applies the orientation and limits the size without enlarging', async () => {
    const big = await sharp({
      create: { width: 4000, height: 2000, channels: 3, background: 'red' },
    })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    const rotated = await sharp((await createPhotoDerivative(big, [])).file).metadata();
    expect([rotated.width, rotated.height]).toEqual([PHOTO_MAX_SIDE / 2, PHOTO_MAX_SIDE]);

    const small = await createPhotoDerivative(await stripes(64, 32).png().toBuffer(), []);
    expect(await sharp(small.file).metadata()).toMatchObject({ width: 64, height: 32 });
  });

  it('destroys the detail inside the regions and keeps it outside', async () => {
    const original = await stripes(400, 200).png().toBuffer();
    const region = { x: 0.25, y: 0.25, width: 0.25, height: 0.5 };
    const { file } = await createPhotoDerivative(original, [region]);
    expect(await contrast(file, { left: 102, top: 52, width: 96, height: 96 })).toBeLessThan(60);
    expect(await contrast(file, { left: 220, top: 50, width: 96, height: 96 })).toBeGreaterThan(
      200,
    );
  });

  it('blurs the place seen by the person when the photo is rotated', async () => {
    const original = await stripes(400, 200).withMetadata({ orientation: 3 }).png().toBuffer();
    // Canto superior esquerdo da imagem já direita.
    const { file } = await createPhotoDerivative(original, [
      { x: 0, y: 0, width: 0.25, height: 0.5 },
    ]);
    expect(await contrast(file, { left: 2, top: 2, width: 96, height: 96 })).toBeLessThan(60);
    expect(await contrast(file, { left: 302, top: 102, width: 96, height: 96 })).toBeGreaterThan(
      200,
    );
  });

  it('accepts regions on the edge and smaller than a pixel', async () => {
    const original = await stripes(40, 20).png().toBuffer();
    const { file } = await createPhotoDerivative(original, [
      { x: 1, y: 1, width: 1, height: 1 },
      { x: 0.5, y: 0.5, width: 0.0001, height: 0.0001 },
      { x: 0.9, y: 0, width: 1, height: 1 },
    ]);
    expect(await sharp(file).metadata()).toMatchObject({ width: 40, height: 20 });
  });

  it('rejects a file that is not a photo', async () => {
    await expect(createPhotoDerivative(new Uint8Array([1, 2, 3]), [])).rejects.toMatchObject({
      reason: 'unsupported_type',
    });
  });
});
