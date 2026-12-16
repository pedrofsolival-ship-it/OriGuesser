import type { FastifyError, FastifyInstance, FastifyReply } from 'fastify';
import {
  API_ERROR_HTTP_STATUS,
  createApiError,
  createValidationError,
  type ApiErrorBody,
  type ApiErrorCode,
} from '@origuesser/shared';
import { z } from 'zod';
import { ApiHttpError } from '../errors';
import { RequestValidationError } from './zod';

/** Resposta de erro pronta a enviar: estado HTTP e corpo `{ error: { code, message, details? } }`. */
export interface ErrorResponse {
  readonly statusCode: number;
  readonly body: ApiErrorBody;
  /** Cabeçalhos a enviar (só `Allow`, `Retry-After` e `WWW-Authenticate`). */
  readonly headers?: Readonly<Record<string, string>>;
}

/** Cabeçalhos de um erro que são reenviados ao cliente (em minúsculas). */
const FORWARDED_HEADERS = ['allow', 'retry-after', 'www-authenticate'] as const;

/** Extrai de `source` (um objeto `headers`) apenas os cabeçalhos permitidos, com valores de texto ou numéricos. */
function forwardedHeaders(source: unknown): Readonly<Record<string, string>> | undefined {
  if (typeof source !== 'object' || source === null) return undefined;
  const result: Record<string, string> = {};
  for (const [name, value] of Object.entries(source)) {
    const lower = name.toLowerCase();
    if (!(FORWARDED_HEADERS as readonly string[]).includes(lower)) continue;
    if (typeof value === 'string' || typeof value === 'number') result[lower] = String(value);
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function withHeaders(response: ErrorResponse, source: unknown): ErrorResponse {
  const headers = forwardedHeaders(source);
  return headers === undefined ? response : { ...response, headers };
}

function headersOf(error: unknown): unknown {
  return typeof error === 'object' && error !== null && 'headers' in error
    ? error.headers
    : undefined;
}

/** Mensagens fixas para erros que não são {@link ApiHttpError}: nunca se reenvia o `message` do erro original. */
const GENERIC_MESSAGES = {
  validation_error: 'Bad request.',
  unauthorized: 'Authentication required.',
  forbidden: 'Access denied.',
  not_found: 'Resource not found.',
  conflict: 'Request conflicts with the current state of the resource.',
  rate_limited: 'Too many requests.',
  payload_too_large: 'Request body is too large.',
  unsupported_media_type: 'Unsupported media type.',
  internal_error: 'Internal server error.',
  service_unavailable: 'Service unavailable.',
} as const satisfies Record<ApiErrorCode, string>;

/** Estados HTTP de erro do cliente (e 503) que têm um código próprio no catálogo. */
const CODE_BY_STATUS = new Map<number, ApiErrorCode>(
  (Object.entries(API_ERROR_HTTP_STATUS) as [ApiErrorCode, number][]).map(([code, status]) => [
    status,
    code,
  ]),
);

function genericError(code: ApiErrorCode, message: string = GENERIC_MESSAGES[code]): ErrorResponse {
  return { statusCode: API_ERROR_HTTP_STATUS[code], body: createApiError(code, message) };
}

function numericStatusCode(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('statusCode' in error)) return undefined;
  return typeof error.statusCode === 'number' ? error.statusCode : undefined;
}

function errorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
  return typeof error.code === 'string' ? error.code : undefined;
}

/**
 * Converte qualquer erro numa resposta que cumpre `ApiErrorBodySchema`.
 *
 * - {@link ApiHttpError}: usa o código, a mensagem e os detalhes escolhidos pelo módulo.
 * - Falha de validação dos esquemas da rota: `validation_error` com `details.issues`.
 * - Erros do Fastify com estado 4xx (corpo malformado, demasiado grande, tipo não suportado...):
 *   código do catálogo correspondente, com mensagem fixa.
 * - Tudo o resto (incluindo um `ZodError` solto, que indica um erro do servidor e não do
 *   cliente): `internal_error` com mensagem genérica. A mensagem e a *stack trace* do erro
 *   original nunca saem para o cliente, em nenhum ambiente; ficam só nos registos.
 */
export function toErrorResponse(error: unknown): ErrorResponse {
  if (error instanceof ApiHttpError) {
    return withHeaders(
      {
        statusCode: error.statusCode,
        body: createApiError(error.code, error.message, error.details),
      },
      error.headers,
    );
  }
  if (error instanceof RequestValidationError) {
    const issues = error.zodError.issues.map((issue) => ({
      ...issue,
      path: [error.part, ...issue.path],
    }));
    return {
      statusCode: API_ERROR_HTTP_STATUS.validation_error,
      body: createValidationError(new z.ZodError(issues), `Invalid request ${error.part}.`),
    };
  }

  const status = numericStatusCode(error);
  const code = errorCode(error);
  if (status === 503) return withHeaders(genericError('service_unavailable'), headersOf(error));
  if (status !== undefined && status >= 400 && status < 500) {
    if (code === 'FST_ERR_BAD_URL') return genericError('validation_error', 'Malformed URL.');
    if (status === 400 && code?.startsWith('FST_ERR_CTP_') === true) {
      return genericError('validation_error', 'Malformed request body.');
    }
    // Limitação conhecida: o estado HTTP é sempre o do catálogo. Um 4xx sem código próprio (por
    // exemplo 405, 406, 408 ou 431) sai como 400 `validation_error`; só se reenviam os
    // cabeçalhos úteis (`Allow`, `Retry-After`, `WWW-Authenticate`) que o erro traga.
    return withHeaders(
      genericError(CODE_BY_STATUS.get(status) ?? 'validation_error'),
      headersOf(error),
    );
  }
  return genericError('internal_error');
}

/** Envia uma resposta de erro já construída. */
export function sendErrorResponse(reply: FastifyReply, response: ErrorResponse): void {
  if (response.headers) void reply.headers(response.headers);
  // O corpo segue já serializado: assim não passa pelos hooks `preSerialization` (que, se
  // lançassem, fariam o Fastify responder fora do formato de erro da API).
  void reply
    .status(response.statusCode)
    .type('application/json; charset=utf-8')
    .send(JSON.stringify(response.body));
}

/**
 * Instala o tratamento de erros comum: todas as respostas de erro, incluindo rota inexistente
 * e erros do próprio Fastify, seguem `{ error: { code, message, details? } }`.
 *
 * Erros 5xx e desconhecidos são registados (com *stack trace*) no pino; o cliente recebe
 * apenas `internal_error` com uma mensagem genérica.
 */
export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    const response = toErrorResponse(error);
    if (response.statusCode < 500) {
      request.log.info(
        { errorCode: response.body.error.code, statusCode: response.statusCode },
        'request rejected',
      );
    } else if (error instanceof ApiHttpError) {
      // Erro deliberado de um módulo (por exemplo 503): só o código, sem *stack trace*.
      request.log.warn(
        { errorCode: error.code, statusCode: response.statusCode },
        'request failed',
      );
    } else {
      request.log.error({ err: error }, 'request failed');
    }
    sendErrorResponse(reply, response);
  });

  app.setNotFoundHandler((_request, reply) => {
    sendErrorResponse(reply, genericError('not_found', 'Route not found.'));
  });
}
