import type { ImageCorners, LatLng } from '@origuesser/shared';
import { customType } from 'drizzle-orm/pg-core';

const WGS84 = 4326;
const [POINT, POLYGON] = [1, 3];
/** Indicador, no tipo do EWKB, de que se segue o sistema de coordenadas. */
const HAS_SRID = 0x20000000;

/** Lê as coordenadas do EWKB em hexadecimal que o PostGIS devolve (ponto, ou polígono com um só anel). */
export function parseEwkb(hex: string): LatLng[] {
  const buffer = Buffer.from(hex, 'hex');
  let offset = 1;
  const little = buffer.readUInt8(0) === 1;
  const uint32 = (): number => {
    const value = little ? buffer.readUInt32LE(offset) : buffer.readUInt32BE(offset);
    offset += 4;
    return value;
  };
  const double = (): number => {
    const value = little ? buffer.readDoubleLE(offset) : buffer.readDoubleBE(offset);
    offset += 8;
    return value;
  };
  const type = uint32();
  if ((type & HAS_SRID) !== 0) uint32();
  const kind = type & 0xff;
  if (kind !== POINT && kind !== POLYGON) {
    throw new Error(`Unsupported geometry type ${String(kind)}.`);
  }
  if (kind === POLYGON && uint32() !== 1) throw new Error('Expected a polygon with one ring.');
  const count = kind === POINT ? 1 : uint32();
  return Array.from({ length: count }, () => {
    const lng = double();
    return { lng, lat: double() };
  });
}

const ewkt = (text: string): string => `SRID=${String(WGS84)};${text}`;
const pair = ({ lat, lng }: LatLng): string => `${String(lng)} ${String(lat)}`;

/** Ponto em WGS84. */
export const point = customType<{ data: LatLng; driverData: string }>({
  dataType: () => `geometry(Point,${String(WGS84)})`,
  toDriver: (value) => ewkt(`POINT(${pair(value)})`),
  fromDriver(value) {
    const [only] = parseEwkb(value);
    if (only === undefined) throw new Error('Expected a point.');
    return only;
  },
});

/** Contorno de uma imagem em WGS84, com os cantos pela ordem de `ImageCorners`. */
export const imageOutline = customType<{ data: ImageCorners; driverData: string }>({
  dataType: () => `geometry(Polygon,${String(WGS84)})`,
  toDriver: (corners) => ewkt(`POLYGON((${[...corners, corners[0]].map(pair).join(',')}))`),
  fromDriver(value) {
    const [a, b, c, d, closing] = parseEwkb(value);
    if (!a || !b || !c || !d || !closing) throw new Error('Expected a polygon with four corners.');
    return [a, b, c, d];
  },
});
