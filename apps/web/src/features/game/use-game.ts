import type { LatLng, RoundResult } from '@origuesser/shared';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { Game, GameClient, Round } from '../../lib/game-client';

/** Estado de uma partida no ecrã. */
export type GameState =
  | { readonly phase: 'loading' }
  | { readonly phase: 'load_failed' }
  | {
      readonly phase: 'guessing';
      readonly game: Game;
      readonly round: Round;
      readonly results: readonly RoundResult[];
      readonly guess: LatLng | undefined;
      readonly sending: boolean;
      readonly sendFailed: boolean;
    }
  | {
      readonly phase: 'result';
      readonly game: Game;
      readonly round: Round;
      readonly results: readonly RoundResult[];
      readonly result: RoundResult;
      readonly loadingNext: boolean;
      readonly nextFailed: boolean;
    }
  | { readonly phase: 'summary'; readonly game: Game; readonly results: readonly RoundResult[] };

type Action =
  | { readonly type: 'load' }
  | { readonly type: 'load_failed' }
  | { readonly type: 'round_started'; readonly game: Game; readonly round: Round }
  | { readonly type: 'guess_chosen'; readonly guess: LatLng }
  | { readonly type: 'sending' }
  | { readonly type: 'send_failed' }
  | { readonly type: 'result'; readonly result: RoundResult }
  | { readonly type: 'loading_next' }
  | { readonly type: 'next_failed' }
  | { readonly type: 'finished' };

/** Transições da partida. Uma ação que não faça sentido no estado atual é ignorada. */
export function gameReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'load':
      return { phase: 'loading' };
    case 'load_failed':
      return { phase: 'load_failed' };
    case 'round_started':
      return {
        phase: 'guessing',
        game: action.game,
        round: action.round,
        results: state.phase === 'result' ? state.results : [],
        guess: undefined,
        sending: false,
        sendFailed: false,
      };
    case 'guess_chosen':
      return state.phase === 'guessing' && !state.sending
        ? { ...state, guess: action.guess, sendFailed: false }
        : state;
    case 'sending':
      return state.phase === 'guessing' ? { ...state, sending: true, sendFailed: false } : state;
    case 'send_failed':
      return state.phase === 'guessing' ? { ...state, sending: false, sendFailed: true } : state;
    case 'result':
      return state.phase === 'guessing'
        ? {
            phase: 'result',
            game: state.game,
            round: state.round,
            results: [...state.results, action.result],
            result: action.result,
            loadingNext: false,
            nextFailed: false,
          }
        : state;
    case 'loading_next':
      return state.phase === 'result' ? { ...state, loadingNext: true, nextFailed: false } : state;
    case 'next_failed':
      return state.phase === 'result' ? { ...state, loadingNext: false, nextFailed: true } : state;
    case 'finished':
      return state.phase === 'result'
        ? { phase: 'summary', game: state.game, results: state.results }
        : state;
  }
}

/** Conduz uma partida: início, palpites, rondas e resumo. */
export function useGame(client: GameClient, challengeId: string) {
  const [state, dispatch] = useReducer(gameReducer, { phase: 'loading' });
  // Identifica a partida atual: as respostas de uma partida abandonada são ignoradas.
  const attempt = useRef(0);

  const start = useCallback(async () => {
    attempt.current += 1;
    const current = attempt.current;
    dispatch({ type: 'load' });
    try {
      const game = await client.startGame(challengeId);
      const round = await client.startRound(game.id, 1);
      if (attempt.current === current) dispatch({ type: 'round_started', game, round });
    } catch {
      if (attempt.current === current) dispatch({ type: 'load_failed' });
    }
  }, [client, challengeId]);

  useEffect(() => {
    void start();
    return () => {
      attempt.current += 1;
    };
  }, [start]);

  const choose = useCallback((guess: LatLng) => {
    dispatch({ type: 'guess_chosen', guess });
  }, []);

  /** Envia o palpite. Quando o tempo acaba (`timeUp`), termina a ronda mesmo sem palpite. */
  const confirm = async (timeUp = false) => {
    if (state.phase !== 'guessing' || state.sending) return;
    // Sem palpite, só pode ter falhado um envio feito no fim do tempo: nesse caso, repete-se.
    if (state.guess === undefined && !timeUp && !state.sendFailed) return;
    const current = attempt.current;
    dispatch({ type: 'sending' });
    try {
      const result = await client.submitGuess(
        state.game.id,
        state.round.number,
        state.guess ?? null,
      );
      if (attempt.current === current) dispatch({ type: 'result', result });
    } catch {
      if (attempt.current === current) dispatch({ type: 'send_failed' });
    }
  };

  const next = async () => {
    if (state.phase !== 'result' || state.loadingNext) return;
    const { game, round } = state;
    if (round.number >= game.roundCount) {
      dispatch({ type: 'finished' });
      return;
    }
    const current = attempt.current;
    dispatch({ type: 'loading_next' });
    try {
      const following = await client.startRound(game.id, round.number + 1);
      if (attempt.current === current) dispatch({ type: 'round_started', game, round: following });
    } catch {
      if (attempt.current === current) dispatch({ type: 'next_failed' });
    }
  };

  return { state, choose, confirm, next, restart: start };
}
