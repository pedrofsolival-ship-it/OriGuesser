import type { z } from 'zod';
import { ApiClientError, apiErrorFromResponse } from './api-error';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Cabeçalhos adicionais de um pedido. */
export type RequestHeaders = Readonly<Record<string, string>>;

export interface ApiRequestOptions<TSchema extends z.ZodType> {
  method?: HttpMethod;
  /** Caminho sob o URL base da API, começado por `/`. */
  path: string;
  /**
   * Esquema do corpo da resposta de sucesso (de `@origuesser/shared`, nunca `strictObject`).
   * Respostas sem corpo (204) exigem `z.undefined()`.
   */
  schema: TSchema;
  /** Corpo JSON do pedido. Deve ser validado com o esquema do contrato antes da chamada. */
  body?: unknown;
  query?: Readonly<Record<string, string | number | boolean | undefined>>;
  /** Cabeçalhos deste pedido; prevalecem sobre os de `getHeaders`. */
  headers?: RequestHeaders;
  signal?: AbortSignal;
}

export interface ApiClientOptions {
  /** URL base da API sem barra final, por exemplo `/api`. */
  baseUrl: string;
  /** Implementação de `fetch`; por omissão a global. Substituída nos testes. */
  fetch?: typeof fetch;
  /** Política de credenciais; por omissão `same-origin` (a API é servida na mesma origem). */
  credentials?: RequestCredentials;
  /**
   * Ponto de extensão para cabeçalhos globais calculados a cada pedido (por exemplo, o
   * token CSRF da tarefa de autenticação).
   */
  getHeaders?: (request: { method: HttpMethod; path: string }) => RequestHeaders | undefined;
}

export interface ApiClient {
  /** Endereço de um recurso da API que o navegador pede diretamente (por exemplo, uma imagem). */
  url(path: string): string;
  request<TSchema extends z.ZodType>(
    options: ApiRequestOptions<TSchema>,
  ): Promise<z.output<TSchema>>;
  get<TSchema extends z.ZodType>(
    path: string,
    schema: TSchema,
    options?: Pick<ApiRequestOptions<TSchema>, 'query' | 'signal' | 'headers'>,
  ): Promise<z.output<TSchema>>;
  post<TSchema extends z.ZodType>(
    path: string,
    schema: TSchema,
    body?: unknown,
    options?: Pick<ApiRequestOptions<TSchema>, 'signal' | 'headers'>,
  ): Promise<z.output<TSchema>>;
}

function buildUrl(baseUrl: string, path: string, query: ApiRequestOptions<z.ZodType>['query']) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) search.append(key, String(value));
  }
  const qs = search.toString();
  return `${baseUrl}${path}${qs === '' ? '' : `?${qs}`}`;
}

type JsonRead = { readonly valid: true; readonly value: unknown } | { readonly valid: false };

/** Lê o corpo como JSON; corpo vazio dá `undefined` e texto inválido dá `valid: false`. */
async function readJson(response: Response): Promise<JsonRead> {
  const text = await response.text();
  if (text === '') return { valid: true, value: undefined };
  try {
    return { valid: true, value: JSON.parse(text) as unknown };
  } catch {
    return { valid: false };
  }
}

/**
 * Cria o cliente HTTP tipado da API. Qualquer falha (resposta de erro, falha de rede, falha na
 * leitura do corpo, corpo de sucesso inválido) é lançada como {@link ApiClientError} no formato
 * comum de erro.
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function request<TSchema extends z.ZodType>(
    req: ApiRequestOptions<TSchema>,
  ): Promise<z.output<TSchema>> {
    const doFetch = options.fetch ?? fetch;
    const method = req.method ?? 'GET';
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options.getHeaders?.({ method, path: req.path }),
      ...req.headers,
    };
    const init: RequestInit = {
      method,
      headers,
      credentials: options.credentials ?? 'same-origin',
    };
    if (req.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(req.body);
    }
    if (req.signal) init.signal = req.signal;

    let response: Response;
    let payload: JsonRead;
    try {
      response = await doFetch(buildUrl(baseUrl, req.path, req.query), init);
      payload = await readJson(response);
    } catch (cause) {
      if (req.signal?.aborted) throw cause;
      throw new ApiClientError({
        status: 0,
        code: 'service_unavailable',
        message: 'Network error: no complete response from the API.',
        fromServer: false,
        cause,
      });
    }

    if (!response.ok) {
      throw apiErrorFromResponse(response.status, payload.valid ? payload.value : undefined);
    }
    if (!payload.valid) {
      throw new ApiClientError({
        status: response.status,
        code: 'internal_error',
        message: 'The API response is not valid JSON.',
        fromServer: false,
      });
    }

    const parsed = req.schema.safeParse(payload.value);
    if (!parsed.success) {
      throw new ApiClientError({
        status: response.status,
        code: 'internal_error',
        message: 'The API response does not match the expected contract.',
        details: parsed.error.issues,
        fromServer: false,
        cause: parsed.error,
      });
    }
    return parsed.data;
  }

  return {
    request,
    url: (path) => buildUrl(baseUrl, path, undefined),
    get: (path, schema, opts) => request({ method: 'GET', path, schema, ...opts }),
    post: (path, schema, body, opts) => request({ method: 'POST', path, schema, body, ...opts }),
  };
}
