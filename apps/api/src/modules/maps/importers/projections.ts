import type { LatLng } from '@origuesser/shared';
import proj4 from 'proj4';
import { MapImportError } from './imported-map';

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
  4258: { name: 'ETRS89 (graus)', proj: '+proj=longlat +ellps=GRS80 +no_defs' },
  4326: { name: 'WGS 84 (graus)', proj: '+proj=longlat +datum=WGS84 +no_defs' },
};

/**
 * Conversor das coordenadas de um sistema para WGS84.
 *
 * @throws MapImportError Se o sistema não for aceite; o conversor lança-o se as coordenadas não lhe pertencerem.
 */
export function createUnprojector(epsg: number): (x: number, y: number) => LatLng {
  const projection = PROJECTIONS[epsg];
  if (projection === undefined) {
    const supported = Object.keys(PROJECTIONS).join(', ');
    throw new MapImportError(`EPSG:${String(epsg)} is not supported. Use one of: ${supported}.`);
  }
  const converter = proj4(projection.proj);
  return (x, y) => {
    const [lng, lat] = converter.inverse([x, y]);
    const valid = Number.isFinite(lng) && Number.isFinite(lat);
    if (!valid || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      throw new MapImportError(`The coordinates do not belong to EPSG:${String(epsg)}.`);
    }
    return { lat, lng };
  };
}
