import {
  EARTH_MEAN_RADIUS_METERS,
  fitAffine,
  LatLngSchema,
  type ControlPoint,
  type LatLng,
} from '@origuesser/shared';
import { XMLParser } from 'fast-xml-parser';
import { unzipSync, strFromU8 } from 'fflate';
import sharp from 'sharp';
import { MAX_INPUT_PIXELS, openImage, processImage } from '../../../infra/images';
import { cornerPoints, MapImportError, type ImportedMap } from './imported-map';

/** Limites do conteúdo descomprimido, contra ficheiros feitos para esgotar a memória. */
const MAX_ENTRIES = 2_000;
const MAX_UNZIPPED_BYTES = 300_000_000;

/** Desvio máximo, em píxeis, para dois mosaicos se considerarem alinhados. */
const MAX_TILE_SKEW_PX = 2;

type Quad = readonly [topLeft: LatLng, topRight: LatLng, bottomRight: LatLng, bottomLeft: LatLng];

interface Overlay {
  readonly image: Uint8Array;
  readonly width: number;
  readonly height: number;
  readonly corners: Quad;
}

function unzip(file: Uint8Array): Record<string, Uint8Array> {
  let entries = 0;
  let bytes = 0;
  try {
    return unzipSync(file, {
      filter({ originalSize }) {
        entries += 1;
        bytes += originalSize;
        if (entries > MAX_ENTRIES || bytes > MAX_UNZIPPED_BYTES) {
          throw new MapImportError('The KMZ is too large.');
        }
        return true;
      },
    });
  } catch (error) {
    if (error instanceof MapImportError) throw error;
    throw new MapImportError('The file is not a readable KMZ.');
  }
}

type Node = Readonly<Record<string, unknown>>;
const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null;

/** Todos os elementos com este nome, a qualquer profundidade e pela ordem do documento. */
function findAll(node: unknown, name: string): unknown[] {
  if (Array.isArray(node)) return node.flatMap((item) => findAll(item, name));
  if (!isNode(node)) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    key === name ? (Array.isArray(value) ? (value as unknown[]) : [value]) : findAll(value, name),
  );
}

function parseLatLng(lat: number, lng: number): LatLng {
  const parsed = LatLngSchema.safeParse({ lat, lng });
  if (!parsed.success) throw new MapImportError('The KMZ has invalid coordinates.');
  return parsed.data;
}

/** Cantos de um `LatLonBox`: retângulo rodado em torno do centro, no sentido contrário ao dos ponteiros do relógio. */
function boxCorners(box: Node): Quad {
  const read = (name: string): number => {
    const value = box[name];
    return typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN;
  };
  const [north, south, east, west] = [read('north'), read('south'), read('east'), read('west')];
  const angle = box['rotation'] === undefined ? 0 : (read('rotation') * Math.PI) / 180;
  if (!(north > south) || !(east > west) || !Number.isFinite(angle)) {
    throw new MapImportError('The KMZ has an invalid LatLonBox.');
  }
  const center = { lat: (north + south) / 2, lng: (east + west) / 2 };
  const metersPerLat = (EARTH_MEAN_RADIUS_METERS * Math.PI) / 180;
  const metersPerLng = metersPerLat * Math.cos((center.lat * Math.PI) / 180);
  // A rotação é no terreno: em graus deformaria o retângulo.
  const corner = (sideX: number, sideY: number): LatLng => {
    const x = (sideX * (east - west) * metersPerLng) / 2;
    const y = (sideY * (north - south) * metersPerLat) / 2;
    return parseLatLng(
      center.lat + (x * Math.sin(angle) + y * Math.cos(angle)) / metersPerLat,
      center.lng + (x * Math.cos(angle) - y * Math.sin(angle)) / metersPerLng,
    );
  };
  return [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)];
}

/** Cantos de um `gx:LatLonQuad`, que começa no canto inferior esquerdo e segue o sentido contrário ao do relógio. */
function quadCorners(coordinates: unknown): Quad {
  const points = (typeof coordinates === 'string' ? coordinates.trim().split(/\s+/) : []).map(
    (tuple) => {
      const [lng = Number.NaN, lat = Number.NaN] = tuple.split(',').map(Number);
      return parseLatLng(lat, lng);
    },
  );
  const [bottomLeft, bottomRight, topRight, topLeft, extra] = points;
  if (!bottomLeft || !bottomRight || !topRight || !topLeft || extra) {
    throw new MapImportError('The KMZ has an invalid LatLonQuad.');
  }
  return [topLeft, topRight, bottomRight, bottomLeft];
}

function findImage(files: Record<string, Uint8Array>, folder: string, href: unknown): Uint8Array {
  if (typeof href !== 'string' || /^[a-z]+:/i.test(href)) {
    throw new MapImportError('The KMZ must contain its images.');
  }
  const segments: string[] = [];
  for (const segment of `${folder}${href.trim().replaceAll('\\', '/')}`.split('/')) {
    if (segment === '..') segments.pop();
    else if (segment !== '.' && segment !== '') segments.push(segment);
  }
  const name = segments.join('/');
  const image = Object.hasOwn(files, name) ? files[name] : undefined;
  if (image === undefined) throw new MapImportError(`The KMZ does not contain "${name}".`);
  return image;
}

