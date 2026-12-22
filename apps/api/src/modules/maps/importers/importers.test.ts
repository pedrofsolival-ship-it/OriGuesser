import { readFile } from 'node:fs/promises';
import { fitAffine, haversineMeters, imageCorners, type LatLng } from '@origuesser/shared';
import { strToU8, zipSync } from 'fflate';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { readGeoTiff } from './geotiff';
import { readKmz } from './kmz';
import { readWorldFile } from './world-file';

const IMAGE = { width: 3000, height: 2000 };

/** *World file* sem rotação, com o centro do primeiro píxel em (x, y) e 0,5 m por píxel. */
const worldFile = (x: number, y: number) =>
  ['0.5', '0', '0', '-0.5', String(x), String(y)].join('\n');

describe('readWorldFile', () => {
  // Valores de referência calculados com o PROJ 9.8.1 (pyproj 3.8.0).
  it.each([
    [3763, 'Porto', -40108.124, 164601.944, 41.1496, -8.6109],
    [3763, 'Lisboa', -87503.439, -104538.892, 38.7223, -9.1393],
    [5016, 'Funchal', 319537.197, 3614077.792, 32.6496, -16.9241],
    [5015, 'Ponta Delgada', 617296.824, 4177935.461, 37.7412, -25.6687],
    [32629, 'Porto', 532649.838, 4555437.249, 41.1496, -8.6109],
    [3857, 'Funchal', -1883982.194, 3848886.049, 32.6496, -16.9241],
  ])('places EPSG:%i (%s) within 1 cm of PROJ', (epsg, _place, x, y, lat, lng) => {
    // O canto superior esquerdo fica meio píxel (0,25 m) para fora do centro indicado no ficheiro.
    const [corner] = readWorldFile(worldFile(x + 0.25, y - 0.25), epsg, IMAGE);
    if (corner === undefined) throw new Error('missing corner');
    expect(haversineMeters(corner.latLng, { lat, lng })).toBeLessThan(0.01);
    const { residualErrorMeters } = fitAffine(readWorldFile(worldFile(x, y), epsg, IMAGE));
    expect(residualErrorMeters).toBeLessThan(0.1);
  });

  it('follows the rotation of the file', () => {
    // 0,5 m por píxel, rodado 10 graus.
    const [cos, sin] = [0.5 * Math.cos(Math.PI / 18), 0.5 * Math.sin(Math.PI / 18)];
    const text = [cos, sin, sin, -cos, -40108.124, 164601.944].join('\r\n');
    const [topLeft, topRight] = readWorldFile(text, 3763, IMAGE);
    if (topLeft === undefined || topRight === undefined) throw new Error('missing corner');
    expect(haversineMeters(topLeft.latLng, topRight.latLng)).toBeCloseTo(1500, -1);
    expect(topRight.latLng.lat).toBeGreaterThan(topLeft.latLng.lat);
  });

  it('accepts a decimal comma', () => {
    const text = worldFile(319537.197, 3614077.792).replaceAll('.', ',');
    expect(readWorldFile(text, 5016, IMAGE)[0]?.latLng.lat).toBeCloseTo(32.6496, 4);
  });

  it.each([
    ['five lines', '1\n0\n0\n-1\n5', 3763, /six lines/],
    ['text', 'a\nb\nc\nd\ne\nf', 3763, /six lines/],
    ['an unknown system', worldFile(1, 1), 20790, /EPSG:20790 is not supported/],
    ['metres given as degrees', worldFile(319537, 3614077), 4326, /do not belong/],
  ])('rejects %s', (_label, text, epsg, message) => {
    expect(() => readWorldFile(text, epsg, IMAGE)).toThrow(message);
  });
});

const fixture = async (name: string) =>
  new Uint8Array(await readFile(new URL(`./fixtures/${name}.tif`, import.meta.url)));

/** Erro máximo admitido pela MAP-06 é 1 m; os importadores ficam muito abaixo. */
function expectCorners(
  actual: readonly LatLng[],
  expected: readonly (readonly [number, number])[],
) {
  expect(actual).toHaveLength(expected.length);
  expected.forEach(([lat, lng], index) => {
    const corner = actual[index];
    if (corner === undefined) throw new Error('missing corner');
    expect(haversineMeters(corner, { lat, lng })).toBeLessThan(0.01);
  });
}

