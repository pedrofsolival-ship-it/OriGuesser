import { QueryClientProvider } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RouterProvider, createBrowserRouter } from 'react-router';
import type { DataRouter } from 'react-router';
import { ApiClientProvider, createApiClient } from '../lib/api';
import type { ApiClient } from '../lib/api';
import { I18nProvider } from '../lib/i18n';
import { createQueryClient } from './query-client';
import { routes } from './routes';

export interface AppProps {
  /** Overrides for tests: query client, API client and router. */
  queryClient?: QueryClient;
  apiClient?: ApiClient;
  router?: DataRouter;
}

/** Root component: providers (i18n, API client, TanStack Query) and the router. */
export function App(props: AppProps) {
  const [queryClient] = useState(() => props.queryClient ?? createQueryClient());
  const [apiClient] = useState(
    () =>
      props.apiClient ?? createApiClient({ baseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api' }),
  );
  const [router] = useState(() => props.router ?? createBrowserRouter(routes));
  return (
    <I18nProvider>
      <ApiClientProvider client={apiClient}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </ApiClientProvider>
    </I18nProvider>
  );
}
