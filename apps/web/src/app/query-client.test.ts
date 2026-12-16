import { createApiError } from '@origuesser/shared';
import { describe, expect, it } from 'vitest';
import { ApiClientError, apiErrorFromResponse } from '../lib/api';
import { createQueryClient } from './query-client';

type RetryFn = (failureCount: number, error: Error) => boolean;

function retryPolicy(): RetryFn {
  const retry = createQueryClient().getDefaultOptions().queries?.retry;
  if (typeof retry !== 'function') throw new Error('Expected a retry function.');
  return retry;
}

describe('createQueryClient retry policy', () => {
  it.each([400, 401, 404, 429])('does not retry a %i error', (status) => {
    const error = apiErrorFromResponse(status, createApiError('not_found', 'x'));
    expect(retryPolicy()(0, error)).toBe(false);
  });

  it('retries other failures once', () => {
    const server = apiErrorFromResponse(500, undefined);
    const network = new ApiClientError({
      status: 0,
      code: 'service_unavailable',
      message: 'x',
      fromServer: false,
    });
    for (const error of [server, network, new Error('boom')]) {
      expect(retryPolicy()(0, error)).toBe(true);
      expect(retryPolicy()(1, error)).toBe(false);
    }
  });
});
