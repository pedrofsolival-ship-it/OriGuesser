import { describe, expect, it } from 'vitest';
import {
  computeRoundScore,
  DEFAULT_SCORING_CONFIG,
  ScoringConfigSchema,
  type ScoringConfig,
} from './scoring';

const at = (
  distanceMeters: number,
  config = DEFAULT_SCORING_CONFIG,
  elapsedSeconds = 0,
  timeLimitSeconds: number | null = null,
) => computeRoundScore({ distanceMeters, elapsedSeconds, timeLimitSeconds }, config).points;

const timed = (timeWeight: number): ScoringConfig => ({
  strategy: 'distance_time',
  version: 1,
  params: { maxPoints: 5000, toleranceMeters: 5, halfPointsDistanceMeters: 50, timeWeight },
});

describe('computeRoundScore', () => {
  it.each([
    [0, 5000],
    [5, 5000],
    [50, 2500],
    [300, 53],
    [1e9, 0],
  ])('gives the approved default score at %d m', (distance, points) => {
    expect(at(distance)).toBe(points);
  });

  it('never increases with distance and stays between 0 and the maximum', () => {
    for (const config of [DEFAULT_SCORING_CONFIG, timed(0.5)]) {
      let previous = Infinity;
      for (let distance = 0; distance < 2_000; distance += 0.7) {
        const points = at(distance, config, 30, 60);
        expect(points).toBeLessThanOrEqual(previous);
        expect(points).toBeGreaterThanOrEqual(0);
        expect(points).toBeLessThanOrEqual(5000);
        previous = points;
      }
    }
  });

  it('takes away up to the time weight, and nothing without a time limit', () => {
    expect(at(0, timed(0.4), 0, 60)).toBe(5000);
    expect(at(0, timed(0.4), 30, 60)).toBe(4000);
    expect(at(0, timed(0.4), 90, 60)).toBe(3000);
    expect(at(0, timed(0.4), 90, null)).toBe(5000);
    expect(at(80, timed(0), 60, 60)).toBe(at(80));
  });

  it('rejects impossible measurements', () => {
    expect(() => at(-1)).toThrow(RangeError);
    expect(() => at(NaN)).toThrow(RangeError);
    expect(() => at(1, timed(0.5), 1, 0)).toThrow(RangeError);
  });
});

describe('ScoringConfigSchema', () => {
  it('accepts the default and rejects a half-points distance within the tolerance', () => {
    expect(ScoringConfigSchema.parse(DEFAULT_SCORING_CONFIG)).toEqual(DEFAULT_SCORING_CONFIG);
    const params = { maxPoints: 5000, toleranceMeters: 50, halfPointsDistanceMeters: 50 };
    expect(ScoringConfigSchema.safeParse({ ...DEFAULT_SCORING_CONFIG, params }).success).toBe(
      false,
    );
  });
});
