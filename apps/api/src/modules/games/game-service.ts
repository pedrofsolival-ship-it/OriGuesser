import {
  computeRoundScore,
  GameIdSchema,
  haversineMeters,
  ScoringConfigSchema,
  type Game,
  type LatLng,
  type RoundResult,
} from '@origuesser/shared';
import { and, asc, eq, isNotNull, isNull, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { OrmClient } from '../../db';
import {
  challengePhotos,
  challenges,
  gameRounds,
  games,
  guesses,
  orienteeringMaps,
  photos,
  scoringConfigs,
} from '../../db/schema';
import { ApiHttpError } from '../../errors';
import type { Player } from '../auth/sessions';
import { challengeColumns, isPlayable, toChallenge } from '../challenges/playable';

/** Regras de uma partida. Quem não a joga recebe sempre 404, como se ela não existisse. */
export interface GameService {
  /** Cria uma partida e sorteia as fotografias das rondas. */
  create(player: Player, challengeId: string): Promise<Game>;
  /** Estado da partida: resultados das rondas terminadas e, no fim, o resumo. */
  read(player: Player, gameId: string): Promise<Game>;
  /**
   * Inicia uma ronda e o seu relógio; só depois de a anterior terminar. Repetir o pedido não reinicia o relógio.
   *
   * @returns Tempo já decorrido, em segundos.
   */
  startRound(player: Player, gameId: string, round: number): Promise<number>;
  /** Termina a ronda com um palpite, ou sem ele (`null`). Um palpite fora do tempo não conta. */
  submitGuess(
    player: Player,
    gameId: string,
    round: number,
    position: LatLng | null,
  ): Promise<RoundResult>;
  /** Chave da imagem do mapa no armazenamento. */
  mapKey(player: Player, gameId: string): Promise<string>;
  /** Chave da fotografia de uma ronda já iniciada. */
  photoKey(player: Player, gameId: string, round: number): Promise<string>;
}

const gameNotFound = () => new ApiHttpError('not_found', 'Game not found.');
const roundNotFound = () => new ApiHttpError('not_found', 'Round not found.');

const ownedBy = (player: Player) =>
  'userId' in player
    ? eq(games.userId, player.userId)
    : eq(games.guestSessionId, player.guestSessionId);

/** Condição da ronda `round` da partida `gameId`. A consulta tem de juntar `games`. */
const isRound = (player: Player, gameId: string, round: number) =>
  and(eq(gameRounds.gameId, gameId), eq(gameRounds.number, round), ownedBy(player));

const secondsSince = (start: typeof gameRounds.startedAt, end: ReturnType<typeof sql>) =>
  sql<number>`greatest(0, extract(epoch from ${end} - ${start}))::float8`;

/** O tempo apresentado nunca passa do limite, mesmo que o pedido tenha chegado depois. */
const withinLimit = (seconds: number, limit: number | null) =>
  limit === null ? seconds : Math.min(seconds, limit);

/** Cria o serviço de partidas. */
export function createGameService(
  orm: OrmClient,
  options: { readonly guessToleranceMs: number },
): GameService {
  const read = async (player: Player, gameId: string): Promise<Game> => {
    const [game] = await orm
      .select({
        challenge: { ...challengeColumns, timeLimitSeconds: games.timeLimitSeconds },
        corners: orienteeringMaps.extent,
        attribution: orienteeringMaps.attribution,
        maxPoints: sql<number>`(${scoringConfigs.params} ->> 'maxPoints')::int`,
      })
      .from(games)
      .innerJoin(challenges, eq(challenges.id, games.challengeId))
      .innerJoin(orienteeringMaps, eq(orienteeringMaps.id, challenges.mapId))
      .innerJoin(scoringConfigs, eq(scoringConfigs.id, games.scoringConfigId))
      .where(and(eq(games.id, gameId), ownedBy(player)));
    if (game === undefined) throw gameNotFound();
    if (game.corners === null) throw new Error('The map of a game must be georeferenced.');

    const rounds = await orm
      .select({
        number: gameRounds.number,
        target: gameRounds.target,
        points: gameRounds.points,
        guess: guesses.position,
        distanceMeters: guesses.distanceMeters,
        elapsedSeconds: secondsSince(gameRounds.startedAt, sql`${gameRounds.finishedAt}`),
      })
      .from(gameRounds)
      .leftJoin(guesses, eq(guesses.roundId, gameRounds.id))
      .where(eq(gameRounds.gameId, gameId))
      .orderBy(asc(gameRounds.number));

    const { challenge, maxPoints } = game;
    const results = rounds.flatMap(({ number, target, points, elapsedSeconds, ...round }) =>
      // O local correto só sai daqui depois de a ronda terminar.
      target === null || points === null
        ? []
        : [
            {
              round: number,
              guess: round.guess,
              target,
              distanceMeters: round.distanceMeters,
              elapsedSeconds: withinLimit(elapsedSeconds, challenge.timeLimitSeconds),
              points,
              maxPoints,
            },
          ],
    );
    return {
      id: GameIdSchema.parse(gameId),
      // O desafio pode ter mudado desde o início: valem as rondas sorteadas.
      challenge: toChallenge({ ...challenge, roundCount: rounds.length }),
      map: {
        imagePath: `/games/${gameId}/map`,
        corners: [...game.corners],
        attribution: game.attribution,
      },
      results,
      totalPoints: results.reduce((total, result) => total + result.points, 0),
      finished: results.length === rounds.length,
    };
  };

  return {
    read,

    async create(player, challengeId) {
      const gameId = await orm.transaction(async (tx) => {
        const [challenge] = await tx
          .select({
            roundCount: challenges.roundCount,
            scoringConfigId: challenges.scoringConfigId,
            timeLimitSeconds: challenges.timeLimitSeconds,
          })
          .from(challenges)
          .innerJoin(orienteeringMaps, eq(orienteeringMaps.id, challenges.mapId))
          .where(and(eq(challenges.id, challengeId), isPlayable()));
        if (challenge === undefined) throw new ApiHttpError('not_found', 'Challenge not found.');
        const { roundCount, ...rules } = challenge;

        const [game] = await tx
          .insert(games)
          .values({ challengeId, ...rules, ...player })
          .returning({ id: games.id });
        if (game === undefined) throw new Error('insert returned no row');

        const drawn = await tx
          .select({ photoId: photos.id })
          .from(challengePhotos)
          .innerJoin(photos, eq(photos.id, challengePhotos.photoId))
          .where(and(eq(challengePhotos.challengeId, challengeId), eq(photos.status, 'approved')))
          // Aleatoriedade criptográfica: ao contrário de `random()`, o sorteio não se pode prever.
          .orderBy(sql`gen_random_uuid()`)
          .limit(roundCount);
        if (drawn.length < roundCount) {
          throw new ApiHttpError('conflict', 'The challenge does not have enough photos.');
        }
        await tx
          .insert(gameRounds)
          .values(
            drawn.map(({ photoId }, index) => ({ gameId: game.id, number: index + 1, photoId })),
          );
        return game.id;
      });
      return read(player, gameId);
    },

    async startRound(player, gameId, round) {
      const previous = alias(gameRounds, 'previous');
      // Uma só instrução: dois pedidos em simultâneo ficam com a mesma hora de início.
      const [started] = await orm
        .update(gameRounds)
        .set({ startedAt: sql`coalesce(${gameRounds.startedAt}, clock_timestamp())` })
        .from(games)
        .where(
          and(
            eq(games.id, gameRounds.gameId),
            isRound(player, gameId, round),
            isNull(gameRounds.finishedAt),
            or(
              eq(gameRounds.number, 1),
              sql`exists (${orm
                .select({ one: sql`1` })
                .from(previous)
                .where(
                  and(
                    eq(previous.gameId, gameId),
                    eq(previous.number, round - 1),
                    isNotNull(previous.finishedAt),
                  ),
                )})`,
            ),
          ),
        )
        .returning({ elapsed: secondsSince(gameRounds.startedAt, sql`clock_timestamp()`) });
      if (started !== undefined) return started.elapsed;

      const [existing] = await orm
        .select({ id: gameRounds.id })
        .from(gameRounds)
        .innerJoin(games, eq(games.id, gameRounds.gameId))
        .where(isRound(player, gameId, round));
      if (existing === undefined) throw roundNotFound();
      throw new ApiHttpError('conflict', 'The round is over, or the previous one is not.');
    },

    async submitGuess(player, gameId, round, position) {
      return orm.transaction(async (tx) => {
        // Bloqueia a ronda: de dois palpites em simultâneo, o segundo espera e encontra-a terminada.
        const [current] = await tx
          .select({
            id: gameRounds.id,
            startedAt: gameRounds.startedAt,
            finishedAt: gameRounds.finishedAt,
            timeLimitSeconds: games.timeLimitSeconds,
            target: photos.position,
            strategy: scoringConfigs.strategy,
            version: scoringConfigs.version,
            params: scoringConfigs.params,
          })
          .from(gameRounds)
          .innerJoin(games, eq(games.id, gameRounds.gameId))
          .innerJoin(photos, eq(photos.id, gameRounds.photoId))
          .innerJoin(scoringConfigs, eq(scoringConfigs.id, games.scoringConfigId))
          .where(isRound(player, gameId, round))
          .for('update', { of: gameRounds });
        if (current === undefined) throw roundNotFound();
        if (current.startedAt === null) {
          throw new ApiHttpError('conflict', 'The round has not started.');
        }
        if (current.finishedAt !== null) {
          throw new ApiHttpError('conflict', 'The round is already over.');
        }

        // Só depois do bloqueio, e com o relógio da base de dados, que também marcou o início.
        const [clock] = await tx
          .select({ elapsed: secondsSince(gameRounds.startedAt, sql`clock_timestamp()`) })
          .from(gameRounds)
          .where(eq(gameRounds.id, current.id));
        if (clock === undefined) throw new Error('the locked round disappeared');

        const { target, timeLimitSeconds: limit } = current;
        const inTime = limit === null || clock.elapsed <= limit + options.guessToleranceMs / 1000;
        const guess = inTime ? position : null;
        const elapsedSeconds = withinLimit(clock.elapsed, limit);
        const distanceMeters = guess === null ? null : haversineMeters(guess, target);
        const config = ScoringConfigSchema.parse({
          strategy: current.strategy,
          version: current.version,
          params: current.params,
        });
        const points =
          distanceMeters === null
            ? 0
            : computeRoundScore({ distanceMeters, elapsedSeconds, timeLimitSeconds: limit }, config)
                .points;

        await tx
          .update(gameRounds)
          .set({
            finishedAt: sql`${gameRounds.startedAt} + make_interval(secs => ${clock.elapsed})`,
            target,
            points,
          })
          .where(eq(gameRounds.id, current.id));
        if (guess !== null && distanceMeters !== null) {
          await tx.insert(guesses).values({ roundId: current.id, position: guess, distanceMeters });
        }
        return {
          round,
          guess,
          target,
          distanceMeters,
          elapsedSeconds,
          points,
          maxPoints: config.params.maxPoints,
        };
      });
    },

    async mapKey(player, gameId) {
      const [row] = await orm
        .select({ key: orienteeringMaps.imageKey })
        .from(games)
        .innerJoin(challenges, eq(challenges.id, games.challengeId))
        .innerJoin(orienteeringMaps, eq(orienteeringMaps.id, challenges.mapId))
        .where(and(eq(games.id, gameId), ownedBy(player)));
      if (row === undefined) throw gameNotFound();
      return row.key;
    },

    async photoKey(player, gameId, round) {
      const [row] = await orm
        .select({ key: photos.imageKey })
        .from(gameRounds)
        .innerJoin(games, eq(games.id, gameRounds.gameId))
        .innerJoin(photos, eq(photos.id, gameRounds.photoId))
        .where(
          and(
            isRound(player, gameId, round),
            isNotNull(gameRounds.startedAt),
            // Uma fotografia rejeitada a meio de uma partida deixa logo de ser servida.
            eq(photos.status, 'approved'),
          ),
        );
      if (row === undefined || row.key === null) throw roundNotFound();
      return row.key;
    },
  };
}