describe('readGeoTiff', () => {
  const MADEIRA = [
    [32.64959283, -16.924101943],
    [32.649596098, -16.923888806],
    [32.649460861, -16.923885909],
    [32.649457593, -16.924099045],
  ] as const;

  // Ficheiros e valores gerados com o GDAL 3.12 (ver fixtures/generate.py).
  it.each([
    ['madeira', 'scale and tie point', MADEIRA],
    ['centro-do-pixel', 'coordinates of the pixel centre', MADEIRA],
    ['pontos', 'loose control points', MADEIRA],
    [
      'rodado',
      'rotation matrix',
      [
        [41.14959151, -8.610898457],
        [41.149570544, -8.61066183],
        [41.1494364, -8.610682633],
        [41.149457365, -8.61091926],
      ],
    ],
    [
      'graus',
      'degrees',
      [
        [32.6496, -16.9241],
        [32.6496, -16.9239],
        [32.64945, -16.9239],
        [32.64945, -16.9241],
      ],
    ],
  ] as const)('matches GDAL in %s.tif (%s)', async (name, _label, expected) => {
    const transform = fitAffine(await readGeoTiff(await fixture(name)));
    expectCorners(imageCorners(transform, { width: 40, height: 30 }), expected);
  });

  it('explains why a file cannot be used', async () => {
    await expect(readGeoTiff(await fixture('sem-georreferenciacao'))).rejects.toThrow(
      /no georeferencing/,
    );
    await expect(readGeoTiff(await fixture('sistema-antigo'))).rejects.toThrow(
      /EPSG:20790 is not supported/,
    );
    await expect(readGeoTiff(new Uint8Array([1, 2, 3]))).rejects.toThrow(/not a readable TIFF/);
  });

  it('lets the person name the coordinate system', async () => {
    const points = await readGeoTiff(await fixture('sistema-antigo'), 5016);
    expectCorners(
      points.map(({ latLng }) => latLng),
      MADEIRA,
    );
  });
});

