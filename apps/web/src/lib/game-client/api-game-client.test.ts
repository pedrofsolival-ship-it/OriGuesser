import type { LatLng } from '@origuesser/shared';
import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from '../api';
import { createApiGameClient } from './api-game-client';

const ID = 'de300000-0000-4000-8000-000000000002';
const point: LatLng = { lat: 38, lng: -40 };
const result = {
  round: 1,
  guess: point,
  target: point,
  distanceMeters: 0,
  elapsedSeconds: 3,
  points: 5000,
  maxPoints: 5000,
};
const game = {
  id: ID,
  challenge: { id: ID, title: 'Centro', description: null, roundCount: 5, timeLimitSeconds: 90 },
  map: { imagePath: `/games/${ID}/map`, corners: [point, point, point, point], attribution: 'A' },
  results: [result],
  totalPoints: 5000,
  finished: false,
};
const error = (code: string) => ({ error: { code, message: 'x' } });

function clientWith(...answers: [status: number, body?: unknown][]) {
  const fetchMock = vi.fn<typeof fetch>();
  for (const [status, body] of answers) {
    const text = body === undefined ? null : JSON.stringify(body);
    fetchMock.mockResolvedValueOnce(new Response(text, { status }));
  }
  const client = createApiGameClient(createApiClient({ baseUrl: '/api', fetch: fetchMock }));
  const calls = () =>
    fetchMock.mock.calls.map(([url, init]) => `${init?.method ?? ''} ${url as string}`);
  return { client, calls };
}

describe('createApiGameClient', () => {
  it('starts a guest session when there is none, and then the game', async () => {
    const { client, calls } = clientWith([401, error('unauthorized')], [204], [201, game]);
    expect(await client.startGame(ID)).toEqual({
      id: ID,
      title: 'Centro',
      roundCount: 5,
      timeLimitSeconds: 90,
      map: { url: `/api/games/${ID}/map`, corners: [point, point, point, point], attribution: 'A' },
    });
    expect(calls()).toEqual(['POST /api/games', 'POST /api/auth/guest', 'POST /api/games']);
  });

  it('shares the guest session between simultaneous starts', async () => {
    const { client, calls } = clientWith(
      [401, error('unauthorized')],
      [401, error('unauthorized')],
      [204],
      [201, game],
      [201, game],
    );
    await Promise.all([client.startGame(ID), client.startGame(ID)]);
    expect(calls().filter((call) => call.endsWith('/auth/guest'))).toHaveLength(1);
  });

  it('does not hide other failures behind a guest session', async () => {
    const { client, calls } = clientWith([404, error('not_found')]);
    await expect(client.startGame(ID)).rejects.toMatchObject({ code: 'not_found' });
    expect(calls()).toHaveLength(1);
  });

  it('starts a round and points to its photo', async () => {
    const photoPath = `/games/${ID}/rounds/2/photo`;
    const { client, calls } = clientWith([200, { number: 2, photoPath, elapsedSeconds: 1.5 }]);
    expect(await client.startRound(ID, 2)).toEqual({
      number: 2,
      photoUrl: `/api${photoPath}`,
      elapsedSeconds: 1.5,
    });
    expect(calls()).toEqual([`POST /api/games/${ID}/rounds/2/start`]);
  });

  it('recovers the result when the answer to an earlier guess was lost', async () => {
    const { client } = clientWith([409, error('conflict')], [200, game]);
    expect(await client.submitGuess(ID, 1, point)).toEqual(result);
  });

  it('fails when the conflict has no result to recover', async () => {
    const { client } = clientWith([409, error('conflict')], [200, game]);
    await expect(client.submitGuess(ID, 2, point)).rejects.toMatchObject({ code: 'conflict' });
  });
});
