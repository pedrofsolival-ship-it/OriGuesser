import { haversineMeters } from '@origuesser/shared';
import { describe, expect, it } from 'vitest';
import { cameras, SIZE } from '../../../demo/world.mjs';
import { createDemoGameClient } from './demo-game-client';

const FAR = { lat: 38, lng: -40 };

describe('createDemoGameClient', () => {
  it('places the map with its real size in metres', async () => {
    const { map } = await createDemoGameClient().startGame('demo');
    const [topLeft, topRight, , bottomLeft] = map.corners;
    expect(haversineMeters(topLeft, topRight)).toBeCloseTo(SIZE.width, 1);
    expect(haversineMeters(topLeft, bottomLeft)).toBeCloseTo(SIZE.height, 1);
  });

  it('measures distance and time, and gives the maximum on the exact place', async () => {
    let now = 1_000;
    const client = createDemoGameClient(() => now);
    const { id, roundCount } = await client.startGame('demo');
    expect(roundCount).toBe(cameras.length);
    for (let round = 1; round <= roundCount; round += 1) {
      const started = await client.startRound(id, round);
      expect(JSON.stringify(started)).not.toMatch(/target|lat/);
      now += 2_500;
      const { target } = await client.submitGuess(id, round, FAR);
      const result = await client.submitGuess(id, round, target);
      expect(result).toMatchObject({ distanceMeters: 0, points: 5000, elapsedSeconds: 2.5 });
    }
  });

  it('refuses an unknown challenge', async () => {
    await expect(createDemoGameClient().startGame('other')).rejects.toThrow('Unknown challenge');
  });
});
