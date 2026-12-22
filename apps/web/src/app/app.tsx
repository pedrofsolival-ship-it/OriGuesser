import { QueryClientProvider } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RouterProvider, createBrowserRouter, createMemoryRouter } from 'react-router';
import type { DataRouter } from 'react-router';
import { ApiClientProvider, createApiClient } from '../lib/api';
import type { ApiClient } from '../lib/api';
import { createApiGameClient, createDemoGameClient, GameClientProvider } from '../lib/game-client';
import type { GameClient } from '../lib/game-client';
import { I18nProvider } from '../lib/i18n';
import { createQueryClient } from './query-client';
import { routes } from './routes';

/**
 * A pré-visualização é estática e servida numa moldura em que o endereço não pode mudar: joga-se sem servidor e a
 * navegação fica em memória. Na versão normal, o código da demonstração não entra no pacote.
 */
const isPreview = import.meta.env.VITE_PREVIEW === '1';
const createRouter = () => (isPreview ? createMemoryRouter(routes) : createBrowserRouter(routes));
const createGameClient = (api: ApiClient) =>
  isPreview ? createDemoGameClient() : createApiGameClient(api);

export interface AppProps {
  /** Substituições para testes: cliente de consultas, cliente da API, operações de jogo e router. */
  queryClient?: QueryClient;
  apiClient?: ApiClient;
  gameClient?: GameClient;
  router?: DataRouter;
}

/** Componente raiz: fornecedores (i18n, cliente da API, TanStack Query) e router. */
export function App(props: AppProps) {
  const [queryClient] = useState(() => props.queryClient ?? createQueryClient());
  const [apiClient] = useState(
    () =>
      props.apiClient ?? createApiClient({ baseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api' }),
  );
  const [gameClient] = useState(() => props.gameClient ?? createGameClient(apiClient));
  const [router] = useState(() => props.router ?? createRouter());
  return (
    <I18nProvider>
      <ApiClientProvider client={apiClient}>
        <QueryClientProvider client={queryClient}>
          <GameClientProvider client={gameClient}>
            <RouterProvider router={router} />
          </GameClientProvider>
        </QueryClientProvider>
      </ApiClientProvider>
    </I18nProvider>
  );
}
