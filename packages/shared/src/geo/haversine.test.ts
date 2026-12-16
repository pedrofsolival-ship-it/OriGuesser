import { describe, expect, it } from 'vitest';
import type { LatLng } from '../contracts/coordinates';
import { EARTH_MEAN_RADIUS_METERS, haversineMeters } from './haversine';

/**
 * Coordenadas aproximadas de centros de cidade, escolhidas para estes testes.
 * Não precisam de fonte oficial: a referência é a distância geodésica entre
 * exatamente estes pontos, e não entre as cidades em si.
 */
const POINTS = {
  lisbon: { lat: 38.7223, lng: -9.1393 },
  porto: { lat: 41.1579, lng: -8.6291 },
  funchal: { lat: 32.6669, lng: -16.9241 },
  portoSanto: { lat: 33.0614, lng: -16.3366 },
  madrid: { lat: 40.4168, lng: -3.7038 },
  paris: { lat: 48.8566, lng: 2.3522 },
  london: { lat: 51.5074, lng: -0.1278 },
  newYork: { lat: 40.7128, lng: -74.006 },
  sydney: { lat: -33.8688, lng: 151.2093 },
  santiago: { lat: -33.4489, lng: -70.6693 },
  funchalStreetA: { lat: 32.65, lng: -16.908 },
  funchalStreetB: { lat: 32.6525, lng: -16.906 },
} as const satisfies Record<string, LatLng>;

type PointName = keyof typeof POINTS;

/**
 * Distâncias geodésicas de referência no elipsoide WGS84, em metros, calculadas
 * com o problema inverso de GeographicLib (algoritmo de C. F. F. Karney), pacote
 * npm `geographiclib-geodesic` versão 2.2.0, `Geodesic.WGS84.Inverse`, em
 * 2026-12-16, sobre as coordenadas de `POINTS`.
 */
const WGS84_REFERENCES: readonly (readonly [PointName, PointName, number])[] = [
  ['lisbon', 'porto', 273_924.653],
  ['lisbon', 'funchal', 972_847.727],
  ['lisbon', 'madrid', 503_412.581],
  ['paris', 'london', 343_923.12],
  ['newYork', 'lisbon', 5_435_463.802],
  ['sydney', 'santiago', 11_368_984.48],
  ['funchal', 'portoSanto', 70_269.163],
  ['funchalStreetA', 'funchalStreetB', 334.773],
];

/** Tolerância do critério de aceitação da ARQ-02: erro relativo inferior a 0,5 %. */
const MAX_RELATIVE_ERROR = 0.005;

describe('haversineMeters', () => {
  it('uses the mean Earth radius of 6371008.8 m', () => {
    expect(EARTH_MEAN_RADIUS_METERS).toBe(6_371_008.8);
  });

  it.each(WGS84_REFERENCES)(
    'matches the WGS84 geodesic distance %s to %s within 0.5 %%',
    (from, to, referenceMeters) => {
      const distance = haversineMeters(POINTS[from], POINTS[to]);
      const relativeError = Math.abs(distance - referenceMeters) / referenceMeters;
      expect(relativeError).toBeLessThan(MAX_RELATIVE_ERROR);
    },
  );

  it('returns exactly 0 for the same point', () => {
    expect(haversineMeters(POINTS.lisbon, POINTS.lisbon)).toBe(0);
    expect(haversineMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 0 })).toBe(0);
  });

  it('returns 0 between the same pole expressed with different longitudes', () => {
    expect(haversineMeters({ lat: 90, lng: 0 }, { lat: 90, lng: 135 })).toBeCloseTo(0, 6);
    expect(haversineMeters({ lat: -90, lng: -180 }, { lat: -90, lng: 180 })).toBeCloseTo(0, 6);
  });

  it('returns half the spherical circumference for antipodal points', () => {
    const halfCircumference = Math.PI * EARTH_MEAN_RADIUS_METERS;
    expect(haversineMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 180 })).toBeCloseTo(
      halfCircumference,
      6,
    );
    expect(haversineMeters({ lat: 90, lng: 0 }, { lat: -90, lng: 0 })).toBeCloseTo(
      halfCircumference,
      6,
    );
    expect(
      haversineMeters({ lat: 38.7223, lng: -9.1393 }, { lat: -38.7223, lng: 170.8607 }),
    ).toBeCloseTo(halfCircumference, 3);
  });

  it('never returns NaN or exceeds half the circumference for nearly antipodal points', () => {
    const halfCircumference = Math.PI * EARTH_MEAN_RADIUS_METERS;
    const pairs: readonly (readonly [LatLng, LatLng])[] = [
      [
        { lat: 1e-12, lng: 0 },
        { lat: -1e-12, lng: 180 },
      ],
      [
        { lat: 45, lng: 10 },
        { lat: -45, lng: -170 + 1e-9 },
      ],
      [
        { lat: 89.999999, lng: 0 },
        { lat: -89.999999, lng: 180 },
      ],
    ];
    for (const [a, b] of pairs) {
      const distance = haversineMeters(a, b);
      expect(Number.isNaN(distance)).toBe(false);
      expect(distance).toBeLessThanOrEqual(halfCircumference);
      expect(distance).toBeGreaterThan(halfCircumference - 1);
    }
  });

  it('is symmetric', () => {
    for (const [from, to] of WGS84_REFERENCES) {
      expect(haversineMeters(POINTS[from], POINTS[to])).toBe(
        haversineMeters(POINTS[to], POINTS[from]),
      );
    }
  });

  it('handles short distances across the antimeridian', () => {
    // 0,2 graus de longitude no equador: 2πR × 0,2 / 360, cerca de 22,24 km.
    const expected = (2 * Math.PI * EARTH_MEAN_RADIUS_METERS * 0.2) / 360;
    expect(haversineMeters({ lat: 0, lng: 179.9 }, { lat: 0, lng: -179.9 })).toBeCloseTo(
      expected,
      3,
    );
  });

  it('returns one degree of a great circle as 2πR / 360', () => {
    const oneDegree = (2 * Math.PI * EARTH_MEAN_RADIUS_METERS) / 360;
    expect(haversineMeters({ lat: 10, lng: 20 }, { lat: 11, lng: 20 })).toBeCloseTo(oneDegree, 6);
  });
});
