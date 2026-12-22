import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../lib/i18n';
import type { OrienteeringMapViewProps } from '../map';
import type { GameClient, RoundResult } from './game-client';
import { GamePage } from './game-page';

// O jsdom não tem WebGL: o mapa verdadeiro é verificado no navegador.
vi.mock('../map', () => ({
  OrienteeringMapView: ({ onGuess, onConfirm, target }: OrienteeringMapViewProps) => (
    <div>
      <button type="button" onClick={() => onGuess?.({ lat: 1, lng: 2 })}>
        mapa
      </button>
      <button type="button" onClick={onConfirm}>
        enter
      </button>
      {target !== undefined && <span>alvo visível</span>}
    </div>
  ),
}));

const point = { lat: 0, lng: 0 };

function fakeClient(distances: readonly number[]) {
  const client = {
    startGame: vi.fn<GameClient['startGame']>(() =>
      Promise.resolve({
        id: 'g',
        roundCount: distances.length,
        map: { url: 'map.png', corners: [point, point, point, point] },
      }),
    ),
    startRound: vi.fn<GameClient['startRound']>((_id, number) =>
      Promise.resolve({ number, photoUrl: `photo-${String(number)}.jpg` }),
    ),
    submitGuess: vi.fn<GameClient['submitGuess']>((_id, round, guess) =>
      Promise.resolve<RoundResult>({
        round,
        guess,
        target: point,
        distanceMeters: distances[round - 1] ?? 0,
        elapsedSeconds: 42,
        points: 1000 * round,
        maxPoints: 5000,
      }),
    ),
  };
  return client;
}

function renderGame(client: GameClient) {
  const router = createMemoryRouter(
    [{ path: '/desafios/:challengeId/jogar', element: <GamePage client={client} /> }],
    { initialEntries: ['/desafios/demo/jogar'] },
  );
  render(
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

const button = (name: string) => screen.getByRole('button', { name });

describe('<GamePage />', () => {
  it('plays a whole game, from the first guess to the summary and a new game', async () => {
    const client = fakeClient([38, 160]);
    renderGame(client);
    expect(await screen.findByRole('heading', { name: 'Ronda 1 de 2' })).toHaveFocus();
    expect(button('Confirmar palpite')).toBeDisabled();
    expect(screen.queryByText('alvo visível')).not.toBeInTheDocument();

    fireEvent.click(button('mapa'));
    fireEvent.click(button('Confirmar palpite'));
    expect(await screen.findByRole('status')).toHaveTextContent('Muito perto: 38 m.');
    expect(client.submitGuess).toHaveBeenCalledExactlyOnceWith('g', 1, { lat: 1, lng: 2 });
    expect(screen.getByText('alvo visível')).toBeInTheDocument();

    fireEvent.click(button('Ronda seguinte'));
    expect(await screen.findByRole('heading', { name: 'Ronda 2 de 2' })).toHaveFocus();
    expect(button('Confirmar palpite')).toBeDisabled();
    fireEvent.click(button('mapa'));
    fireEvent.click(button('enter'));
    expect(await screen.findByRole('status')).toHaveTextContent('Longe desta vez: 160 m.');

    fireEvent.click(button('Ver resumo'));
    expect(await screen.findByRole('heading', { name: 'Resumo final' })).toHaveFocus();
    expect(screen.getByText('3 000', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText('01:24')).toBeInTheDocument();
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows[2]).toHaveTextContent('2160 m2 00000:42');

    fireEvent.click(button('Jogar novamente'));
    expect(await screen.findByRole('heading', { name: 'Ronda 1 de 2' })).toBeInTheDocument();
  });

  it('sends a guess only once and keeps it after a failure', async () => {
    const client = fakeClient([10]);
    let fail: (reason: Error) => void = () => undefined;
    client.submitGuess.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          fail = reject;
        }),
    );
    renderGame(client);
    await screen.findByRole('heading', { name: 'Ronda 1 de 1' });
    fireEvent.click(button('enter'));
    expect(client.submitGuess).not.toHaveBeenCalled();

    fireEvent.click(button('mapa'));
    fireEvent.click(button('Confirmar palpite'));
    fireEvent.click(button('A enviar…'));
    expect(client.submitGuess).toHaveBeenCalledTimes(1);

    fail(new Error('offline'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível enviar o palpite.',
    );
    fireEvent.click(button('Confirmar palpite'));
    expect(await screen.findByRole('status')).toHaveTextContent('Muito perto: 10 m.');
  });

  it('offers to try again when the challenge does not load', async () => {
    const client = fakeClient([10]);
    client.startGame.mockRejectedValue(new Error('offline'));
    renderGame(client);
    await screen.findByRole('heading', { name: 'Não foi possível carregar o desafio.' });
    client.startGame.mockResolvedValue({
      id: 'g',
      roundCount: 1,
      map: { url: 'map.png', corners: [point, point, point, point] },
    });
    fireEvent.click(button('Tentar de novo'));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Ronda 1 de 1' })).toBeInTheDocument();
    });
  });
});
