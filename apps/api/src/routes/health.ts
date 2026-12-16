import type { FastifyPluginCallback } from 'fastify';
import { ApiErrorBodySchema } from '@origuesser/shared';
import { z } from 'zod';
import type { Database } from '../db';
import { ApiHttpError } from '../errors';
import type { ZodTypeProvider } from '../plugins/zod';

/** Prazo máximo da verificação da base de dados no `/health`, em milissegundos. */
export const HEALTH_DATABASE_TIMEOUT_MS = 2_000;

/** Corpo da resposta `200` do `/health`. */
export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  database: z.literal('up'),
});

/** Corpo da resposta `200` do `/health`, inferido de {@link HealthResponseSchema}. */
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

/** Opções do plugin de saúde. */
export interface HealthRoutesOptions {
  readonly db: Database;
}

/**
 * `GET /health`: estado da API e da base de dados, para o Docker e para a monitorização.
 * Responde `200` quando a base de dados responde e `503` (`service_unavailable`) quando não;
 * o motivo da falha fica nos registos, nunca na resposta.
 */
export const healthRoutes: FastifyPluginCallback<HealthRoutesOptions> = (app, { db }, done) => {
  app.withTypeProvider<ZodTypeProvider>().get(
    '/health',
    {
      schema: {
        tags: ['system'],
        summary: 'Estado da API e da base de dados',
        response: { 200: HealthResponseSchema, 503: ApiErrorBodySchema },
      },
    },
    async (request) => {
      try {
        await db.ping(HEALTH_DATABASE_TIMEOUT_MS);
      } catch (error) {
        request.log.warn({ err: error }, 'database health check failed');
        throw new ApiHttpError('service_unavailable', 'Database unavailable.');
      }
      return { status: 'ok', database: 'up' } satisfies HealthResponse;
    },
  );
  done();
};