describe('readKmz', () => {
  const tile = (width: number, height: number, background: string) =>
    sharp({ create: { width, height, channels: 3, background } })
      .png()
      .toBuffer();
  const box = (north: number, south: number, east: number, west: number, rotation?: number) =>
    `<LatLonBox><north>${String(north)}</north><south>${String(south)}</south><east>${String(east)}</east><west>${String(west)}</west>${rotation === undefined ? '' : `<rotation>${String(rotation)}</rotation>`}</LatLonBox>`;
  const overlay = (href: string, position: string) =>
    `<GroundOverlay><Icon><href>${href}</href></Icon>${position}</GroundOverlay>`;
  const kmz = (body: string, files: Record<string, Uint8Array> = {}, kml = 'doc.kml') =>
    zipSync({
      [kml]: strToU8(
        `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Document><Folder>${body}</Folder></Document></kml>`,
      ),
      ...files,
    });
  const cornersOf = async (file: Uint8Array) => {
    const { image, points } = await readKmz(file);
    const { width, height } = await sharp(image).metadata();
    return { width, height, corners: imageCorners(fitAffine(points), { width, height }) };
  };

  it('reads an image placed by a box', async () => {
    const files = { 'files/mapa.png': await tile(100, 50, 'red') };
    const file = kmz(overlay('files/mapa.png', box(32.66, 32.65, -16.9, -16.92)), files);
    const { width, height, corners } = await cornersOf(file);
    expect([width, height]).toEqual([100, 50]);
    expectCorners(corners, [
      [32.66, -16.92],
      [32.66, -16.9],
      [32.65, -16.9],
      [32.65, -16.92],
    ]);
  });

  it('rotates the box counterclockwise around its centre, keeping its size on the ground', async () => {
    const files = { 'm.png': await tile(100, 50, 'red') };
    const position = (rotation: number) =>
      overlay('m.png', box(32.66, 32.65, -16.9, -16.92, rotation));
    const straight = (await cornersOf(kmz(position(0), files))).corners;
    const rotated = (await cornersOf(kmz(position(90), files))).corners;
    // Com um quarto de volta para a esquerda, o topo da imagem fica a oeste.
    expect(rotated[0].lng).toBeCloseTo(rotated[1].lng, 6);
    expect(rotated[1].lat).toBeGreaterThan(rotated[0].lat);
    expect(rotated[0].lng).toBeLessThan(rotated[3].lng);
    expect(haversineMeters(rotated[0], rotated[1])).toBeCloseTo(
      haversineMeters(straight[0], straight[1]),
      0,
    );
  });

  it('reads the four corners of a LatLonQuad, from the bottom left', async () => {
    const quad =
      '<gx:LatLonQuad><coordinates>-16.92,32.65,0 -16.90,32.651,0 -16.901,32.661,0 -16.921,32.66,0</coordinates></gx:LatLonQuad>';
    const files = { 'm.png': await tile(100, 50, 'red') };
    const { points } = await readKmz(kmz(overlay('m.png', quad), files));
    expect(points.map(({ latLng }) => latLng)).toEqual([
      { lat: 32.66, lng: -16.921 },
      { lat: 32.661, lng: -16.901 },
      { lat: 32.651, lng: -16.9 },
      { lat: 32.65, lng: -16.92 },
    ]);
  });

  it('joins the tiles of a map, as exported by OpenOrienteering Mapper', async () => {
    // Dois mosaicos de 100 por 100 com 10 píxeis de sobreposição, e um terceiro com metade da resolução.
    const files = {
      'tiles/tile_0_0.jpg': await tile(100, 100, 'red'),
      'tiles/tile_1_0.jpg': await tile(100, 100, 'lime'),
      'tiles/tile_0_1.jpg': await tile(50, 50, 'blue'),
    };
    const file = kmz(
      overlay('tiles/tile_0_0.jpg', box(32.66, 32.65, -16.91, -16.92, 0)) +
        overlay('tiles/tile_1_0.jpg', box(32.66, 32.65, -16.901, -16.911, 0)) +
        overlay('tiles/tile_0_1.jpg', box(32.65, 32.64, -16.91, -16.92, 0)),
      files,
    );
    const { image } = await readKmz(file);
    const { width, height, corners } = await cornersOf(file);
    expect([width, height]).toEqual([190, 200]);
    expectCorners(corners, [
      [32.66, -16.92],
      [32.66, -16.901],
      [32.64, -16.901],
      [32.64, -16.92],
    ]);
    const colorAt = async (left: number, top: number) =>
      [...(await sharp(image).extract({ left, top, width: 1, height: 1 }).raw().toBuffer())].slice(
        0,
        3,
      );
    expect(await colorAt(10, 10)).toEqual([255, 0, 0]);
    expect(await colorAt(150, 50)).toEqual([0, 255, 0]);
    expect(await colorAt(50, 150)).toEqual([0, 0, 255]);
    // Zona sem mosaico.
    expect(await colorAt(150, 150)).toEqual([255, 255, 255]);
  });

  it('finds the document and the images in a subfolder', async () => {
    const files = { 'mapa/img/m.png': await tile(10, 10, 'red') };
    const file = kmz(overlay('./img/m.png', box(1, 0, 1, 0)), files, 'mapa/centro.KML');
    await expect(readKmz(file)).resolves.toMatchObject({ points: { length: 4 } });
  });

  it('explains why a file cannot be used', async () => {
    const files = { 'm.png': await tile(10, 10, 'red'), 'n.png': await tile(10, 10, 'red') };
    const straight = box(32.66, 32.65, -16.9, -16.92);
    const cases: [Uint8Array, RegExp][] = [
      [new Uint8Array([1, 2, 3]), /not a readable KMZ/],
      [zipSync({ 'a.txt': strToU8('x') }), /no KML document/],
      [kmz('<Placemark/>'), /no map image/],
      [kmz(overlay('https://example.test/m.png', straight)), /must contain its images/],
      [kmz(overlay('missing.png', straight)), /does not contain "missing\.png"/],
      [kmz(overlay('m.png', ''), files), /without position/],
      [kmz(overlay('m.png', box(32.65, 32.66, -16.9, -16.92)), files), /invalid LatLonBox/],
      [
        kmz(
          overlay('m.png', straight) + overlay('n.png', box(32.66, 32.65, -16.9, -16.92, 45)),
          files,
        ),
        /not aligned/,
      ],
      [kmz(overlay('m.png', straight), { 'm.png': strToU8('<svg/>') }), /Only JPEG and PNG/],
    ];
    for (const [file, message] of cases) await expect(readKmz(file)).rejects.toThrow(message);
  });
});
