import type { ImageCorners, LatLng, RoundResult } from '@origuesser/shared';

/** Desafio que se pode jogar. */
export interface ChallengeInfo {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly roundCount: number;
}

/** Partida iniciada. */
export interface Game {
  readonly id: string;
  readonly title: string;
  readonly roundCount: number;
  /** Tempo máximo de cada ronda; `null` sem limite. */
  readonly timeLimitSeconds: number | null;
  readonly map: {
    readonly url: string;
    readonly corners: ImageCorners;
    readonly attribution: string | null;
  };
}

/** Ronda em curso. Não inclui o local correto, que só se conhece depois do palpite. */
export interface Round {
  readonly number: number;
  readonly photoUrl: string;
  /** Tempo já decorrido quando a ronda foi pedida. */
  readonly elapsedSeconds: number;
}

/**
 * Operações de uma partida. Quem as cumpre é que mede o tempo, a distância e os pontos: a API ou, na pré-visualização
 * estática, a demonstração.
 */
export interface GameClient {
  listChallenges(): Promise<readonly ChallengeInfo[]>;
  startGame(challengeId: string): Promise<Game>;
  startRound(gameId: string, round: number): Promise<Round>;
  /** Termina a ronda; com `null`, sem palpite. */
  submitGuess(gameId: string, round: number, guess: LatLng | null): Promise<RoundResult>;
}
