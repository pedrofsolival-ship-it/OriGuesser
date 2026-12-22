import type { ControlPoint, PixelPoint } from '@origuesser/shared';
import proj4 from 'proj4';

/**
 * Sistemas de coordenadas aceites, por código EPSG. Definições confirmadas com a base de dados EPSG do PROJ 9.8.1. O
 * ETRS89, o PTRA08 e o WGS84 diferem menos de um metro, por isso não há mudança de datum.
 */
export const PROJECTIONS: Readonly<
  Record<number, { readonly name: string; readonly proj: string }>
> = {
  3763: {
    name: 'ETRS89 / Portugal TM06 (continente)',
    proj: '+proj=tmerc +lat_0=39.6682583333333 +lon_0=-8.13310833333333 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +units=m +no_defs',
  },
  5014: {
    name: 'PTRA08 / UTM 25N (Açores, grupo ocidental)',
    proj: '+proj=utm +zone=25 +ellps=GRS80 +units=m +no_defs',
  },
  5015: {
    name: 'PTRA08 / UTM 26N (Açores, grupos central e oriental)',
    proj: '+proj=utm +zone=26 +ellps=GRS80 +units=m +no_defs',
  },
  5016: {
    name: 'PTRA08 / UTM 28N (Madeira)',
    proj: '+proj=utm +zone=28 +ellps=GRS80 +units=m +no_defs',
  },
  32628: { name: 'WGS 84 / UTM 28N', proj: '+proj=utm +zone=28 +datum=WGS84 +units=m +no_defs' },
  32629: { name: 'WGS 84 / UTM 29N', proj: '+proj=utm +zone=29 +datum=WGS84 +units=m +no_defs' },
  3857: {
    name: 'WGS 84 / Pseudo-Mercator',
    proj: '+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +no_defs',
  },
  4326: { name: 'WGS 84 (graus)', proj: '+proj=longlat +datum=WGS84 +no_defs' },
};

/** O ficheiro de georreferenciação não pode ser usado. */
export class WorldFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorldFileError';
  }
}

/**
 * Converte um *world file* (`.pgw`, `.jgw` ou `.tfw`) em quatro pontos de controlo, nos cantos da imagem.
 *
 * @param text Conteúdo do ficheiro: seis números, um por linha.
 * @param epsg Código do sistema de coordenadas do ficheiro (ver {@link PROJECTIONS}).
 * @throws WorldFileError Se o ficheiro ou o código não forem válidos, ou se não corresponderem um ao outro.
 */
export function readWorldFile(
  text: string,
  epsg: number,
  image: { readonly widthPx: number; readonly heightPx: number },
): ControlPoint[] {
  const projection = PROJECTIONS[epsg];
  if (projection === undefined) {
    const supported = Object.keys(PROJECTIONS).join(', ');
    throw new WorldFileError(`EPSG:${String(epsg)} is not supported. Use one of: ${supported}.`);
  }
  const lines = text.trim().split(/\s*\r?\n\s*/);
  // Alguns programas usam a vírgula decimal.
  const values = lines.map((line) => Number(line.replace(',', '.')));
  const [a, d, b, e, c, f] = values;
  if (
    lines.length !== 6 ||
    !values.every(Number.isFinite) ||
    lines.includes('') ||
    a === undefined ||
    b === undefined ||
    c === undefined ||
    d === undefined ||
    e === undefined ||
    f === undefined
  ) {
    throw new WorldFileError('A world file must have six lines, with one number each.');
  }

  const inverse = proj4(projection.proj);
  const place = (pixel: PixelPoint): ControlPoint => {
    // Os valores do ficheiro referem-se ao centro do primeiro píxel, e os nossos píxeis contam-se a partir do canto.
    const column = pixel.x - 0.5;
    const row = pixel.y - 0.5;
    const [lng, lat] = inverse.inverse([a * column + b * row + c, d * column + e * row + f]);
    if (
      !Number.isFinite(lng) ||
      !Number.isFinite(lat) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      throw new WorldFileError(`The coordinates do not belong to EPSG:${String(epsg)}.`);
    }
    return { pixel, latLng: { lat, lng } };
  };
  const { widthPx: x, heightPx: y } = image;
  return [place({ x: 0, y: 0 }), place({ x, y: 0 }), place({ x, y }), place({ x: 0, y })];
}
