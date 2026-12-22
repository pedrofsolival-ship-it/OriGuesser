import { QueryClientProvider } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RouterProvider, createBrowserRouter, createMemoryRouter } from 'react-router';
import type { DataRouter } from 'react-router';
import { ApiClientProvider, createApiClient } from '../lib/api';
import type { ApiClient } from '../lib/api';
import { I18nProvider } from '../lib/i18n';
import { createQueryClient } from './query-client';
import { routes } from './routes';

/** A pré-visualização é servida numa moldura em que o endereço não pode mudar: a navegação fica em memória. */
const createRouter = () =>
  import.meta.env.VITE_PREVIEW === '1' ? createMemoryRouter(routes) : createBrowserRouter(routes);

export interface AppProps {
  /** Substituições para testes: cliente de consultas, cliente da API e router. */
  queryClient?: QueryClient;
  apiClient?: ApiClient;
  router?: DataRouter;
}

/** Componente raiz: fornecedores (i18n, cliente da API, TanStack Query) e router. */
export function App(props: AppProps) {
  const [queryClient] = useState(() => props.queryClient ?? createQueryClient());
  const [apiClient] = useState(
    () =>
      props.apiClient ?? createApiClient({ baseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api' }),
  );
  const [router] = useState(() => props.router ?? createRouter());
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
