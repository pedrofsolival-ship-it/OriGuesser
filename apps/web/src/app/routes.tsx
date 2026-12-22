import type { RouteObject } from 'react-router';
import { ChallengesPage } from '../features/challenges';
import { HomePage } from '../features/home';
import { AppLayout, type RouteHandle } from './app-layout';
import { NotFoundPage } from './not-found-page';

/** Tabela de rotas da aplicação. Cada funcionalidade acrescenta aqui as suas rotas. */
export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/desafios', element: <ChallengesPage /> },
      {
        path: '/desafios/:challengeId/jogar',
        handle: { immersive: true } satisfies RouteHandle,
        // À parte, porque inclui o motor do mapa, que é pesado.
        lazy: async () => ({ Component: (await import('../features/game')).GamePage }),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
