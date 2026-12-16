import { describe, expect, expectTypeOf, it } from 'vitest';
import { LatLngSchema, PixelPointSchema } from './coordinates';
import type { LatLng, PixelPoint } from './coordinates';

describe('LatLngSchema', () => {
  it.each([
    { lat: 38.7223, lng: -9.1393 },
    { lat: 0, lng: 0 },
    { lat: 90, lng: 180 },
    { lat: -90, lng: -180 },
  ])('accepts %o', (value) => {
    expect(LatLngSchema.parse(value)).toEqual(value);
  });

  it.each([
    ['latitude above 90', { lat: 90.0001, lng: 0 }],
    ['latitude below -90', { lat: -90.0001, lng: 0 }],
    ['longitude above 180', { lat: 0, lng: 180.0001 }],
    ['longitude below -180', { lat: 0, lng: -180.0001 }],
    ['NaN latitude', { lat: Number.NaN, lng: 0 }],
    ['infinite longitude', { lat: 0, lng: Number.POSITIVE_INFINITY }],
    ['string latitude', { lat: '38.7', lng: -9.1 }],
    ['missing longitude', { lat: 38.7 }],
    ['unknown property', { lat: 38.7, lng: -9.1, alt: 10 }],
    ['array pair', [38.7, -9.1]],
    ['null', null],
  ])('rejects %s', (_label, value) => {
    expect(LatLngSchema.safeParse(value).success).toBe(false);
  });

  it('infers { lat: number; lng: number }', () => {
    expectTypeOf<LatLng>().not.toBeAny();
    expectTypeOf<LatLng>().toEqualTypeOf<{ lat: number; lng: number }>();
  });
});

describe('PixelPointSchema', () => {
  it.each([
    { x: 0, y: 0 },
    { x: 1024.5, y: 768.25 },
    { x: -3, y: 5000 },
  ])('accepts %o', (value) => {
    expect(PixelPointSchema.parse(value)).toEqual(value);
  });

  it.each([
    ['NaN', { x: Number.NaN, y: 0 }],
    ['infinity', { x: 0, y: Number.NEGATIVE_INFINITY }],
    ['missing y', { x: 1 }],
    ['unknown property', { x: 1, y: 2, z: 3 }],
  ])('rejects %s', (_label, value) => {
    expect(PixelPointSchema.safeParse(value).success).toBe(false);
  });

  it('infers { x: number; y: number }', () => {
    expectTypeOf<PixelPoint>().not.toBeAny();
    expectTypeOf<PixelPoint>().toEqualTypeOf<{ x: number; y: number }>();
  });
});
