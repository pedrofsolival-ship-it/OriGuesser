import type { Server } from 'node:http';
import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../db';
import type { ZodTypeProvider } from '../plugins/zod';

/** Dependências que a aplicação entrega a cada módulo de domínio. */
export interface ApiModuleOptions {
  readonly db: Database;
}

/**
 * Módulo de domínio da API (autenticação, mapas, fotografias, jogo...). É um plugin do Fastify
 * registado com o prefixo `/api`, com as rotas validadas por esquemas zod
 * (`app.withTypeProvider<ZodTypeProvider>()`).
 */
export type ApiModule = FastifyPluginAsync<ApiModuleOptions, Server, ZodTypeProvider>;

/**
 * Módulos registados por omissão em `/api/*`. As tarefas seguintes acrescentam aqui o seu
 * módulo (por exemplo `authModule` na AUT-01). Vazio na ARQ-08.
 */
export const apiModules: readonly ApiModule[] = [];
