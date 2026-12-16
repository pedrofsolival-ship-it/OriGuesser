import { describe, expect, expectTypeOf, it } from 'vitest';
import { z } from 'zod';
import {
  API_ERROR_CODES,
  API_ERROR_HTTP_STATUS,
  ApiErrorBodySchema,
  ApiErrorCodeSchema,
  createApiError,
  createValidationError,
  isApiErrorBody,
  ValidationErrorDetailsSchema,
} from './api-error';
import type { ApiErrorBody, ApiErrorCode } from './api-error';

describe('API error catalogue', () => {
  it('contains the initial error codes', () => {
    expect(API_ERROR_CODES).toEqual([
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
    ]);
  });

  it('maps every code to its HTTP status', () => {
    expect(Object.keys(API_ERROR_HTTP_STATUS).sort()).toEqual([...API_ERROR_CODES].sort());
    expect(API_ERROR_HTTP_STATUS).toEqual({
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
    });
  });

  it('rejects codes outside the catalogue', () => {
    expect(ApiErrorCodeSchema.safeParse('teapot').success).toBe(false);
    expect(ApiErrorCodeSchema.safeParse('NOT_FOUND').success).toBe(false);
  });
});

describe('ApiErrorBodySchema', () => {
  it('accepts a body without details', () => {
    const body = { error: { code: 'not_found', message: 'Map not found.' } };
    expect(ApiErrorBodySchema.parse(body)).toEqual(body);
  });

  it('accepts a body with arbitrary JSON details', () => {
    const body = {
      error: { code: 'conflict', message: 'Already exists.', details: { field: 'email' } },
    };
    expect(ApiErrorBodySchema.parse(body)).toEqual(body);
  });

  it.each([
    ['missing error wrapper', { code: 'not_found', message: 'x' }],
    ['unknown code', { error: { code: 'teapot', message: 'x' } }],
    ['empty message', { error: { code: 'not_found', message: '' } }],
    ['missing message', { error: { code: 'not_found' } }],
    ['string body', 'not_found'],
  ])('rejects %s', (_label, value) => {
    expect(ApiErrorBodySchema.safeParse(value).success).toBe(false);
    expect(isApiErrorBody(value)).toBe(false);
  });

  it('tolerates unknown properties, so older clients can read newer API errors', () => {
    const body = { error: { code: 'not_found', message: 'x', requestId: 'r1' }, extra: true };
    expect(isApiErrorBody(body)).toBe(true);
  });

  it('infers the documented shape without any', () => {
    expectTypeOf<ApiErrorBody>().not.toBeAny();
    expectTypeOf<ApiErrorBody['error']['code']>().toEqualTypeOf<ApiErrorCode>();
    expectTypeOf<ApiErrorBody['error']['message']>().toEqualTypeOf<string>();
    expectTypeOf<ApiErrorBody['error']['details']>().toEqualTypeOf<unknown>();
  });
});

describe('createApiError', () => {
  it('omits the details key when no details are given', () => {
    const body = createApiError('forbidden', 'Not allowed.');
    expect(body).toEqual({ error: { code: 'forbidden', message: 'Not allowed.' } });
    expect('details' in body.error).toBe(false);
    expect(ApiErrorBodySchema.parse(body)).toEqual(body);
  });

  it('omits the details key when details are undefined', () => {
    const body = createApiError('internal_error', 'Unexpected error.', undefined);
    expect('details' in body.error).toBe(false);
  });

  it('keeps details when given, and round-trips through JSON and the schema', () => {
    const body = createApiError('rate_limited', 'Too many requests.', { retryAfterSeconds: 30 });
    expect(body.error.details).toEqual({ retryAfterSeconds: 30 });
    expect(isApiErrorBody(body)).toBe(true);
    expect(ApiErrorBodySchema.parse(JSON.parse(JSON.stringify(body)))).toEqual(body);
  });

  it.each(API_ERROR_CODES)('builds a valid body for %s', (code) => {
    expect(isApiErrorBody(createApiError(code, 'Message.'))).toBe(true);
  });
});

describe('createValidationError', () => {
  const RequestSchema = z.strictObject({
    name: z.string().min(1),
    tags: z.array(z.string()),
  });

  it('converts zod issues into a validation_error body', () => {
    const result = RequestSchema.safeParse({ name: '', tags: ['ok', 3] });
    expect(result.success).toBe(false);
    if (result.success) return;

    const body = createValidationError(result.error);
    expect(body.error.code).toBe('validation_error');
    expect(body.error.message).toBe('Invalid request.');
    expect(isApiErrorBody(body)).toBe(true);

    const details = ValidationErrorDetailsSchema.parse(body.error.details);
    expect(details.issues.map((issue) => issue.path)).toEqual([['name'], ['tags', 1]]);
    for (const issue of details.issues) {
      expect(issue.code.length).toBeGreaterThan(0);
      expect(issue.message.length).toBeGreaterThan(0);
    }
  });

  it('accepts a custom message and serialises symbol path segments as text', () => {
    const key = Symbol('secret');
    const error = new z.ZodError([
      { code: 'custom', path: [key, 'field'], message: 'Bad value.', input: 1 },
    ]);
    const body = createValidationError(error, 'Invalid query string.');
    expect(body.error.message).toBe('Invalid query string.');
    const details = ValidationErrorDetailsSchema.parse(body.error.details);
    expect(details.issues[0]?.path).toEqual(['Symbol(secret)', 'field']);
    expect(ApiErrorBodySchema.parse(JSON.parse(JSON.stringify(body)))).toEqual(body);
  });
});
