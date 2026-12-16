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
    return {
      statusCode: error.statusCode,
      body: createApiError(error.code, error.message, error.details),
    };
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
  if (status === 503) return genericError('service_unavailable');
  if (status !== undefined && status >= 400 && status < 500) {
    if (code === 'FST_ERR_BAD_URL') return genericError('validation_error', 'Malformed URL.');
    if (status === 400 && code?.startsWith('FST_ERR_CTP_') === true) {
      return genericError('validation_error', 'Malformed request body.');
    }
    // Outros 4xx sem código próprio no catálogo (por exemplo 406, 408, 431): erro do cliente.
    return genericError(CODE_BY_STATUS.get(status) ?? 'validation_error');
  }
  return genericError('internal_error');
}

/** Envia uma resposta de erro já construída. */
export function sendErrorResponse(reply: FastifyReply, response: ErrorResponse): void {
  void reply.status(response.statusCode).send(response.body);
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
