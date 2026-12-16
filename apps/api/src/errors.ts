import { API_ERROR_HTTP_STATUS, type ApiErrorCode } from '@origuesser/shared';

/**
 * Erro de domínio que os módulos lançam para devolver uma resposta de erro controlada.
 *
 * O `message` e os `details` são enviados ao cliente tal como estão (formato
 * `{ error: { code, message, details? } }`): escrevê-los em inglês, sem dados pessoais,
 * sem segredos e sem informação interna (SQL, caminhos, *stack traces*). Qualquer outro
 * erro (desconhecido) é convertido em `internal_error` com uma mensagem genérica.
 */
export class ApiHttpError extends Error {
  readonly code: ApiErrorCode;
  readonly details: unknown;
  /**
   * Cabeçalhos HTTP a enviar com o erro. Só se aplicam `Allow`, `Retry-After` e
   * `WWW-Authenticate`; os restantes são ignorados.
   */
  readonly headers: Readonly<Record<string, string>> | undefined;

  constructor(
    code: ApiErrorCode,
    message: string,
    details?: unknown,
    headers?: Readonly<Record<string, string>>,
  ) {
    super(message);
    this.name = 'ApiHttpError';
    this.code = code;
    this.details = details;
    this.headers = headers;
  }

  /** Estado HTTP do catálogo (`API_ERROR_HTTP_STATUS`) para o código do erro. */
  get statusCode(): number {
    return API_ERROR_HTTP_STATUS[this.code];
  }
}
