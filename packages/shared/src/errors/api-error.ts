import { z } from 'zod';

/**
 * Catálogo de códigos de erro da API.
 *
 * Os códigos são estáveis, em `snake_case`, e servem para a interface escolher
 * a mensagem traduzida (ver `errorI18nKey`). Acrescentar um código é uma
 * alteração compatível do contrato; mudar o nome ou remover um código não é
 * (ver ADR-0002).
 */
export const API_ERROR_CODES = [
  'validation_error',
  'unauthorized',
  'forbidden',
  'not_found',
  'conflict',
  'rate_limited',
  'payload_too_large',
  'unsupported_media_type',
  'internal_error',
  'service_unavailable',
] as const;

/** Esquema de um código de erro da API; aceita apenas os valores de {@link API_ERROR_CODES}. */
export const ApiErrorCodeSchema = z.enum(API_ERROR_CODES);

/** Código de erro da API, inferido de {@link ApiErrorCodeSchema}. */
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

/**
 * Estado HTTP associado a cada código de erro do catálogo.
 *
 * Serve de valor por omissão para o tratamento de erros da API; o código no
 * corpo da resposta continua a ser a informação de referência para o cliente.
 */
export const API_ERROR_HTTP_STATUS = {
  validation_error: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  payload_too_large: 413,
  unsupported_media_type: 415,
  internal_error: 500,
  service_unavailable: 503,
} as const satisfies Record<ApiErrorCode, number>;

/**
 * Esquema do corpo de todas as respostas de erro da API:
 * `{ error: { code, message, details? } }`.
 *
 * - `code`: código do catálogo {@link API_ERROR_CODES};
 * - `message`: descrição técnica em inglês, destinada a quem desenvolve e aos
 *   registos; a interface não a mostra diretamente (usa o código e o i18n);
 * - `details`: informação estruturada opcional (por exemplo, os problemas de
 *   validação); nunca contém *stack traces* nem dados pessoais.
 *
 * É deliberadamente tolerante (`z.object`, ignora campos desconhecidos): é um
 * esquema de resposta e um cliente com `shared` antigo tem de continuar a ler
 * erros de uma API mais nova (ver ADR-0002, regra de esquemas de resposta).
 */
export const ApiErrorBodySchema = z.object({
  error: z.object({
    code: ApiErrorCodeSchema,
    message: z.string().min(1),
    details: z.unknown().optional(),
  }),
});

/** Corpo de uma resposta de erro da API, inferido de {@link ApiErrorBodySchema}. */
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;

/**
 * Constrói o corpo de uma resposta de erro da API.
 *
 * Quando `details` é omitido ou `undefined`, a propriedade não é incluída no
 * resultado (coerente com `exactOptionalPropertyTypes`).
 *
 * @param code Código do catálogo.
 * @param message Descrição técnica em inglês, não vazia.
 * @param details Informação estruturada opcional.
 */
export function createApiError(
  code: ApiErrorCode,
  message: string,
  details?: unknown,
): ApiErrorBody {
  if (details === undefined) {
    return { error: { code, message } };
  }
  return { error: { code, message, details } };
}

/** Esquema de um problema de validação incluído em `details` de um `validation_error`. */
export const ValidationIssueSchema = z.strictObject({
  path: z.array(z.union([z.string(), z.number()])),
  code: z.string(),
  message: z.string(),
});

/** Problema de validação, inferido de {@link ValidationIssueSchema}. */
export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;

/** Esquema de `details` de um `validation_error`: `{ issues: ValidationIssue[] }`. */
export const ValidationErrorDetailsSchema = z.strictObject({
  issues: z.array(ValidationIssueSchema),
});

/** Conteúdo de `details` de um `validation_error`, inferido de {@link ValidationErrorDetailsSchema}. */
export type ValidationErrorDetails = z.infer<typeof ValidationErrorDetailsSchema>;

/**
 * Converte um erro de validação do zod no corpo de erro `validation_error`.
 *
 * Cada problema é reduzido a caminho, código e mensagem; chaves do tipo
 * `symbol` no caminho são convertidas em texto para o resultado ser JSON.
 *
 * @param zodError Erro devolvido por `safeParse` ou lançado por `parse`.
 * @param message Descrição técnica em inglês; por omissão, `"Invalid request."`.
 */
export function createValidationError(
  zodError: z.ZodError,
  message = 'Invalid request.',
): ApiErrorBody {
  const issues: ValidationIssue[] = zodError.issues.map((issue) => ({
    path: issue.path.map((segment) => (typeof segment === 'symbol' ? segment.toString() : segment)),
    code: issue.code,
    message: issue.message,
  }));
  const details: ValidationErrorDetails = { issues };
  return createApiError('validation_error', message, details);
}

/** Indica se um valor arbitrário (por exemplo, um corpo JSON recebido) é um {@link ApiErrorBody} válido. */
export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return ApiErrorBodySchema.safeParse(value).success;
}
