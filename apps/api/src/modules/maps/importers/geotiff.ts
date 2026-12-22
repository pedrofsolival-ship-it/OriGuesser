import type { ControlPoint } from '@origuesser/shared';
import { fromArrayBuffer, type GeoTIFFImage } from 'geotiff';
import { cornerPoints, MapImportError } from './imported-map';
import { createUnprojector } from './projections';

/** Valor de `GTRasterTypeGeoKey` quando as coordenadas são do centro do píxel e não do canto. */
const PIXEL_IS_POINT = 2;
/** Código EPSG que significa «definido pelo utilizador». */
const USER_DEFINED = 32767;

async function readNumbers(image: GeoTIFFImage, tag: string): Promise<number[]> {
  const directory = image.fileDirectory;
  if (!directory.hasTag(tag as Parameters<typeof directory.hasTag>[0])) return [];
  const value: unknown = await directory.loadValue(
    tag as Parameters<typeof directory.loadValue>[0],
  );
  return Array.from(value as ArrayLike<number>, Number);
}

/**
 * Lê a georreferenciação interna de um GeoTIFF: escala e ponto de ancoragem, matriz de transformação ou pontos de
 * controlo soltos.
 *
 * @param epsg Sistema de coordenadas, a indicar só se o ficheiro não o trouxer.
 * @throws MapImportError Se o ficheiro não estiver georreferenciado, ou se o sistema não for aceite.
 */
export async function readGeoTiff(
  file: Uint8Array<ArrayBuffer>,
  epsg?: number,
): Promise<ControlPoint[]> {
  let image: GeoTIFFImage;
  try {
    const { buffer, byteOffset, byteLength } = file;
    const tiff = await fromArrayBuffer(buffer.slice(byteOffset, byteOffset + byteLength));
    image = await tiff.getImage();
  } catch {
    throw new MapImportError('The file is not a readable TIFF.');
  }
  const [scale, ties, matrix] = await Promise.all([
    readNumbers(image, 'ModelPixelScale'),
    readNumbers(image, 'ModelTiepoint'),
    readNumbers(image, 'ModelTransformation'),
  ]);
  if (matrix.length !== 16 && ties.length < 6) {
    throw new MapImportError('The TIFF has no georeferencing. Export it as a GeoTIFF.');
  }

  const keys = image.getGeoKeys() as Partial<Record<string, unknown>> | null;
  const code = epsg ?? keys?.['ProjectedCSTypeGeoKey'] ?? keys?.['GeographicTypeGeoKey'];
  if (typeof code !== 'number' || code === USER_DEFINED) {
    throw new MapImportError('The GeoTIFF does not name its coordinate system. Set "epsg".');
  }
  const unproject = createUnprojector(code);
  const offset = keys?.['GTRasterTypeGeoKey'] === PIXEL_IS_POINT ? 0.5 : 0;

  const size = { width: image.getWidth(), height: image.getHeight() };
  if (matrix.length === 16) {
    const [a = 0, b = 0, , c = 0, d = 0, e = 0, , f = 0] = matrix;
    return cornerPoints(size, (x, y) => {
      const [column, row] = [x - offset, y - offset];
      return unproject(a * column + b * row + c, d * column + e * row + f);
    });
  }
  const [scaleX = 0, scaleY = 0] = scale;
  if (scaleX > 0 && scaleY > 0) {
    const [column = 0, row = 0, , x0 = 0, y0 = 0] = ties;
    return cornerPoints(size, (x, y) =>
      unproject(x0 + (x - offset - column) * scaleX, y0 - (y - offset - row) * scaleY),
    );
  }
  // Pontos soltos: seis valores por ponto (coluna, linha, 0, x, y, z).
  return Array.from({ length: Math.floor(ties.length / 6) }, (_, index) => {
    const [column = 0, row = 0, , x = 0, y = 0] = ties.slice(index * 6);
    return { pixel: { x: column + offset, y: row + offset }, latLng: unproject(x, y) };
  });
}
