import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_LOCALE, catalogues } from './messages';
import type { Locale, MessageKey } from './messages';

export type Translate = (key: MessageKey) => string;

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function I18nProvider(props: { locale?: Locale; children: ReactNode }) {
  return <LocaleContext value={props.locale ?? DEFAULT_LOCALE}>{props.children}</LocaleContext>;
}

/** Returns the translation function for the active locale. */
export function useTranslation(): { t: Translate; locale: Locale } {
  const locale = useContext(LocaleContext);
  const messages = catalogues[locale];
  return { t: (key) => messages[key], locale };
}
