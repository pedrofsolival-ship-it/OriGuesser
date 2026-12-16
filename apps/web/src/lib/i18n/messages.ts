import type { I18nKey } from '@origuesser/shared';

/** Translation keys owned by the web app (keys shared with the API live in `@origuesser/shared`). */
export type AppI18nKey = 'app.name' | 'app.not_found';

export type MessageKey = I18nKey | AppI18nKey;

export type Messages = Readonly<Record<MessageKey, string>>;

/** European Portuguese: the reference language. */
export const ptPT: Messages = {
  'app.name': 'OriGuesser',
  'app.not_found': 'Página não encontrada.',
  'errors.validation_error': 'Os dados enviados não são válidos.',
  'errors.unauthorized': 'É necessário iniciar sessão.',
  'errors.forbidden': 'Não tem permissão para esta ação.',
  'errors.not_found': 'O recurso pedido não foi encontrado.',
  'errors.conflict': 'O pedido entra em conflito com o estado atual.',
  'errors.rate_limited': 'Demasiados pedidos. Tente novamente dentro de instantes.',
  'errors.payload_too_large': 'O ficheiro ou os dados enviados são demasiado grandes.',
  'errors.unsupported_media_type': 'O tipo de ficheiro não é suportado.',
  'errors.internal_error': 'Ocorreu um erro inesperado.',
  'errors.service_unavailable': 'O serviço está temporariamente indisponível.',
};

/** English. */
export const en: Messages = {
  'app.name': 'OriGuesser',
  'app.not_found': 'Page not found.',
  'errors.validation_error': 'The submitted data is not valid.',
  'errors.unauthorized': 'You need to sign in.',
  'errors.forbidden': 'You do not have permission for this action.',
  'errors.not_found': 'The requested resource was not found.',
  'errors.conflict': 'The request conflicts with the current state.',
  'errors.rate_limited': 'Too many requests. Please try again shortly.',
  'errors.payload_too_large': 'The uploaded file or data is too large.',
  'errors.unsupported_media_type': 'The file type is not supported.',
  'errors.internal_error': 'An unexpected error occurred.',
  'errors.service_unavailable': 'The service is temporarily unavailable.',
};

export const LOCALES = ['pt-PT', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'pt-PT';

export const catalogues: Readonly<Record<Locale, Messages>> = { 'pt-PT': ptPT, en };
