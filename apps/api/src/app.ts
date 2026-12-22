import { randomUUID } from 'node:crypto';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { Duplex } from 'node:stream';
import cookie from '@fastify/cookie';
import Fastify, {
  type FastifyBaseLogger,
  type FastifyInstance,
  type FastifyServerOptions,
} from 'fastify';
import { API_ERROR_HTTP_STATUS } from '@origuesser/shared';
import type { AppConfig } from './config';
import { createDatabase, type Database } from './db';
import { ApiHttpError } from './errors';
import { createBackgroundTasks } from './infra/background';
import { createDisabledMailer, createSmtpMailer, type Mailer } from './infra/mail';
import { createStorage, type ObjectStorage } from './infra/storage';
import { apiModules, type ApiModule } from './modules';
import { registerCsrfProtection } from './plugins/csrf';
import {
  registerErrorHandling,
  sendErrorResponse,
  toErrorResponse,
} from './plugins/error-handling';
import {
  LOG_REDACT_PATHS,
  serializeError,
  serializeRequest,
  serializeResponse,
} from './plugins/log-serializers';
import { registerOpenApi } from './plugins/openapi';
import { registerZodValidation, type ZodTypeProvider } from './plugins/zod';
import { healthRoutes } from './routes/health';

/** Tamanho máximo do corpo de um pedido JSON, em bytes (1 MiB). Os envios de ficheiros (FOT) terão limites próprios. */
export const BODY_LIMIT_BYTES = 1_048_576;

/** Prefixo dos módulos de domínio. O `/health` e o `/docs` ficam na raiz. */
export const API_PREFIX = '/api';

/** Instância do Fastify com o fornecedor de tipos zod. */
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
  /** Envio de e-mails; por omissão, SMTP com a configuração. A aplicação fecha-o quando termina. */
  readonly mailer?: Mailer;
  /** Armazenamento das imagens; por omissão, o da configuração. */
  readonly storage?: ObjectStorage;
  /** Módulos de domínio a registar em `/api`; por omissão {@link apiModules}. */
  readonly modules?: readonly ApiModule[];
  /** Destino dos registos (pino); por omissão o `stdout`. Serve para os testes capturarem os registos. */
  readonly logStream?: { write(message: string): void };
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
      // `err`: o Fastify tipa o serializador com a forma do pino; o nosso devolve só campos seguros.
      serializers: { req: serializeRequest, res: serializeResponse, err: serializeError as never },
      redact: { paths: [...LOG_REDACT_PATHS], remove: true },
    },
    genReqId: () => randomUUID(),
    requestIdHeader: false,
    bodyLimit: BODY_LIMIT_BYTES,
    requestTimeout: config.requestTimeoutMs,
    // Só se acredita no `X-Forwarded-For` enviado por estes proxies; sem nenhum, o cabeçalho é ignorado.
    trustProxy: config.trustedProxies.length > 0 ? [...config.trustedProxies] : false,
    // O 503 embutido do Fastify durante o encerramento não segue o formato de erro: ver o hook onRequest.
    return503OnClosing: false,
    clientErrorHandler: handleClientError,
    frameworkErrors: (error, _request, reply) => {
      sendErrorResponse(reply, toErrorResponse(error));
    },
  };
  const app = Fastify(serverOptions).withTypeProvider<ZodTypeProvider>();

  if (config.nodeEnv === 'production' && config.trustedProxies.length === 0) {
    app.log.warn(
      'TRUSTED_PROXIES is empty: behind a reverse proxy, all clients would share the same rate limits.',
    );
  }

  registerErrorHandling(app);
  registerZodValidation(app);
  // Só `application/json` é aceite: sem o analisador de texto simples, um corpo `text/plain`
  // recebe 415 `unsupported_media_type` (e não passa por formulários cross-site sem pré-verificação).
  app.removeContentTypeParser('text/plain');

  let closing = false;
  app.addHook('preClose', () => {
    closing = true;
  });
  // Durante o encerramento, todas as respostas (incluindo as de pedidos em voo) fecham a ligação,
  // para o `close()` não ficar à espera de ligações *keep-alive*.
  app.addHook('onSend', (_request, reply, _payload, done) => {
    if (closing) void reply.header('connection', 'close');
    done();
  });
  app.addHook('onRequest', (request, reply, done) => {
    void reply.header('x-request-id', request.id);
    if (closing) {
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
      statementTimeoutMs: config.databaseStatementTimeoutMs,
      onError: (error) => {
        app.log.error({ err: error }, 'database pool error');
      },
    });
  const { nodeEnv, smtpUrl, mailFrom } = config;
  const mailer =
    options.mailer ??
    (smtpUrl === undefined || mailFrom === undefined
      ? createDisabledMailer()
      : createSmtpMailer({ nodeEnv, smtpUrl, mailFrom }));
  const storage = options.storage ?? createStorage(config.storage);
  const background = createBackgroundTasks(app.log);
  app.addHook('onClose', async () => {
    // As tarefas em curso ainda precisam da base de dados e do correio.
    // Metade do prazo de encerramento: sobra tempo para fechar o resto.
    await background.drain(config.shutdownTimeoutMs / 2);
    mailer.close();
    await db.close();
  });

  await app.register(healthRoutes, { db });
  await app.register(
    async (api) => {
      registerCsrfProtection(api, config.appOrigin);
      await api.register(cookie);
      for (const module of options.modules ?? apiModules) {
        await api.register(module, { db, config, mailer, background, storage });
      }
    },
    { prefix: API_PREFIX },
  );

  return app;
}
