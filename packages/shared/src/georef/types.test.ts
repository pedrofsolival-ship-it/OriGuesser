import { describe, expect, expectTypeOf, it } from 'vitest';
import type { LatLng, PixelPoint } from '../contracts/coordinates';
import { ControlPointSchema } from './types';
import type { ControlPoint, GeoTransform } from './types';

describe('ControlPointSchema', () => {
  it('accepts a pixel and a WGS84 point', () => {
    const value = { pixel: { x: 120.5, y: 48 }, latLng: { lat: 32.65, lng: -16.908 } };
    expect(ControlPointSchema.parse(value)).toEqual(value);
  });

  it.each([
    ['invalid latitude', { pixel: { x: 0, y: 0 }, latLng: { lat: 91, lng: 0 } }],
    ['missing pixel', { latLng: { lat: 0, lng: 0 } }],
    ['unknown property', { pixel: { x: 0, y: 0 }, latLng: { lat: 0, lng: 0 }, weight: 1 }],
  ])('rejects %s', (_label, value) => {
    expect(ControlPointSchema.safeParse(value).success).toBe(false);
  });

  it('infers the documented shape', () => {
    expectTypeOf<ControlPoint>().not.toBeAny();
    expectTypeOf<ControlPoint>().toEqualTypeOf<{ pixel: PixelPoint; latLng: LatLng }>();
  });
});

describe('GeoTransform', () => {
  it('declares the contract of the master plan', () => {
    expectTypeOf<GeoTransform['toLatLng']>().toEqualTypeOf<(pixel: PixelPoint) => LatLng>();
    expectTypeOf<GeoTransform['toPixel']>().toEqualTypeOf<(latLng: LatLng) => PixelPoint>();
    expectTypeOf<GeoTransform['residualErrorMeters']>().toEqualTypeOf<number>();
  });
});
