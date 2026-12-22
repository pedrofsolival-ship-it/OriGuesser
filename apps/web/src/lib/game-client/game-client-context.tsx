import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { GameClient } from './game-client';

const GameClientContext = createContext<GameClient | null>(null);

/** Disponibiliza as operações de jogo aos componentes descendentes. */
export function GameClientProvider(props: { client: GameClient; children: ReactNode }) {
  return <GameClientContext value={props.client}>{props.children}</GameClientContext>;
}

/** Devolve as operações de jogo do fornecedor mais próximo; falha fora de um {@link GameClientProvider}. */
export function useGameClient(): GameClient {
  const client = useContext(GameClientContext);
  if (!client) throw new Error('useGameClient must be used inside <GameClientProvider>.');
  return client;
}
