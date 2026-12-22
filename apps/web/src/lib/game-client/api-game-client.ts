import {
  ChallengeListResponseSchema,
  GameSchema,
  RoundResultSchema,
  RoundSchema,
} from '@origuesser/shared';
import { z } from 'zod';
import { isApiClientError, type ApiClient } from '../api';
import type { GameClient } from './game-client';

/** Partidas jogadas contra a API. Quem não tem sessão joga como convidado. */
export function createApiGameClient(api: ApiClient): GameClient {
  const createGame = (challengeId: string) => api.post('/games', GameSchema, { challengeId });
  const roundPath = (gameId: string, round: number) => `/games/${gameId}/rounds/${String(round)}`;

  // Partilhada: dois inícios em simultâneo não podem criar duas sessões, porque a segunda faria perder a partida da primeira.
  let guest: Promise<unknown> | undefined;
  const startGuestSession = () =>
    (guest ??= api.post('/auth/guest', z.undefined()).finally(() => {
      guest = undefined;
    }));

  return {
    async listChallenges() {
      return (await api.get('/challenges', ChallengeListResponseSchema)).challenges;
    },

    async startGame(challengeId) {
      const game = await createGame(challengeId).catch(async (error: unknown) => {
        if (!isApiClientError(error) || error.code !== 'unauthorized') throw error;
        await startGuestSession();
        return createGame(challengeId);
      });
      const { imagePath, corners, attribution } = game.map;
      return {
        id: game.id,
        title: game.challenge.title,
        roundCount: game.challenge.roundCount,
        timeLimitSeconds: game.challenge.timeLimitSeconds,
        map: { url: api.url(imagePath), corners, attribution },
      };
    },

    async startRound(gameId, round) {
      const started = await api.post(`${roundPath(gameId, round)}/start`, RoundSchema);
      return {
        number: started.number,
        photoUrl: api.url(started.photoPath),
        elapsedSeconds: started.elapsedSeconds,
      };
    },

    async submitGuess(gameId, round, position) {
      try {
        return await api.post(`${roundPath(gameId, round)}/guess`, RoundResultSchema, { position });
      } catch (error) {
        if (!isApiClientError(error) || error.code !== 'conflict') throw error;
        // O palpite anterior pode ter chegado sem que a resposta voltasse: nesse caso, o resultado já existe.
        const { results } = await api.get(`/games/${gameId}`, GameSchema);
        const result = results.find((item) => item.round === round);
        if (result === undefined) throw error;
        return result;
      }
    },
  };
}
