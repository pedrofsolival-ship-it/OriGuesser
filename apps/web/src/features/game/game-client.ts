import type { LatLng } from '@origuesser/shared';
import type { MapImage } from '../map';

/** Partida iniciada. */
export interface Game {
  readonly id: string;
  readonly roundCount: number;
  readonly map: MapImage;
}

/** Ronda em curso. Não inclui o local correto, que só se conhece depois do palpite. */
export interface Round {
  readonly number: number;
  readonly photoUrl: string;
}

/** Resultado de uma ronda, calculado por quem conhece o local correto. */
export interface RoundResult {
  readonly round: number;
  readonly guess: LatLng;
  readonly target: LatLng;
  readonly distanceMeters: number;
  readonly elapsedSeconds: number;
  readonly points: number;
  readonly maxPoints: number;
}

/**
 * Operações de uma partida, com a mesma divisão de responsabilidades do servidor (JOG-03): é ele que
 * mede o tempo, a distância e os pontos. Por agora só existe a versão de demonstração.
 */
export interface GameClient {
  startGame(challengeId: string): Promise<Game>;
  startRound(gameId: string, round: number): Promise<Round>;
  submitGuess(gameId: string, round: number, guess: LatLng): Promise<RoundResult>;
}
