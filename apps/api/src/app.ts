import { randomUUID } from 'node:crypto';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { Duplex } from 'node:stream';
import Fastify, {
  type FastifyBaseLogger,
  type FastifyInstance,
  type FastifyServerOptions,
} from 'fastify';
import { API_ERROR_HTTP_STATUS } from '@origuesser/shared';
import type { AppConfig } from './config';
import { createDatabase, type Database } from './db';
import { ApiHttpError } from './errors';
import { apiModules, type ApiModule } from './modules';
import {
  registerErrorHandling,
  sendErrorResponse,
  toErrorResponse,
} from './plugins/error-handling';
import { registerOpenApi } from './plugins/openapi';
import { registerZodValidation, type ZodTypeProvider } from './plugins/zod';
import { healthRoutes } from './routes/health';

/** Tamanho máximo do corpo de um pedido JSON, em bytes (1 MiB). Os envios de ficheiros (FOT) terão limites próprios. */
export const BODY_LIMIT_BYTES = 1_048_576;

/** Prefixo dos módulos de domínio. O `/health` e o `/docs` ficam na raiz. */
export const API_PREFIX = '/api';

/** Instância do Fastify com o provedor de tipos zod. */
export type App = FastifyInstance<
  Server,
  IncomingMessage,
  ServerResponse,
  FastifyBaseLogger,
  ZodTypeProvider
>;

/** Opções de {@link buildApp}. */
export interface BuildAppOptions {
  /** Configuração validada (ver `loadConfig`). */
  readonly config: AppConfig;
  /**
   * Ligação à base de dados. Por omissão cria-se uma a partir de `config.databaseUrl`.
   * A aplicação fica com a posse da ligação e fecha-a quando termina (`app.close()`).
   */
  readonly db?: Database;
  /** Módulos de domínio a registar em `/api`; por omissão {@link apiModules}. */
  readonly modules?: readonly ApiModule[];
  /** Destino dos registos (pino); por omissão o `stdout`. Serve para os testes capturarem os registos. */
  readonly logStream?: { write(message: string): void };
}

/** Remove a *query string* do URL: pode conter dados sensíveis (por exemplo, o token de uma ligação mágica). */
function pathOnly(url: string): string {
  const queryStart = url.indexOf('?');
  return queryStart === -1 ? url : url.slice(0, queryStart);
}

/**
 * Responde a erros de protocolo HTTP detetados pelo Node antes de existir um pedido (cabeçalhos
 * malformados, por exemplo) com o formato de erro da API. Sem isto o Node/Fastify responderia com
 * um corpo `{ error, message, statusCode }` fora do contrato.
 */
export function handleClientError(error: NodeJS.ErrnoException, socket: Duplex): void {
  if (
    error.code === 'ECONNRESET' ||
    error.code === 'ERR_HTTP_REQUEST_TIMEOUT' ||
    !socket.writable
  ) {
    socket.destroy();
    return;
  }
  const { statusCode, body } = toErrorResponse({
    statusCode: API_ERROR_HTTP_STATUS.validation_error,
  });
  const payload = JSON.stringify(body);
  socket.end(
    `HTTP/1.1 ${String(statusCode)} Bad Request\r\n` +
      'Content-Type: application/json; charset=utf-8\r\n' +
      `Content-Length: ${String(Buffer.byteLength(payload))}\r\n` +
      'Connection: close\r\n\r\n' +
      payload,
  );
}

/**
 * Constrói a aplicação Fastify: registos estruturados (pino), validação com zod, tratamento de
 * erros comum, `/health`, módulos em `/api/*` e, em desenvolvimento, o OpenAPI em `/docs`.
 *
 * Não escuta numa porta (ver `server.ts`); os testes usam `app.inject`.
 */
export async function buildApp(options: BuildAppOptions): Promise<App> {
  const { config } = options;

  const serverOptions: FastifyServerOptions = {
    logger: {
      level: config.logLevel,
      ...(options.logStream ? { stream: options.logStream } : {}),
      serializers: {
        // Só método e caminho: sem cabeçalhos, endereço IP nem query string (dados pessoais e tokens).
        req: (request: { method?: string; url?: string }) => ({
          ...(request.method === undefined ? {} : { method: request.method }),
          ...(request.url === undefined ? {} : { url: pathOnly(request.url) }),
        }),
        res: (reply: { statusCode?: number }) =>
          reply.statusCode === undefined ? {} : { statusCode: reply.statusCode },
      },
    },
    genReqId: () => randomUUID(),
    requestIdHeader: false,
    bodyLimit: BODY_LIMIT_BYTES,
    // O 503 embutido do Fastify durante o encerramento não segue o formato de erro: ver o hook onRequest.
    return503OnClosing: false,
    clientErrorHandler: handleClientError,
    frameworkErrors: (error, _request, reply) => {
      sendErrorResponse(reply, toErrorResponse(error));
    },
  };
  const app = Fastify(serverOptions).withTypeProvider<ZodTypeProvider>();

  registerErrorHandling(app);
  registerZodValidation(app);

  let closing = false;
  app.addHook('preClose', () => {
    closing = true;
  });
  app.addHook('onRequest', (request, reply, done) => {
    void reply.header('x-request-id', request.id);
    if (closing) {
      void reply.header('connection', 'close');
      done(new ApiHttpError('service_unavailable', 'Server is shutting down.'));
      return;
    }
    done();
  });

  if (config.nodeEnv === 'development') {
    await registerOpenApi(app);
  }

  const db =
    options.db ??
    createDatabase({
      connectionString: config.databaseUrl,
      onError: (error) => {
        app.log.error({ err: error }, 'database pool error');
      },
    });
  app.addHook('onClose', async () => {
    await db.close();
  });

  await app.register(healthRoutes, { db });
  await app.register(
    async (api) => {
      for (const module of options.modules ?? apiModules) {
        await api.register(module, { db });
      }
    },
    { prefix: API_PREFIX },
  );

  return app;
}