async function readOverlays(file: Uint8Array): Promise<Overlay[]> {
  const files = unzip(file);
  const kmlName =
    'doc.kml' in files
      ? 'doc.kml'
      : Object.keys(files).find((name) => name.toLowerCase().endsWith('.kml'));
  const kml = kmlName === undefined ? undefined : files[kmlName];
  if (kmlName === undefined || kml === undefined) {
    throw new MapImportError('The KMZ has no KML document.');
  }
  let document: unknown;
  try {
    // Sem prefixos (`gx:`), e tudo como texto: a conversão de números é nossa.
    document = new XMLParser({ removeNSPrefix: true, parseTagValue: false }).parse(strFromU8(kml));
  } catch {
    throw new MapImportError('The KML document of the KMZ is not valid.');
  }
  const elements = findAll(document, 'GroundOverlay').filter(isNode);
  if (elements.length === 0) {
    throw new MapImportError('The KMZ has no map image (GroundOverlay).');
  }
  const order = (element: Node) => Number(element['drawOrder'] ?? 0) || 0;
  const folder = kmlName.slice(0, kmlName.lastIndexOf('/') + 1);
  return Promise.all(
    elements
      .toSorted((a, b) => order(a) - order(b))
      .map(async (element) => {
        const { Icon: icon, LatLonBox: box, LatLonQuad: quad } = element;
        const image = findImage(files, folder, isNode(icon) ? icon['href'] : undefined);
        const { width, height } = await processImage(() => openImage(image).metadata());
        if (isNode(quad)) {
          return { image, width, height, corners: quadCorners(quad['coordinates']) };
        }
        if (!isNode(box)) throw new MapImportError('The KMZ has an image without position.');
        return { image, width, height, corners: boxCorners(box) };
      }),
  );
}

const pointsOf = ({ width, height, corners }: Overlay): ControlPoint[] => {
  const [topLeft, topRight, bottomRight, bottomLeft] = corners;
  return [
    { pixel: { x: 0, y: 0 }, latLng: topLeft },
    { pixel: { x: width, y: 0 }, latLng: topRight },
    { pixel: { x: width, y: height }, latLng: bottomRight },
    { pixel: { x: 0, y: height }, latLng: bottomLeft },
  ];
};

/** Junta os mosaicos numa só imagem, na grelha do mosaico com mais detalhe. */
async function joinTiles(overlays: readonly [Overlay, ...Overlay[]]): Promise<ImportedMap> {
  const density = ({ width, corners }: Overlay) =>
    width / Math.abs(corners[1].lng - corners[0].lng);
  const reference = overlays.reduce((best, item) => (density(item) > density(best) ? item : best));
  const grid = fitAffine(pointsOf(reference));

  const placed = overlays.map((overlay) => {
    const [topLeft, topRight, bottomRight, bottomLeft] = overlay.corners.map((corner) =>
      grid.toPixel(corner),
    );
    if (!topLeft || !topRight || !bottomRight || !bottomLeft) throw new Error('missing corner');
    const skew = Math.max(
      Math.abs(topLeft.y - topRight.y),
      Math.abs(bottomLeft.y - bottomRight.y),
      Math.abs(topLeft.x - bottomLeft.x),
      Math.abs(topRight.x - bottomRight.x),
    );
    if (skew > MAX_TILE_SKEW_PX || topRight.x <= topLeft.x || bottomLeft.y <= topLeft.y) {
      throw new MapImportError('The images of the KMZ are not aligned with each other.');
    }
    const [left, top] = [Math.round(topLeft.x), Math.round(topLeft.y)];
    return {
      image: overlay.image,
      left,
      top,
      width: Math.max(1, Math.round(bottomRight.x) - left),
      height: Math.max(1, Math.round(bottomRight.y) - top),
    };
  });
  const left = Math.min(...placed.map((tile) => tile.left));
  const top = Math.min(...placed.map((tile) => tile.top));
  const width = Math.max(...placed.map((tile) => tile.left + tile.width)) - left;
  const height = Math.max(...placed.map((tile) => tile.top + tile.height)) - top;
  if (width * height > MAX_INPUT_PIXELS) throw new MapImportError('The KMZ is too large.');

  const image = await processImage(async () => {
    const tiles = await Promise.all(
      placed.map(async (tile) => ({
        input: await openImage(tile.image)
          .resize(tile.width, tile.height, { fit: 'fill' })
          .png()
          .toBuffer(),
        left: tile.left - left,
        top: tile.top - top,
      })),
    );
    return sharp({
      create: { width, height, channels: 3, background: '#ffffff' },
      limitInputPixels: MAX_INPUT_PIXELS,
    })
      .composite(tiles)
      .png()
      .toBuffer();
  });
  return {
    image: new Uint8Array(image),
    points: cornerPoints({ width, height }, (x, y) => grid.toLatLng({ x: x + left, y: y + top })),
  };
}

/**
 * Importa um KMZ: a imagem e a posição dos seus cantos. Se o mapa vier dividido em mosaicos (é o que faz o
 * OpenOrienteering Mapper), junta-os numa só imagem.
 *
 * @throws MapImportError Se o ficheiro não tiver um mapa utilizável.
 * @throws ImageError Se uma das imagens não for legível.
 */
export async function readKmz(file: Uint8Array): Promise<ImportedMap> {
  const [first, ...others] = await readOverlays(file);
  if (first === undefined) throw new MapImportError('The KMZ has no map image (GroundOverlay).');
  if (others.length === 0) return { image: new Uint8Array(first.image), points: pointsOf(first) };
  return joinTiles([first, ...others]);
}
