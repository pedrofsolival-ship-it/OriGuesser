import { API_ERROR_CODES, API_ERROR_HTTP_STATUS, errorI18nKey } from '@origuesser/shared';
import type { ApiErrorCode, ErrorI18nKey } from '@origuesser/shared';
import { z } from 'zod';

/** Erro lançado pelo cliente da API em qualquer pedido falhado, no formato comum de erro. */
export class ApiClientError extends Error {
  /** Estado HTTP da resposta, ou `0` quando não foi recebida nenhuma resposta. */
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: unknown;
  /** `true` quando a mensagem veio do servidor; `false` quando o erro foi sintetizado no cliente. */
  readonly fromServer: boolean;

  constructor(init: {
    status: number;
    code: ApiErrorCode;
    message: string;
    details?: unknown;
    fromServer: boolean;
    cause?: unknown;
  }) {
    super(init.message, init.cause === undefined ? undefined : { cause: init.cause });
    this.name = 'ApiClientError';
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.fromServer = init.fromServer;
  }

  /** Chave de tradução da mensagem apresentada ao utilizador para este código. */
  get i18nKey(): ErrorI18nKey {
    return errorI18nKey(this.code);
  }
}

/** Indica se o valor é um {@link ApiClientError}. */
export function isApiClientError(value: unknown): value is ApiClientError {
  return value instanceof ApiClientError;
}

/** Indica se o erro resulta de não ter sido recebida qualquer resposta (sem ligação à rede). */
export function isNetworkError(value: unknown): value is ApiClientError {
  return isApiClientError(value) && value.status === 0;
}

/** Inverso de `API_ERROR_HTTP_STATUS`, mais os estados de intermediários (502 e 504). */
const CODE_BY_STATUS: ReadonlyMap<number, ApiErrorCode> = new Map<number, ApiErrorCode>([
  ...API_ERROR_CODES.map((code): [number, ApiErrorCode] => [API_ERROR_HTTP_STATUS[code], code]),
  [502, 'service_unavailable'],
  [504, 'service_unavailable'],
]);

/** Código de erro para um estado HTTP; `internal_error` quando não há correspondência. */
export function apiErrorCodeFromStatus(status: number): ApiErrorCode {
  return CODE_BY_STATUS.get(status) ?? 'internal_error';
}

/** Corpo de erro com a forma comum mas com código de tipo livre (API mais recente que o cliente). */
const LooseErrorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string().min(1),
    details: z.unknown().optional(),
  }),
});

const KNOWN_CODES: ReadonlySet<string> = new Set(API_ERROR_CODES);

/**
 * Constrói um {@link ApiClientError} a partir do corpo de uma resposta falhada.
 *
 * Um corpo no formato comum é usado tal como está. Se o código for desconhecido, o código é
 * deduzido do estado HTTP, mas a mensagem e os detalhes do servidor são conservados. Qualquer
 * outro corpo (erros por omissão do Fastify, intermediários, páginas HTML) é substituído por um
 * erro sintetizado a partir do estado HTTP.
 */
export function apiErrorFromResponse(status: number, body: unknown): ApiClientError {
  const parsed = LooseErrorBodySchema.safeParse(body);
  if (parsed.success) {
    const { code, message, details } = parsed.data.error;
    return new ApiClientError({
      status,
      code: KNOWN_CODES.has(code) ? (code as ApiErrorCode) : apiErrorCodeFromStatus(status),
      message,
      details,
      fromServer: true,
    });
  }
  return new ApiClientError({
    status,
    code: apiErrorCodeFromStatus(status),
    message: `Request failed with HTTP status ${String(status)}.`,
    fromServer: false,
  });
}
