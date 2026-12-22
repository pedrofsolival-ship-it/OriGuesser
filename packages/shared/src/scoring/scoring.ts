import { z } from 'zod';

/** Resultado de uma ronda, a partir do qual se calculam os pontos. */
export interface RoundResultInput {
  /** Distância entre o palpite e o local correto, em metros. */
  readonly distanceMeters: number;
  /** Tempo gasto na ronda, em segundos. */
  readonly elapsedSeconds: number;
  /** Tempo máximo da ronda, em segundos; `null` se não houver limite. */
  readonly timeLimitSeconds: number | null;
}

/** Pontos de uma ronda. */
export interface RoundScore {
  readonly points: number;
  readonly maxPoints: number;
}

const distanceParams = {
  /** Pontuação máxima de uma ronda. */
  maxPoints: z.int().min(1).max(1_000_000),
  /** Distância até à qual se obtém a pontuação máxima, em metros. */
  toleranceMeters: z.number().min(0).max(10_000),
  /** Distância a que se obtém metade da pontuação, em metros. */
  halfPointsDistanceMeters: z.number().positive().max(100_000),
};
const halfAfterTolerance = {
  path: ['halfPointsDistanceMeters'],
  error: 'Must be greater than toleranceMeters.',
};

const DistanceExponentialParamsSchema = z
  .strictObject(distanceParams)
  .refine((p) => p.halfPointsDistanceMeters > p.toleranceMeters, halfAfterTolerance);
const DistanceTimeParamsSchema = z
  .strictObject({
    ...distanceParams,
    /** Parte da pontuação que se perde ao gastar todo o tempo: 0 (nenhuma) a 1 (toda). */
    timeWeight: z.number().min(0).max(1),
  })
  .refine((p) => p.halfPointsDistanceMeters > p.toleranceMeters, halfAfterTolerance);

/**
 * Configuração da pontuação de um desafio. A versão identifica a fórmula: mudar uma fórmula exige uma versão
 * nova, para que qualquer pontuação antiga possa ser recalculada.
 */
export const ScoringConfigSchema = z.discriminatedUnion('strategy', [
  z.strictObject({
    strategy: z.literal('distance_exponential'),
    version: z.literal(1),
    params: DistanceExponentialParamsSchema,
  }),
  z.strictObject({
    strategy: z.literal('distance_time'),
    version: z.literal(1),
    params: DistanceTimeParamsSchema,
  }),
]);
/** Configuração da pontuação de um desafio, inferida de {@link ScoringConfigSchema}. */
export type ScoringConfig = z.infer<typeof ScoringConfigSchema>;

/** Perfil equilibrado (P17): 5000 pontos até 5 m, metade a 50 m, sem bónus de tempo. */
export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  strategy: 'distance_exponential',
  version: 1,
  params: { maxPoints: 5000, toleranceMeters: 5, halfPointsDistanceMeters: 50 },
};

type ParamsOf<S extends ScoringConfig['strategy']> = Extract<
  ScoringConfig,
  { strategy: S }
>['params'];

/** Fórmula de pontuação: função pura e determinista. */
export interface ScoringStrategy<P> {
  readonly id: ScoringConfig['strategy'];
  readonly version: number;
  /** Pontos antes do arredondamento. */
  compute(input: RoundResultInput, params: P): number;
}

function distancePoints(
  distanceMeters: number,
  p: { maxPoints: number; toleranceMeters: number; halfPointsDistanceMeters: number },
): number {
  if (distanceMeters <= p.toleranceMeters) return p.maxPoints;
  const halvings =
    (distanceMeters - p.toleranceMeters) / (p.halfPointsDistanceMeters - p.toleranceMeters);
  return p.maxPoints * 2 ** -halvings;
}

/** Estratégias disponíveis (MASTER_PLAN, ponto 4.6). */
export const SCORING_STRATEGIES: {
  readonly [S in ScoringConfig['strategy']]: ScoringStrategy<ParamsOf<S>>;
} = {
  distance_exponential: {
    id: 'distance_exponential',
    version: 1,
    compute: ({ distanceMeters }, params) => distancePoints(distanceMeters, params),
  },
  distance_time: {
    id: 'distance_time',
    version: 1,
    compute({ distanceMeters, elapsedSeconds, timeLimitSeconds }, params) {
      // Sem limite de tempo não há fator de tempo.
      const used = timeLimitSeconds === null ? 0 : Math.min(1, elapsedSeconds / timeLimitSeconds);
      return distancePoints(distanceMeters, params) * (1 - params.timeWeight * used);
    },
  },
};

/** Calcula os pontos de uma ronda, arredondados ao inteiro. Lança `RangeError` com medidas inválidas. */
export function computeRoundScore(input: RoundResultInput, config: ScoringConfig): RoundScore {
  const { distanceMeters, elapsedSeconds, timeLimitSeconds } = input;
  if (
    !(distanceMeters >= 0) ||
    !(elapsedSeconds >= 0) ||
    (timeLimitSeconds !== null && !(timeLimitSeconds > 0))
  ) {
    throw new RangeError('Invalid round result.');
  }
  const points =
    config.strategy === 'distance_exponential'
      ? SCORING_STRATEGIES.distance_exponential.compute(input, config.params)
      : SCORING_STRATEGIES.distance_time.compute(input, config.params);
  return { points: Math.round(points), maxPoints: config.params.maxPoints };
}
