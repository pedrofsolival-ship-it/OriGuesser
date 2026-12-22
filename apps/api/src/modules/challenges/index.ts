import { ChallengeListResponseSchema, type ChallengeListResponse } from '@origuesser/shared';
import { desc, eq } from 'drizzle-orm';
import { challenges, orienteeringMaps } from '../../db/schema';
import type { ApiModule } from '..';
import { challengeColumns, isPlayable, toChallenge } from './playable';

const MAX_LISTED = 100;

/** Desafios (JOG-02): por agora, só a lista dos que se podem jogar. A gestão depende dos papéis (AUT-05). */
export const challengesModule: ApiModule = (app, { db }) => {
  app.get(
    '/challenges',
    {
      schema: {
        tags: ['challenges'],
        summary: 'Desafios públicos que se podem jogar, do mais recente para o mais antigo',
        response: { 200: ChallengeListResponseSchema },
      },
    },
    async () => {
      const rows = await db.orm
        .select(challengeColumns)
        .from(challenges)
        .innerJoin(orienteeringMaps, eq(orienteeringMaps.id, challenges.mapId))
        .where(isPlayable())
        .orderBy(desc(challenges.createdAt), challenges.id)
        .limit(MAX_LISTED);
      return { challenges: rows.map(toChallenge) } satisfies ChallengeListResponse;
    },
  );
  return Promise.resolve();
};
