import { createApiError } from '@origuesser/shared';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiClientError, apiErrorCodeFromStatus, isNetworkError } from './api-error';
import { createApiClient } from './client';

const ItemSchema = z.object({ id: z.string(), name: z.string() });

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function clientWith(fetchMock: ReturnType<typeof vi.fn>) {
  return createApiClient({ baseUrl: '/api/', fetch: fetchMock as unknown as typeof fetch });
}

async function catchError(promise: Promise<unknown>): Promise<ApiClientError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ApiClientError);
    return error as ApiClientError;
  }
  throw new Error('Expected the request to fail.');
}

describe('createApiClient success responses', () => {
  it('returns the body validated by the schema and tolerates unknown properties', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'a', name: 'b', extra: 1 }));
    const item = await clientWith(fetchMock).get('/items/a', ItemSchema);
    expect(item).toEqual({ id: 'a', name: 'b' });
  });

  it('builds the URL from base, path and query, and sends cookies', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'a', name: 'b' }));
    await clientWith(fetchMock).get('/items', ItemSchema, {
      query: { page: 2, q: 'x y', skip: undefined },
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/items?page=2&q=x+y');
    expect(init.method).toBe('GET');
    expect(init.credentials).toBe('same-origin');
  });

  it('lets the credentials policy be changed', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'a', name: 'b' }));
    const client = createApiClient({
      baseUrl: '/api',
      credentials: 'include',
      fetch: fetchMock,
    });
    await client.get('/items', ItemSchema);
    expect((fetchMock.mock.calls[0] as [string, RequestInit])[1].credentials).toBe('include');
  });

  it('merges global and per-request headers, the latter winning', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'a', name: 'b' }));
    const getHeaders = vi.fn().mockReturnValue({ 'X-Csrf': 'global', 'X-A': '1' });
    const client = createApiClient({
      baseUrl: '/api',
      getHeaders,
      fetch: fetchMock,
    });
    await client.post('/items', ItemSchema, { n: 1 }, { headers: { 'X-Csrf': 'request' } });
    const headers = (fetchMock.mock.calls[0] as [string, RequestInit])[1].headers as Record<
      string,
      string
    >;
    expect(headers).toMatchObject({ 'X-Csrf': 'request', 'X-A': '1', Accept: 'application/json' });
    expect(getHeaders).toHaveBeenCalledWith({ method: 'POST', path: '/items' });
  });

  it('sends a JSON body with POST', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 'a', name: 'b' }, 201));
    await clientWith(fetchMock).post('/items', ItemSchema, { name: 'b' });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"name":"b"}');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('rejects a success body that does not match the contract as internal_error', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 1 }));
    const error = await catchError(clientWith(fetchMock).get('/items/a', ItemSchema));
    expect(error.code).toBe('internal_error');
    expect(error.status).toBe(200);
    expect(error.fromServer).toBe(false);
  });
});

describe('createApiClient error responses', () => {
  it('reads an error in the common format, keeping code, message and details', async () => {
    const body = createApiError('conflict', 'Email already used.', { field: 'email' });
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(body, 409));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({
      status: 409,
      code: 'conflict',
      message: 'Email already used.',
      details: { field: 'email' },
      fromServer: true,
    });
    expect(error.i18nKey).toBe('errors.conflict');
  });

  it('tolerates unknown properties in the error body', async () => {
    const body = { error: { code: 'not_found', message: 'Gone.', requestId: 'r1' }, extra: true };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(body, 404));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({ code: 'not_found', message: 'Gone.', fromServer: true });
  });

  it('synthesises the error from the HTTP status when the body is not in the common format', async () => {
    const fastifyError = { statusCode: 404, error: 'Not Found', message: 'Route not found' };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(fastifyError, 404));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({ status: 404, code: 'not_found', fromServer: false });
  });

  it('synthesises the error when the body is not JSON', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 503 }));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({ status: 503, code: 'service_unavailable', fromServer: false });
  });

  it.each([502, 504])('maps the proxy status %i to service_unavailable', async (status) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status }));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({ status, code: 'service_unavailable', fromServer: false });
  });

  it('uses internal_error as the last resort for unmapped statuses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 507 }));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({ status: 507, code: 'internal_error' });
  });

  it('keeps the server message and details for an unknown error code', async () => {
    const body = { error: { code: 'new_code', message: 'Newer API.', details: { a: 1 } } };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(body, 409));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({
      status: 409,
      code: 'conflict',
      message: 'Newer API.',
      details: { a: 1 },
    });
  });

  it('turns a network failure into service_unavailable with status 0', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({ status: 0, code: 'service_unavailable', fromServer: false });
    expect(error.cause).toBeInstanceOf(TypeError);
    expect(isNetworkError(error)).toBe(true);
  });

  it('turns a failure while reading the body into an ApiClientError', async () => {
    const broken = {
      ok: true,
      status: 200,
      text: () => Promise.reject(new TypeError('terminated')),
    } as unknown as Response;
    const error = await catchError(
      clientWith(vi.fn().mockResolvedValue(broken)).get('/x', ItemSchema),
    );
    expect(error).toMatchObject({ status: 0, code: 'service_unavailable' });
  });

  it('distinguishes invalid JSON from a contract mismatch', async () => {
    const invalid = vi.fn().mockResolvedValue(new Response('{oops', { status: 200 }));
    const e1 = await catchError(clientWith(invalid).get('/x', ItemSchema));
    expect(e1).toMatchObject({
      code: 'internal_error',
      message: 'The API response is not valid JSON.',
    });
    const mismatch = vi.fn().mockResolvedValue(jsonResponse({ id: 1 }));
    const e2 = await catchError(clientWith(mismatch).get('/x', ItemSchema));
    expect(e2.message).toContain('expected contract');
  });

  it('accepts an empty 204 response with z.undefined()', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    await expect(
      clientWith(fetchMock).request({ method: 'DELETE', path: '/x', schema: z.undefined() }),
    ).resolves.toBeUndefined();
  });

  it('does not wrap an aborted request', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchMock = vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError'));
    await expect(
      clientWith(fetchMock).get('/x', ItemSchema, { signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('apiErrorCodeFromStatus', () => {
  it.each([
    [400, 'validation_error'],
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'not_found'],
    [409, 'conflict'],
    [413, 'payload_too_large'],
    [415, 'unsupported_media_type'],
    [429, 'rate_limited'],
    [500, 'internal_error'],
    [503, 'service_unavailable'],
    [502, 'service_unavailable'],
    [504, 'service_unavailable'],
    [418, 'internal_error'],
  ])('maps %i to %s', (status, code) => {
    expect(apiErrorCodeFromStatus(status)).toBe(code);
  });
});
