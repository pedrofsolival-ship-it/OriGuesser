import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_LOCALE, catalogues } from './messages';
import type { Locale, MessageKey } from './messages';

/** Valores a colocar nos marcadores `{nome}` de uma mensagem. */
export type MessageParams = Readonly<Record<string, string | number>>;

/** Função de tradução. */
export type Translate = (key: MessageKey, params?: MessageParams) => string;

/** Coloca os valores nos marcadores de uma mensagem. */
export function interpolate(message: string, params: MessageParams = {}): string {
  return message.replace(/\{(\w+)\}/g, (marker, name: string) => String(params[name] ?? marker));
}

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Define a língua ativa para os componentes descendentes. */
export function I18nProvider(props: { locale?: Locale; children: ReactNode }) {
  return <LocaleContext value={props.locale ?? DEFAULT_LOCALE}>{props.children}</LocaleContext>;
}

/** Devolve a função de tradução da língua ativa. */
export function useTranslation(): { t: Translate; locale: Locale } {
  const locale = useContext(LocaleContext);
  const messages = catalogues[locale];
  return { t: (key, params) => interpolate(messages[key], params), locale };
}
