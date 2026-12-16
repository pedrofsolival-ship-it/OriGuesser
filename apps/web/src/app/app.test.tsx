import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from './app';
import { routes } from './routes';

function renderAt(path: string) {
  render(<App router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

describe('<App />', () => {
  it('renders the empty home page with an accessible heading', () => {
    renderAt('/');
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'OriGuesser' })).toBeInTheDocument();
  });

  it('renders the not-found page, translated, for unknown routes', () => {
    renderAt('/does-not-exist');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Página não encontrada.' }),
    ).toBeInTheDocument();
  });
});
