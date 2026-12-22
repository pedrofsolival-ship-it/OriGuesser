import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { createMapDerivative, MAP_MAX_BYTES, MAP_MAX_SIDE } from './derivative';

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
