import type { z } from 'zod';
import { ApiClientError, apiErrorFromResponse } from './api-error';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions<TSchema extends z.ZodType> {
  method?: HttpMethod;
  /** Path under the API base URL, starting with `/`. */
  path: string;
  /** Schema of the successful response body (from `@origuesser/shared`). Never `strictObject`. */
  schema: TSchema;
  /** JSON request body. Validate it with the contract schema before calling. */
  body?: unknown;
  query?: Readonly<Record<string, string | number | boolean | undefined>>;
  signal?: AbortSignal;
}

export interface ApiClientOptions {
  /** Base URL of the API without trailing slash, for example `/api`. */
  baseUrl: string;
  /** `fetch` implementation; defaults to the global one. Injected in tests. */
  fetch?: typeof fetch;
}

export interface ApiClient {
  request<TSchema extends z.ZodType>(
    options: ApiRequestOptions<TSchema>,
  ): Promise<z.output<TSchema>>;
  get<TSchema extends z.ZodType>(
    path: string,
    schema: TSchema,
    options?: Pick<ApiRequestOptions<TSchema>, 'query' | 'signal'>,
  ): Promise<z.output<TSchema>>;
  post<TSchema extends z.ZodType>(
    path: string,
    schema: TSchema,
    body?: unknown,
    options?: Pick<ApiRequestOptions<TSchema>, 'signal'>,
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

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === '') return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Creates a typed HTTP client for the API. Every failure (error response, network failure,
 * invalid success body) is raised as an {@link ApiClientError} in the common error format.
 */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function request<TSchema extends z.ZodType>(
    req: ApiRequestOptions<TSchema>,
  ): Promise<z.output<TSchema>> {
    const doFetch = options.fetch ?? fetch;
    const headers: Record<string, string> = { Accept: 'application/json' };
    const init: RequestInit = { method: req.method ?? 'GET', headers, credentials: 'include' };
    if (req.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(req.body);
    }
    if (req.signal) init.signal = req.signal;

    let response: Response;
    try {
      response = await doFetch(buildUrl(baseUrl, req.path, req.query), init);
    } catch (cause) {
      if (req.signal?.aborted) throw cause;
      throw new ApiClientError({
        status: 0,
        code: 'internal_error',
        message: 'Network error: no response from the API.',
        fromServer: false,
        cause,
      });
    }

    const payload = await readJson(response);
    if (!response.ok) throw apiErrorFromResponse(response.status, payload);

    const parsed = req.schema.safeParse(payload);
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
    get: (path, schema, opts) => request({ method: 'GET', path, schema, ...opts }),
    post: (path, schema, body, opts) => request({ method: 'POST', path, schema, body, ...opts }),
  };
}
