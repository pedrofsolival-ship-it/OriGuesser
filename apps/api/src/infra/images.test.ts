import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { detectImageType, openImage, processImage } from './images';

const bytes = (text: string) => new Uint8Array(Buffer.from(text, 'latin1'));
const pixel = sharp({ create: { width: 1, height: 1, channels: 3, background: '#000' } });

describe('detectImageType', () => {
  it('recognizes JPEG and PNG by their content', async () => {
    expect(detectImageType(await pixel.clone().jpeg().toBuffer())).toEqual({
      contentType: 'image/jpeg',
      extension: 'jpg',
    });
    expect(detectImageType(await pixel.clone().png().toBuffer()).extension).toBe('png');
  });

  it('accepts TIFF only when asked', async () => {
    const tiff = await pixel.clone().tiff().toBuffer();
    expect(() => detectImageType(tiff)).toThrow(/Only JPEG and PNG/);
    expect(detectImageType(tiff, { tiff: true }).contentType).toBe('image/tiff');
  });

  it.each([
    ['unsupported_type', '<svg xmlns="http://www.w3.org/2000/svg"/>'],
    ['unsupported_type', '%PDF-1.7'],
    ['unsupported_type', 'GIF89a'],
    ['unsupported_type', ''],
    ['heic', '\0\0\0\x18ftypheic\0\0\0\0'],
  ])('rejects %s content', (reason, content) => {
    expect(() => detectImageType(bytes(content))).toThrow(
      expect.objectContaining({ name: 'ImageError', reason }) as Error,
    );
  });
});

describe('processImage', () => {
  it('reports a damaged file without exposing the library error', async () => {
    const jpeg = await pixel.clone().jpeg().toBuffer();
    await expect(
      processImage(() => openImage(jpeg.subarray(0, 40)).toBuffer()),
    ).rejects.toMatchObject({ reason: 'unreadable' });
  });
});
