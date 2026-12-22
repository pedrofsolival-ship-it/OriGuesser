import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { PixelPoint } from '../contracts/coordinates';
import { EARTH_MEAN_RADIUS_METERS, haversineMeters } from '../geo';
import { fitAffine, GeoreferencingError, imageCorners } from './affine';
import type { ControlPoint } from './types';

const DEGREE = (EARTH_MEAN_RADIUS_METERS * Math.PI) / 180;

/** Mapa sintético: `scale` metros por píxel, rodado `degrees` graus, com o píxel (0, 0) em `origin`. */
function synthetic(scale: number, degrees: number, origin = { lat: 32.65, lng: -16.91 }) {
  const angle = (degrees * Math.PI) / 180;
  return ({ x, y }: PixelPoint): ControlPoint => {
    const east = scale * (x * Math.cos(angle) + y * Math.sin(angle));
    const north = scale * (x * Math.sin(angle) - y * Math.cos(angle));
    return {
      pixel: { x, y },
      latLng: {
        lat: origin.lat + north / DEGREE,
        lng: origin.lng + east / (DEGREE * Math.cos((origin.lat * Math.PI) / 180)),
      },
    };
  };
}

const CORNERS = [
  { x: 0, y: 0 },
  { x: 3000, y: 0 },
  { x: 3000, y: 2000 },
  { x: 0, y: 2000 },
];

describe('fitAffine', () => {
  it('places a 1:4000 map rotated by 7 degrees with an error below 0.5 m', () => {
    // 1:4000 a 300 pontos por polegada: 0,339 m por píxel, cerca de 1 km de largura.
    const place = synthetic((4000 * 0.0254) / 300, 7);
    const transform = fitAffine(CORNERS.map(place));
    expect(transform.residualErrorMeters).toBeLessThan(0.05);
    for (const pixel of [
      { x: 1500, y: 1000 },
      { x: 10, y: 1990 },
      { x: 2718, y: 314 },
    ]) {
      expect(haversineMeters(transform.toLatLng(pixel), place(pixel).latLng)).toBeLessThan(0.5);
    }
  });

  it('returns to the same pixel for any scale, rotation and place', async () => {
    await fc.assert(
      fc.property(
        fc.double({ min: 0.05, max: 5, noNaN: true }),
        fc.double({ min: -180, max: 180, noNaN: true }),
        fc.double({ min: -70, max: 70, noNaN: true }),
        fc.double({ min: -170, max: 170, noNaN: true }),
        fc.double({ min: 0, max: 3000, noNaN: true }),
        fc.double({ min: 0, max: 2000, noNaN: true }),
        (scale, degrees, lat, lng, x, y) => {
          const transform = fitAffine(CORNERS.map(synthetic(scale, degrees, { lat, lng })));
          const back = transform.toPixel(transform.toLatLng({ x, y }));
          expect(Math.hypot(back.x - x, back.y - y)).toBeLessThan(0.01);
        },
      ),
    );
  });

  it('averages the noise of the control points and reports it', () => {
    const place = synthetic(0.5, 20);
    const noise = 2 / DEGREE;
    const points = CORNERS.map((pixel, index) => {
      const { latLng } = place(pixel);
      // Erro de 2 m, alternado: não corresponde a nenhuma transformação afim.
      return {
        pixel,
        latLng: { ...latLng, lat: latLng.lat + (index % 2 === 0 ? noise : -noise) },
      };
    });
    const transform = fitAffine(points);
    expect(transform.residualErrorMeters).toBeCloseTo(2, 1);
    const center = { x: 1500, y: 1000 };
    expect(haversineMeters(transform.toLatLng(center), place(center).latLng)).toBeLessThan(0.1);
  });

  it.each([
    ['too_few_points', CORNERS.slice(0, 2)],
    ['collinear_points', [0, 1, 2, 3].map((n) => ({ x: n * 100, y: n * 50 }))],
    ['collinear_points', [CORNERS[0], CORNERS[0], CORNERS[0]].flatMap((p) => p ?? [])],
  ])('rejects %s', (reason, pixels) => {
    const fit = () => fitAffine(pixels.map(synthetic(0.5, 0)));
    expect(fit).toThrow(GeoreferencingError);
    expect(fit).toThrow(expect.objectContaining({ reason }) as Error);
  });

  it('rejects distinct pixels placed on a straight line on the ground', () => {
    const place = synthetic(0.5, 0);
    const points = CORNERS.map((pixel, index) => ({
      pixel,
      latLng: place({ x: index * 100, y: 0 }).latLng,
    }));
    expect(() => fitAffine(points)).toThrow(GeoreferencingError);
  });
});

describe('imageCorners', () => {
  it('lists the corners clockwise from the top left', () => {
    const place = synthetic(0.5, 30);
    const corners = imageCorners(fitAffine(CORNERS.map(place)), { width: 3000, height: 2000 });
    CORNERS.forEach((pixel, index) => {
      const corner = corners[index];
      if (corner === undefined) throw new Error('missing corner');
      expect(haversineMeters(corner, place(pixel).latLng)).toBeLessThan(0.1);
    });
  });
});
