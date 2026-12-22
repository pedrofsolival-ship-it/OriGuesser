import { z } from 'zod';
import { ChallengeSchema, RoundNumberSchema } from './challenges';
import { LatLngSchema } from './coordinates';
import { ChallengeIdSchema, GameIdSchema } from './ids';

/** Caminho sob o prefixo da API (por exemplo, de uma imagem). */
const ApiPathSchema = z.string().startsWith('/');

/** Mapa de orientação sobre o qual se joga. */
export const GameMapSchema = z.object({
  imagePath: ApiPathSchema,
  /** Cantos superior esquerdo, superior direito, inferior direito e inferior esquerdo. */
  corners: z.tuple([LatLngSchema, LatLngSchema, LatLngSchema, LatLngSchema]),
  /** Autoria e licença do mapa. */
  attribution: z.string().nullable(),
});
/** Mapa de uma partida, inferido de {@link GameMapSchema}. */
export type GameMap = z.infer<typeof GameMapSchema>;

/** Pedido de `POST /games`. */
export const StartGameRequestSchema = z.strictObject({ challengeId: ChallengeIdSchema });
/** Pedido de início de partida, inferido de {@link StartGameRequestSchema}. */
export type StartGameRequest = z.infer<typeof StartGameRequestSchema>;

/**
 * Ronda em curso. Não pode conter nada que revele o local: nem coordenadas, nem o identificador da fotografia,
 * nem o nome do ficheiro (JOG-04).
 */
export const RoundSchema = z.object({
  number: RoundNumberSchema,
  photoPath: ApiPathSchema,
  /** Tempo já decorrido no servidor. */
  elapsedSeconds: z.number().min(0),
});
/** Ronda em curso, inferida de {@link RoundSchema}. */
export type Round = z.infer<typeof RoundSchema>;

/** Pedido de `POST /games/:gameId/rounds/:round/guess`; `position` nula para terminar a ronda sem palpite. */
export const GuessRequestSchema = z.strictObject({ position: LatLngSchema.nullable() });
/** Palpite, inferido de {@link GuessRequestSchema}. */
export type GuessRequest = z.infer<typeof GuessRequestSchema>;

/** Resultado de uma ronda terminada. */
export const RoundResultSchema = z.object({
  round: RoundNumberSchema,
  /** Nulo se a ronda terminou sem um palpite dentro do tempo. */
  guess: LatLngSchema.nullable(),
  target: LatLngSchema,
  /** Nula sem palpite. */
  distanceMeters: z.number().min(0).nullable(),
  elapsedSeconds: z.number().min(0),
  points: z.int().min(0),
  maxPoints: z.int().min(1),
});
/** Resultado de uma ronda, inferido de {@link RoundResultSchema}. */
export type RoundResult = z.infer<typeof RoundResultSchema>;

/** Estado de uma partida: permite retomá-la e, no fim, é o seu resumo. */
export const GameSchema = z.object({
  id: GameIdSchema,
  challenge: ChallengeSchema,
  map: GameMapSchema,
  /** Resultados das rondas terminadas, por ordem. */
  results: z.array(RoundResultSchema),
  totalPoints: z.int().min(0),
  finished: z.boolean(),
});
/** Partida, inferida de {@link GameSchema}. */
export type Game = z.infer<typeof GameSchema>;

/** Parâmetros de caminho de uma partida. */
export const GameParamsSchema = z.strictObject({ gameId: GameIdSchema });
/** Parâmetros de caminho de uma ronda. */
export const RoundParamsSchema = z.strictObject({
  gameId: GameIdSchema,
  round: z.string().regex(/^[1-9]\d?$/),
});
