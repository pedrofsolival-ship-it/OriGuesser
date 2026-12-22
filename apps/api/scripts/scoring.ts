import type { ScoringConfig } from '@origuesser/shared';
import { and, eq } from 'drizzle-orm';
import type { OrmTransaction } from '../src/db';
import { scoringConfigs } from '../src/db/schema';

/** Devolve o identificador de uma configuração de pontuação, criando-a se ainda não existir. */
export async function ensureScoringConfig(
  tx: OrmTransaction,
  config: ScoringConfig,
): Promise<string> {
  await tx.insert(scoringConfigs).values(config).onConflictDoNothing();
  const [row] = await tx
    .select({ id: scoringConfigs.id })
    .from(scoringConfigs)
    .where(
      and(
        eq(scoringConfigs.strategy, config.strategy),
        eq(scoringConfigs.version, config.version),
        eq(scoringConfigs.params, config.params),
      ),
    );
  if (row === undefined) throw new Error('The scoring configuration was not created.');
  return row.id;
}
