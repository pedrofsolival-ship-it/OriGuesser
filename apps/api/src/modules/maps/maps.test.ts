import { fitAffine, haversineMeters } from '@origuesser/shared';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { createMapDerivative, MAP_MAX_BYTES, MAP_MAX_SIDE } from './derivative';
import { readWorldFile } from './world-file';

const IMAGE = { widthPx: 3000, heightPx: 2000 };

/** *World file* sem rotação, com o centro do primeiro píxel em (x, y) e 0,5 m por píxel. */
const worldFile = (x: number, y: number) =>
  ['0.5', '0', '0', '-0.5', String(x), String(y)].join('\n');

describe('readWorldFile', () => {
  // Valores de referência calculados com o PROJ 9.8.1 (pyproj 3.8.0).
  it.each([
    [3763, 'Porto', -40108.124, 164601.944, 41.1496, -8.6109],
    [3763, 'Lisboa', -87503.439, -104538.892, 38.7223, -9.1393],
    [5016, 'Funchal', 319537.197, 3614077.792, 32.6496, -16.9241],
    [5015, 'Ponta Delgada', 617296.824, 4177935.461, 37.7412, -25.6687],
    [32629, 'Porto', 532649.838, 4555437.249, 41.1496, -8.6109],
    [3857, 'Funchal', -1883982.194, 3848886.049, 32.6496, -16.9241],
  ])('places EPSG:%i (%s) within 1 cm of PROJ', (epsg, _place, x, y, lat, lng) => {
    // O canto superior esquerdo fica meio píxel (0,25 m) para fora do centro indicado no ficheiro.
    const [corner] = readWorldFile(worldFile(x + 0.25, y - 0.25), epsg, IMAGE);
    if (corner === undefined) throw new Error('missing corner');
    expect(haversineMeters(corner.latLng, { lat, lng })).toBeLessThan(0.01);
    const { residualErrorMeters } = fitAffine(readWorldFile(worldFile(x, y), epsg, IMAGE));
    expect(residualErrorMeters).toBeLessThan(0.1);
  });

  it('follows the rotation of the file', () => {
    // 0,5 m por píxel, rodado 10 graus.
    const [cos, sin] = [0.5 * Math.cos(Math.PI / 18), 0.5 * Math.sin(Math.PI / 18)];
    const text = [cos, sin, sin, -cos, -40108.124, 164601.944].join('\r\n');
    const [topLeft, topRight] = readWorldFile(text, 3763, IMAGE);
    if (topLeft === undefined || topRight === undefined) throw new Error('missing corner');
    expect(haversineMeters(topLeft.latLng, topRight.latLng)).toBeCloseTo(1500, -1);
    expect(topRight.latLng.lat).toBeGreaterThan(topLeft.latLng.lat);
  });

  it('accepts a decimal comma', () => {
    const text = worldFile(319537.197, 3614077.792).replaceAll('.', ',');
    expect(readWorldFile(text, 5016, IMAGE)[0]?.latLng.lat).toBeCloseTo(32.6496, 4);
  });

  it.each([
    ['five lines', '1\n0\n0\n-1\n5', 3763, /six lines/],
    ['text', 'a\nb\nc\nd\ne\nf', 3763, /six lines/],
    ['an unknown system', worldFile(1, 1), 20790, /EPSG:20790 is not supported/],
    ['metres given as degrees', worldFile(319537, 3614077), 4326, /do not belong/],
  ])('rejects %s', (_label, text, epsg, message) => {
    expect(() => readWorldFile(text, epsg, IMAGE)).toThrow(message);
  });
});

describe('createMapDerivative', { timeout: 30_000 }, () => {
  /** Mapa sintético: áreas lisas e traços finos. */
  const drawing = (width: number, height: number) =>
    sharp(
      Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}">
        <rect width="100%" height="100%" fill="#fc6"/>
        ${Array.from({ length: 60 }, (_, i) => `<path d="M${String(i * 17)} 0L${String((i * 7919) % width)} ${String(height)}" stroke="#000" stroke-width="3"/>`).join('')}
      </svg>`),
    );

  it('keeps an A4 map at 300 dpi below 2 MB, with the same size', async () => {
    const original = await drawing(3508, 2480).png().toBuffer();
    const map = await createMapDerivative(original);
    expect(map.file.length).toBeLessThanOrEqual(MAP_MAX_BYTES);
    expect(map).toMatchObject({ widthPx: 3508, heightPx: 2480 });
    expect(await sharp(map.file).metadata()).toMatchObject({ width: 3508, height: 2480 });
  });

  it('limits the side, keeps the proportions and reports the original size', async () => {
    const map = await createMapDerivative(await drawing(6000, 3000).png().toBuffer());
    expect(map).toMatchObject({ widthPx: 6000, heightPx: 3000 });
    expect(await sharp(map.file).metadata()).toMatchObject({
      width: MAP_MAX_SIDE,
      height: MAP_MAX_SIDE / 2,
    });
  });

  it('falls back to a lossy image when needed', async () => {
    const noise = sharp({
      create: {
        width: 1500,
        height: 1500,
        channels: 3,
        background: '#888',
        noise: { type: 'gaussian', mean: 128, sigma: 40 },
      },
    });
    const map = await createMapDerivative(await noise.png().toBuffer());
    expect(map.file.length).toBeLessThanOrEqual(MAP_MAX_BYTES);
  });
});
