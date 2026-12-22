import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '../lib/api';
import { App } from './app';
import { createDemoGameClient, type GameClient } from '../lib/game-client';
import { routes } from './routes';

function renderAt(path: string, overrides: Partial<GameClient> = {}) {
  const gameClient = { ...createDemoGameClient(), ...overrides };
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App router={router} gameClient={gameClient} />);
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
      '/desafios',
    );
    expect(document.title).toBe('OriGuesser');
  });

  it('moves the focus to the content when the page changes', async () => {
    renderAt('/');
    const [nav] = screen.getAllByRole('navigation', { name: 'Principal' });
    if (nav === undefined) throw new Error('Missing navigation.');
    fireEvent.click(within(nav).getByRole('link', { name: 'Desafios' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Desafios' })).toBeInTheDocument();
    // O foco e o título são dados logo depois de a página aparecer.
    await waitFor(() => {
      expect(screen.getByRole('main')).toHaveFocus();
      expect(document.title).toBe('Desafios · OriGuesser');
    });
  });

  it('renders the not-found page, translated, for unknown routes', () => {
    renderAt('/does-not-exist');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Página não encontrada.' }),
    ).toBeInTheDocument();
  });

  it('lists the challenges with a way to play each one', async () => {
    renderAt('/desafios');
    const link = await screen.findByRole('link', {
      name: 'Jogar Demonstração · Campus fictício',
    });
    expect(link).toHaveAttribute('href', '/desafios/demo/jogar');
    expect(link).toHaveTextContent('5 rondas');
  });

  it('says when there are no challenges', async () => {
    renderAt('/desafios', { listChallenges: () => Promise.resolve([]) });
    expect(await screen.findByText('Ainda não há desafios para jogar.')).toBeInTheDocument();
  });

  it('offers to try again when the challenges do not load', async () => {
    const listChallenges = vi.fn<GameClient['listChallenges']>().mockRejectedValue(
      new ApiClientError({
        status: 400,
        code: 'validation_error',
        message: 'x',
        fromServer: true,
      }),
    );
    renderAt('/desafios', { listChallenges });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os desafios.',
    );
    listChallenges.mockResolvedValue([]);
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Ainda não há desafios para jogar.')).toBeInTheDocument();
  });
});
