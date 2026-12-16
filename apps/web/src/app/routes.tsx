import type { RouteObject } from 'react-router';
import { HomePage } from '../features/home';
import { NotFoundPage } from './not-found-page';

/** Tabela de rotas da aplicação. Cada funcionalidade acrescenta aqui as suas rotas. */
export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  { path: '*', element: <NotFoundPage /> },
];
