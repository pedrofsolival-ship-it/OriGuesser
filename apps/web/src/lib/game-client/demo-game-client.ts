import {
  computeRoundScore,
  DEFAULT_SCORING_CONFIG,
  EARTH_MEAN_RADIUS_METERS,
  haversineMeters,
  type LatLng,
} from '@origuesser/shared';
import { cameras, DESCRIPTION, ORIGIN, SIZE, TITLE } from '../../../demo/world.mjs';
import { demoAsset } from '../demo-asset';
import type { GameClient } from './game-client';

const METERS_PER_DEGREE = (EARTH_MEAN_RADIUS_METERS * Math.PI) / 180;

/** Converte metros no terreno (x para leste, y para norte) em coordenadas. */
function toLatLng(x: number, y: number): LatLng {
  return {
    lat: ORIGIN.lat + y / METERS_PER_DEGREE,
    lng: ORIGIN.lng + x / (METERS_PER_DEGREE * Math.cos((ORIGIN.lat * Math.PI) / 180)),
  };
}

const { width, height } = SIZE;
const DEMO_MAP = {
  url: demoAsset('map.png'),
  attribution: null,
  corners: [toLatLng(0, height), toLatLng(width, height), toLatLng(width, 0), toLatLng(0, 0)],
} as const;

/** Partida de demonstração, toda no navegador, sobre um terreno fictício. */
export function createDemoGameClient(now: () => number = () => performance.now()): GameClient {
  const startedAt = new Map<number, number>();
  const cameraOf = (round: number) => {
    const camera = cameras[round - 1];
    if (camera === undefined) throw new RangeError(`Unknown round ${String(round)}.`);
    return camera;
  };
  return {
    listChallenges: () =>
      Promise.resolve([
        { id: 'demo', title: TITLE, description: DESCRIPTION, roundCount: cameras.length },
      ]),
    startGame(challengeId) {
      if (challengeId !== 'demo') return Promise.reject(new Error('Unknown challenge.'));
      startedAt.clear();
      return Promise.resolve({
        id: 'demo',
        title: TITLE,
        roundCount: cameras.length,
        timeLimitSeconds: null,
        map: DEMO_MAP,
      });
    },
    startRound(_gameId, round) {
      const photoUrl = demoAsset(`photo-${String(cameraOf(round).id)}.jpg`);
      startedAt.set(round, now());
      return Promise.resolve({ number: round, photoUrl, elapsedSeconds: 0 });
    },
    submitGuess(_gameId, round, guess) {
      const camera = cameraOf(round);
      const target = toLatLng(camera.x, camera.y);
      if (guess === null) return Promise.reject(new Error('The demo has no time limit.'));
      const distanceMeters = haversineMeters(guess, target);
      const elapsedSeconds = (now() - (startedAt.get(round) ?? now())) / 1000;
      const { points, maxPoints } = computeRoundScore(
        { distanceMeters, elapsedSeconds, timeLimitSeconds: null },
        DEFAULT_SCORING_CONFIG,
      );
      return Promise.resolve({
        round,
        guess,
        target,
        distanceMeters,
        elapsedSeconds,
        points,
        maxPoints,
      });
    },
  };
}
