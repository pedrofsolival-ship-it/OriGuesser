import { createApiError } from '@origuesser/shared';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiClientError, apiErrorCodeFromStatus } from './api-error';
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
    expect(init.credentials).toBe('include');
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

  it('uses internal_error as the last resort for unmapped statuses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 502 }));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({ status: 502, code: 'internal_error' });
  });

  it('turns a network failure into an internal_error with status 0', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const error = await catchError(clientWith(fetchMock).get('/x', ItemSchema));
    expect(error).toMatchObject({ status: 0, code: 'internal_error', fromServer: false });
    expect(error.cause).toBeInstanceOf(TypeError);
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
    [418, 'internal_error'],
  ])('maps %i to %s', (status, code) => {
    expect(apiErrorCodeFromStatus(status)).toBe(code);
  });
});
