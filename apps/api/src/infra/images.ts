import sharp, { type Sharp } from 'sharp';

/** Dimensão máxima aceite, em píxeis: folgada para um A3 a 600 ppp, e trava imagens feitas para esgotar a memória. */
const MAX_INPUT_PIXELS = 100_000_000;

/** A imagem não pode ser usada. A mensagem não traz dados do ficheiro. */
export class ImageError extends Error {
  readonly reason: 'unsupported_type' | 'heic' | 'unreadable';

  constructor(reason: ImageError['reason'], message: string) {
    super(message);
    this.name = 'ImageError';
    this.reason = reason;
  }
}

/** Tipo de imagem aceite num carregamento. */
export interface ImageType {
  readonly contentType: 'image/jpeg' | 'image/png';
  readonly extension: 'jpg' | 'png';
}

const HEIF_BRANDS: readonly string[] = ['heic', 'heix', 'hevc', 'heim', 'heis', 'mif1', 'msf1'];

/**
 * Reconhece o tipo pelo conteúdo, nunca pelo nome do ficheiro. Verifica-se antes de abrir a imagem, para nenhum outro
 * descodificador (SVG ou PDF, por exemplo) chegar a receber conteúdo de fora.
 *
 * @throws ImageError Se não for JPEG nem PNG.
 */
export function detectImageType(file: Uint8Array): ImageType {
  const header = Buffer.from(file.subarray(0, 12));
  if (header.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return { contentType: 'image/jpeg', extension: 'jpg' };
  }
  if (header.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    return { contentType: 'image/png', extension: 'png' };
  }
  const isHeif =
    header.toString('latin1', 4, 8) === 'ftyp' &&
    HEIF_BRANDS.includes(header.toString('latin1', 8, 12));
  if (isHeif) throw new ImageError('heic', 'HEIC is not supported. Convert the photo to JPEG.');
  throw new ImageError('unsupported_type', 'Only JPEG and PNG images are accepted.');
}

/** Abre uma imagem JPEG ou PNG para processamento. */
export function openImage(file: Uint8Array): Sharp {
  detectImageType(file);
  return sharp(file, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' });
}

/** Executa um processamento, convertendo as falhas de leitura em {@link ImageError}. */
export async function processImage<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ImageError) throw error;
    throw new ImageError('unreadable', 'The image is damaged or too large.');
  }
}
