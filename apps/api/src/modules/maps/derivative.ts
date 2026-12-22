import { openImage, processImage } from '../../infra/images';

/** Lado maior da imagem publicada: o limite de textura de muitos telemóveis. */
export const MAP_MAX_SIDE = 4096;
/** Tamanho máximo da imagem publicada (MAP-03), em bytes. */
export const MAP_MAX_BYTES = 2_000_000;

/** Imagem de um mapa pronta a publicar. */
export interface PublishedMap {
  readonly file: Uint8Array<ArrayBuffer>;
  readonly contentType: 'image/webp';
  /** Dimensões da imagem original, a que se referem os pontos de controlo. */
  readonly widthPx: number;
  readonly heightPx: number;
}

/**
 * Gera a imagem do mapa a publicar, sem metadados e com as mesmas proporções: os cantos georreferenciados continuam
 * válidos. Usa compressão sem perdas, a melhor para traços finos, e só passa a ter perdas, e depois a encolher, se
 * exceder o limite.
 *
 * @throws ImageError Se o ficheiro não for uma imagem JPEG, PNG ou TIFF legível.
 */
export async function createMapDerivative(original: Uint8Array): Promise<PublishedMap> {
  return processImage(async () => {
    // Sem corrigir a orientação EXIF: a georreferenciação refere-se aos píxeis tal como estão no ficheiro.
    const { width, height } = await openImage(original, { tiff: true }).metadata();
    const render = (side: number) =>
      openImage(original, { tiff: true })
        .resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true })
        .toColourspace('srgb');
    let file = await render(MAP_MAX_SIDE).webp({ lossless: true }).toBuffer();
    let side = Math.min(MAP_MAX_SIDE, Math.max(width, height));
    while (file.length > MAP_MAX_BYTES) {
      file = await render(side).webp({ quality: 80, smartSubsample: true }).toBuffer();
      side = Math.round(side * 0.8);
    }
    return {
      file: new Uint8Array(file),
      contentType: 'image/webp',
      widthPx: width,
      heightPx: height,
    };
  });
}
