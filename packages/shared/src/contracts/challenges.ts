import { z } from 'zod';
import { ChallengeIdSchema } from './ids';

/** Número máximo de rondas de um desafio. */
export const MAX_ROUNDS = 20;

/** Número de uma ronda, a partir de 1. */
export const RoundNumberSchema = z.int().min(1).max(MAX_ROUNDS);

/** Desafio que se pode jogar. */
export const ChallengeSchema = z.object({
  id: ChallengeIdSchema,
  title: z.string(),
  description: z.string().nullable(),
  roundCount: RoundNumberSchema,
  /** Tempo máximo de cada ronda; `null` sem limite. */
  timeLimitSeconds: z.number().positive().nullable(),
});
/** Desafio, inferido de {@link ChallengeSchema}. */
export type Challenge = z.infer<typeof ChallengeSchema>;

/** Resposta de `GET /challenges`. */
export const ChallengeListResponseSchema = z.object({ challenges: z.array(ChallengeSchema) });
/** Lista de desafios, inferida de {@link ChallengeListResponseSchema}. */
export type ChallengeListResponse = z.infer<typeof ChallengeListResponseSchema>;
