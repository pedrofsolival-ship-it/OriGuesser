import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  ChallengeIdSchema,
  ControlPointIdSchema,
  createIdSchema,
  GameIdSchema,
  GameRoundIdSchema,
  GuessIdSchema,
  MapIdSchema,
  OrganizationIdSchema,
  PhotoIdSchema,
  ScoringConfigIdSchema,
  UserIdSchema,
} from './ids';
import type { MapId, PhotoId, UserId } from './ids';

const UUID_V7 = '0190a4c8-1c2e-7b3a-8f00-123456789abc';
const UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';

const ALL_ID_SCHEMAS = [
  UserIdSchema,
  OrganizationIdSchema,
  MapIdSchema,
  ControlPointIdSchema,
  PhotoIdSchema,
  ScoringConfigIdSchema,
  ChallengeIdSchema,
  GameIdSchema,
  GameRoundIdSchema,
  GuessIdSchema,
];

describe('typed identifiers', () => {
  it.each(ALL_ID_SCHEMAS.map((schema) => [schema]))('accepts UUID v7 and v4 strings', (schema) => {
    expect(schema.parse(UUID_V7)).toBe(UUID_V7);
    expect(schema.parse(UUID_V4)).toBe(UUID_V4);
  });

  it('normalises upper-case UUIDs to lower case', () => {
    expect(MapIdSchema.parse(UUID_V7.toUpperCase())).toBe(UUID_V7);
  });

  it.each([
    ['empty string', ''],
    ['not a UUID', 'map-1'],
    ['UUID without hyphens', '0190a4c81c2e7b3a8f00123456789abc'],
    ['UUID with braces', `{${UUID_V7}}`],
    ['UUID with surrounding spaces', ` ${UUID_V7} `],
    ['number', 42],
    ['null', null],
  ])('rejects %s', (_label, value) => {
    expect(UserIdSchema.safeParse(value).success).toBe(false);
  });

  it('reports the brand name in the error message', () => {
    const result = createIdSchema('ExampleId').safeParse('nope');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain('ExampleId');
  });

  it('keeps identifiers of different entities incompatible at type level', () => {
    expectTypeOf<UserId>().not.toBeAny();
    expectTypeOf<MapId>().toExtend<string>();
    expectTypeOf<MapId>().not.toEqualTypeOf<PhotoId>();
    expectTypeOf<string>().not.toExtend<MapId>();
    expectTypeOf<MapId>().not.toExtend<PhotoId>();
  });
});
