import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from './app';
import { routes } from './routes';

function renderAt(path: string) {
  render(<App router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

describe('<App />', () => {
  it('renders the home page with a way to start a game', () => {
    renderAt('/');
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Onde foi tirada esta fotografia?' }),
    ).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Jogar' })).toHaveAttribute(
      'href',
      '/desafios/demo/jogar',
    );
    expect(document.title).toBe('OriGuesser');
  });

  it('moves the focus to the content when the page changes', async () => {
    renderAt('/');
    const [nav] = screen.getAllByRole('navigation', { name: 'Principal' });
    if (nav === undefined) throw new Error('Missing navigation.');
    fireEvent.click(within(nav).getByRole('link', { name: 'Desafios' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Desafios' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
    expect(document.title).toBe('Desafios · OriGuesser');
  });

  it('renders the not-found page, translated, for unknown routes', () => {
    renderAt('/does-not-exist');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Página não encontrada.' }),
    ).toBeInTheDocument();
  });
});
