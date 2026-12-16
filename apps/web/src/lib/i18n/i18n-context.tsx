import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_LOCALE, catalogues } from './messages';
import type { Locale, MessageKey } from './messages';

/** Função de tradução. */
export type Translate = (key: MessageKey) => string;

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Define a língua ativa para os componentes descendentes. */
export function I18nProvider(props: { locale?: Locale; children: ReactNode }) {
  return <LocaleContext value={props.locale ?? DEFAULT_LOCALE}>{props.children}</LocaleContext>;
}

/** Devolve a função de tradução da língua ativa. */
export function useTranslation(): { t: Translate; locale: Locale } {
  const locale = useContext(LocaleContext);
  const messages = catalogues[locale];
  return { t: (key) => messages[key], locale };
}
