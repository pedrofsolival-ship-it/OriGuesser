import {
  API_ERROR_CODES,
  API_ERROR_HTTP_STATUS,
  ApiErrorBodySchema,
  errorI18nKey,
} from '@origuesser/shared';
import type { ApiErrorCode, ErrorI18nKey } from '@origuesser/shared';

/** Error raised by the API client for every failed request, in the common error format. */
export class ApiClientError extends Error {
  /** HTTP status of the response, or `0` when no response was received. */
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: unknown;
  /** `true` when the body followed the common format; `false` when it was synthesised. */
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

  /** Translation key of the user-facing message for this error code. */
  get i18nKey(): ErrorI18nKey {
    return errorI18nKey(this.code);
  }
}

/** Type guard for {@link ApiClientError}. */
export function isApiClientError(value: unknown): value is ApiClientError {
  return value instanceof ApiClientError;
}

/** Inverse of `API_ERROR_HTTP_STATUS`: the error code that the catalogue assigns to a status. */
const CODE_BY_STATUS: ReadonlyMap<number, ApiErrorCode> = new Map(
  API_ERROR_CODES.map((code) => [API_ERROR_HTTP_STATUS[code], code]),
);

/** Error code for an HTTP status; `internal_error` when the catalogue has no entry for it. */
export function apiErrorCodeFromStatus(status: number): ApiErrorCode {
  return CODE_BY_STATUS.get(status) ?? 'internal_error';
}

/**
 * Builds an {@link ApiClientError} from a failed response body. A body in the common format is
 * used as is; any other body (Fastify default errors, proxies, HTML pages) is replaced by an
 * error synthesised from the HTTP status.
 */
export function apiErrorFromResponse(status: number, body: unknown): ApiClientError {
  const parsed = ApiErrorBodySchema.safeParse(body);
  if (parsed.success) {
    const { code, message, details } = parsed.data.error;
    return new ApiClientError({ status, code, message, details, fromServer: true });
  }
  return new ApiClientError({
    status,
    code: apiErrorCodeFromStatus(status),
    message: `Request failed with HTTP status ${String(status)}.`,
    fromServer: false,
  });
}
