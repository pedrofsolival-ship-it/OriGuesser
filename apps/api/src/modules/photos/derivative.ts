import type { BlurRegion } from '@origuesser/shared';
import sharp from 'sharp';
import { openImage, processImage } from '../../infra/images';

/** Lado maior da imagem publicada, em píxeis. */
export const PHOTO_MAX_SIDE = 1920;

/**
 * Número máximo de cores guardadas em cada lado de uma região desfocada. Tão poucas não permitem reconstituir uma
 * matrícula nem um rosto, mesmo conhecendo o método (ver ADR-0003).
 */
const BLUR_CELLS = 3;

/** Imagem pronta a publicar. */
export interface PublishedImage {
  readonly file: Uint8Array<ArrayBuffer>;
  readonly contentType: 'image/webp';
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Retângulo em píxeis, arredondado para fora e cortado pelos limites da imagem. */
function toBox(region: BlurRegion, width: number, height: number): Box {
  const left = Math.min(width - 1, Math.floor(region.x * width));
  const top = Math.min(height - 1, Math.floor(region.y * height));
  const right = Math.min(width, Math.max(left + 1, Math.ceil((region.x + region.width) * width)));
  const bottom = Math.min(
    height,
    Math.max(top + 1, Math.ceil((region.y + region.height) * height)),
  );
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * Gera a imagem a publicar: orientação corrigida, tamanho limitado, regiões desfocadas e sem nenhum metadado (nem
 * coordenadas, nem data, nem equipamento). É a única versão da fotografia que alguma vez sai do servidor.
 *
 * @throws ImageError Se o ficheiro não for uma imagem JPEG ou PNG legível.
 */
export async function createPhotoDerivative(
  original: Uint8Array,
  regions: readonly BlurRegion[],
): Promise<PublishedImage> {
  return processImage(async () => {
    const { data, info } = await openImage(original)
      .autoOrient()
      .resize({
        width: PHOTO_MAX_SIDE,
        height: PHOTO_MAX_SIDE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .flatten({ background: '#ffffff' })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true });
    const raw = { width: info.width, height: info.height, channels: info.channels };

    const patches = await Promise.all(
      regions.map(async (region) => {
        const box = toBox(region, info.width, info.height);
        // A redução deita fora a informação; a ampliação só espalha as poucas cores que restam.
        const cells = await sharp(data, { raw })
          .extract(box)
          .resize(Math.min(BLUR_CELLS, box.width), Math.min(BLUR_CELLS, box.height), {
            fit: 'fill',
            kernel: 'cubic',
          })
          .png()
          .toBuffer();
        const input = await sharp(cells)
          .resize(box.width, box.height, { fit: 'fill', kernel: 'cubic' })
          .png()
          .toBuffer();
        return { input, left: box.left, top: box.top };
      }),
    );
    // Sem `withMetadata`, o sharp não copia EXIF, XMP, IPTC nem o perfil de cor.
    const file = await sharp(data, { raw }).composite(patches).webp({ quality: 82 }).toBuffer();
    return { file: new Uint8Array(file), contentType: 'image/webp' };
  });
}
