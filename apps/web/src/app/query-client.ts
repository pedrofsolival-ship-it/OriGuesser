import { QueryClient } from '@tanstack/react-query';
import { isApiClientError } from '../lib/api';

/** Cliente de consultas: erros 4xx não são repetidos; as restantes falhas são repetidas uma vez. */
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
