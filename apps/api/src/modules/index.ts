import type { Server } from 'node:http';
import type { FastifyPluginAsync } from 'fastify';
import type { AppConfig } from '../config';
import type { Database } from '../db';
import type { BackgroundTasks } from '../infra/background';
import type { Mailer } from '../infra/mail';
import type { ObjectStorage } from '../infra/storage';
import type { ZodTypeProvider } from '../plugins/zod';
import { authModule } from './auth';
import { challengesModule } from './challenges';
import { gamesModule } from './games';

/** Dependências que a aplicação entrega a cada módulo de domínio. */
export interface ApiModuleOptions {
  readonly db: Database;
  readonly config: AppConfig;
  readonly mailer: Mailer;
  readonly background: BackgroundTasks;
  readonly storage: ObjectStorage;
}

/**
 * Módulo de domínio da API (autenticação, mapas, fotografias, jogo...). É um plugin do Fastify
 * registado com o prefixo `/api`, com as rotas validadas por esquemas zod
 * (`app.withTypeProvider<ZodTypeProvider>()`).
 *
 * Regras para quem escreve módulos:
 *
 * - Os hooks `onSend` e `preSerialization` **nunca lançam** (usar `try/catch`): um erro lançado
 *   nestes hooks acontece depois de o tratamento de erros comum e o Fastify responde com o seu
 *   formato por omissão, fora de `{ error: { code, message, details? } }`. As respostas de erro
 *   comuns já seguem serializadas e não passam por `preSerialization`.
 * - Só se aceita `application/json` nos corpos (o analisador de `text/plain` foi removido: 415).
 * - As rotas `GET` nunca alteram estado: a proteção CSRF (`plugins/csrf.ts`) só se aplica aos
 *   restantes métodos, em que exige o cabeçalho `Origin` da aplicação web.
 * - Para erros de domínio, lançar `ApiHttpError` (`src/errors.ts`); os cabeçalhos `Allow`,
 *   `Retry-After` e `WWW-Authenticate` podem seguir no quarto argumento.
 */
export type ApiModule = FastifyPluginAsync<ApiModuleOptions, Server, ZodTypeProvider>;

/** Módulos registados por omissão em `/api/*`. As tarefas seguintes acrescentam aqui o seu módulo. */
export const apiModules: readonly ApiModule[] = [authModule, challengesModule, gamesModule];
