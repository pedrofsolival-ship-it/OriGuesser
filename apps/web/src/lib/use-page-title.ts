import { useEffect } from 'react';

/** Define o título do separador do navegador. */
export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title === undefined ? 'OriGuesser' : `${title} · OriGuesser`;
  }, [title]);
}
