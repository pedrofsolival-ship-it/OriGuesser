import { ChallengeIdSchema, type Challenge } from '@origuesser/shared';
import { and, eq, isNotNull, sql } from 'drizzle-orm';
import { challengePhotos, challenges, orienteeringMaps, photos } from '../../db/schema';

/** Colunas que descrevem um desafio nas respostas da API. */
export const challengeColumns = {
  id: challenges.id,
  title: challenges.title,
  description: challenges.description,
  roundCount: challenges.roundCount,
  timeLimitSeconds: challenges.timeLimitSeconds,
};

/** Representação de um desafio nas respostas da API. */
export function toChallenge(row: Omit<Challenge, 'id'> & { readonly id: string }): Challenge {
  return {
    id: ChallengeIdSchema.parse(row.id),
    title: row.title,
    description: row.description,
    roundCount: row.roundCount,
    timeLimitSeconds: row.timeLimitSeconds,
  };
}

/**
 * Condição de um desafio que se pode jogar: público, com o mapa georreferenciado e com fotografias aprovadas em número
 * suficiente. A consulta tem de juntar `orienteering_maps`.
 *
 * Os desafios de clube e privados só ficam acessíveis com os papéis (AUT-05); até lá, ninguém os joga.
 */
export function isPlayable() {
  return and(
    eq(challenges.visibility, 'public'),
    isNotNull(orienteeringMaps.extent),
    sql`(
      select count(*) from ${challengePhotos}
      join ${photos} on ${photos.id} = ${challengePhotos.photoId}
      where ${challengePhotos.challengeId} = ${challenges.id} and ${photos.status} = 'approved'
    ) >= ${challenges.roundCount}`,
  );
}
