import { describe, expect, it } from 'vitest';
import { formatDistance, formatDuration, formatNumber } from './format';

describe('format', () => {
  it('separates thousands with a thin space', () => {
    expect(formatNumber(999.6)).toBe('1\u202f000');
    expect(formatNumber(25000)).toBe('25\u202f000');
    expect(formatNumber(53)).toBe('53');
  });

  it('formats distances in whole metres', () => {
    expect(formatDistance(37.6)).toBe('38\u00a0m');
  });

  it('formats durations in minutes and seconds', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65.9)).toBe('01:05');
    expect(formatDuration(3_605)).toBe('60:05');
  });
});
