import type { RouteObject } from 'react-router';
import { HomePage } from '../features/home';
import { NotFoundPage } from './NotFoundPage';

/** Route table of the application. Features add their routes here. */
export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  { path: '*', element: <NotFoundPage /> },
];
