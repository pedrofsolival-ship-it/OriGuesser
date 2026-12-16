import { QueryClient } from '@tanstack/react-query';
import { isApiClientError } from '../lib/api';

/** Query client: client errors (4xx) are not retried; other failures are retried once. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) =>
          failureCount < 1 &&
          !(isApiClientError(error) && error.status >= 400 && error.status < 500),
      },
    },
  });
}
