import type { RoundResult } from '@origuesser/shared';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameClientProvider, type GameClient } from '../../lib/game-client';
import { I18nProvider } from '../../lib/i18n';
import type { OrienteeringMapViewProps } from '../map';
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

function fakeClient(distances: readonly number[], timeLimitSeconds: number | null = null) {
  const client = {
    listChallenges: vi.fn<GameClient['listChallenges']>(() => Promise.resolve([])),
    startGame: vi.fn<GameClient['startGame']>(() =>
      Promise.resolve({
        id: 'g',
        title: 'Centro histórico',
        timeLimitSeconds,
        roundCount: distances.length,
        map: { url: 'map.png', corners: [point, point, point, point], attribution: 'Clube X' },
      }),
    ),
    startRound: vi.fn<GameClient['startRound']>((_id, number) =>
      Promise.resolve({ number, photoUrl: `photo-${String(number)}.jpg`, elapsedSeconds: 0 }),
    ),
    submitGuess: vi.fn<GameClient['submitGuess']>((_id, round, guess) =>
      Promise.resolve<RoundResult>({
        round,
        guess,
        target: point,
        distanceMeters: guess === null ? null : (distances[round - 1] ?? 0),
        elapsedSeconds: 42,
        points: guess === null ? 0 : 1000 * round,
        maxPoints: 5000,
      }),
    ),
  };
  return client;
}

function renderGame(client: GameClient) {
  const router = createMemoryRouter(
    [{ path: '/desafios/:challengeId/jogar', element: <GamePage /> }],
    { initialEntries: ['/desafios/demo/jogar'] },
  );
  render(
    <I18nProvider>
      <GameClientProvider client={client}>
        <RouterProvider router={router} />
      </GameClientProvider>
    </I18nProvider>,
  );
}

/** O foco é dado logo depois de o ecrã novo aparecer, e não no mesmo instante. */
const expectFocusedHeading = (name: string) =>
  waitFor(() => {
    expect(screen.getByRole('heading', { name })).toHaveFocus();
  });

const button = (name: string) => screen.getByRole('button', { name });

describe('<GamePage />', () => {
  it('plays a whole game, from the first guess to the summary and a new game', async () => {
    const client = fakeClient([38, 160]);
    renderGame(client);
    await expectFocusedHeading('Ronda 1 de 2');
    expect(button('Confirmar palpite')).toBeDisabled();
    expect(screen.queryByText('alvo visível')).not.toBeInTheDocument();

    fireEvent.click(button('mapa'));
    fireEvent.click(button('Confirmar palpite'));
    expect(await screen.findByRole('status')).toHaveTextContent('Muito perto: 38 m.');
    expect(client.submitGuess).toHaveBeenCalledExactlyOnceWith('g', 1, { lat: 1, lng: 2 });
    expect(screen.getByText('alvo visível')).toBeInTheDocument();

    fireEvent.click(button('Ronda seguinte'));
    await expectFocusedHeading('Ronda 2 de 2');
    expect(button('Confirmar palpite')).toBeDisabled();
    fireEvent.click(button('mapa'));
    fireEvent.click(button('enter'));
    expect(await screen.findByRole('status')).toHaveTextContent('Longe desta vez: 160 m.');

    fireEvent.click(button('Ver resumo'));
    await expectFocusedHeading('Resumo final');
    expect(screen.getByText('3 000', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText('Clube X')).toBeInTheDocument();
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
      title: 'Centro histórico',
      roundCount: 1,
      timeLimitSeconds: null,
      map: { url: 'map.png', corners: [point, point, point, point], attribution: null },
    });
    fireEvent.click(button('Tentar de novo'));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Ronda 1 de 1' })).toBeInTheDocument();
    });
  });

  it('keeps the results when the next round does not load', async () => {
    const client = fakeClient([10, 20]);
    renderGame(client);
    await screen.findByRole('heading', { name: 'Ronda 1 de 2' });
    // Tal como o foco, o título é dado logo depois de o ecrã aparecer.
    await waitFor(() => {
      expect(document.title).toBe('Centro histórico · OriGuesser');
    });
    fireEvent.click(button('mapa'));
    fireEvent.click(button('Confirmar palpite'));
    await screen.findByRole('status');

    client.startRound.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(button('Ronda seguinte'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar a ronda.',
    );
    fireEvent.click(button('Ronda seguinte'));
    expect(await screen.findByRole('heading', { name: 'Ronda 2 de 2' })).toBeInTheDocument();
    expect(client.startGame).toHaveBeenCalledTimes(1);
  });

  describe('with a time limit', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });
    const wait = (seconds: number) =>
      act(async () => {
        await vi.advanceTimersByTimeAsync(seconds * 1000);
      });

    it('counts down from the time already used and ends the round without a guess', async () => {
      const client = fakeClient([10], 60);
      client.startRound.mockResolvedValue({ number: 1, photoUrl: 'p.jpg', elapsedSeconds: 20 });
      renderGame(client);
      await screen.findByRole('heading', { name: 'Ronda 1 de 1' });
      await wait(10);
      expect(screen.getByText('00:30')).toBeInTheDocument();
      expect(client.submitGuess).not.toHaveBeenCalled();

      client.submitGuess.mockRejectedValueOnce(new Error('offline'));
      await wait(31);
      expect(client.submitGuess).toHaveBeenCalledExactlyOnceWith('g', 1, null);
      await screen.findByRole('alert');
      button('Confirmar palpite').focus();
      fireEvent.click(button('Confirmar palpite'));
      expect(button('A enviar…')).toBeEnabled();
      expect(await screen.findByRole('status')).toHaveTextContent('O tempo acabou sem palpite.');
      expect(screen.getByText('Sem palpite')).toBeInTheDocument();

      fireEvent.click(button('Ver resumo'));
      await screen.findByRole('heading', { name: 'Resumo final' });
      expect(screen.getAllByText('Sem palpite')).toHaveLength(2);
    });

    it('sends the chosen place when the time ends', async () => {
      const client = fakeClient([10], 60);
      renderGame(client);
      await screen.findByRole('heading', { name: 'Ronda 1 de 1' });
      fireEvent.click(button('mapa'));
      await wait(61);
      expect(client.submitGuess).toHaveBeenCalledExactlyOnceWith('g', 1, { lat: 1, lng: 2 });
    });
  });
});
