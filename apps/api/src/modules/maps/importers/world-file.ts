import type { ControlPoint } from '@origuesser/shared';
import { cornerPoints, MapImportError } from './imported-map';
import { createUnprojector } from './projections';

/**
 * Converte um *world file* (`.pgw`, `.jgw` ou `.tfw`) em quatro pontos de controlo, nos cantos da imagem.
 *
 * @param text Conteúdo do ficheiro: seis números, um por linha.
 * @param epsg Código do sistema de coordenadas do ficheiro (ver `PROJECTIONS`).
 * @throws MapImportError Se o ficheiro ou o código não forem válidos, ou se não corresponderem um ao outro.
 */
export function readWorldFile(
  text: string,
  epsg: number,
  size: { readonly width: number; readonly height: number },
): ControlPoint[] {
  const unproject = createUnprojector(epsg);
  const lines = text.trim().split(/\s*\r?\n\s*/);
  // Alguns programas usam a vírgula decimal.
  const values = lines.map((line) => (line === '' ? Number.NaN : Number(line.replace(',', '.'))));
  if (values.length !== 6 || !values.every(Number.isFinite)) {
    throw new MapImportError('A world file must have six lines, with one number each.');
  }
  const [a = 0, d = 0, b = 0, e = 0, c = 0, f = 0] = values;
  // Os valores do ficheiro referem-se ao centro do primeiro píxel, e os nossos píxeis contam-se a partir do canto.
  return cornerPoints(size, (x, y) =>
    unproject(a * (x - 0.5) + b * (y - 0.5) + c, d * (x - 0.5) + e * (y - 0.5) + f),
  );
}
