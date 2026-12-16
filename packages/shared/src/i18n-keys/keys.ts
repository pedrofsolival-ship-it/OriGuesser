import { z } from 'zod';
import { API_ERROR_CODES } from '../errors/api-error';
import type { ApiErrorCode } from '../errors/api-error';

/**
 * Espaços de nomes das chaves de tradução. Cada chave tem a forma
 * `<espaço>.<nome>`, em `snake_case` depois do ponto.
 *
 * Os textos (português europeu e inglês) não vivem neste pacote; ficam nos
 * ficheiros de tradução da aplicação web (tarefa UI-04), que têm de conter
 * todas as chaves de {@link I18N_KEYS}.
 */
export const I18N_NAMESPACES = ['errors'] as const;

/** Espaço de nomes de uma chave de tradução. */
export type I18nNamespace = (typeof I18N_NAMESPACES)[number];

/** Chave de tradução da mensagem apresentada para um código de erro da API. */
export type ErrorI18nKey = `errors.${ApiErrorCode}`;

/**
 * União de todas as chaves de tradução tipadas.
 *
 * Novos espaços de nomes acrescentam aqui o seu tipo (por exemplo,
 * `ErrorI18nKey | GameI18nKey`) e as suas chaves em {@link I18N_KEYS}.
 */
export type I18nKey = ErrorI18nKey;

/**
 * Devolve a chave de tradução associada a um código de erro da API.
 *
 * @example errorI18nKey('not_found') // 'errors.not_found'
 */
export function errorI18nKey<const TCode extends ApiErrorCode>(code: TCode): `errors.${TCode}` {
  return `errors.${code}`;
}

/** Lista de todas as chaves de tradução conhecidas, para verificar os ficheiros de tradução. */
export const I18N_KEYS: readonly I18nKey[] = API_ERROR_CODES.map((code) => errorI18nKey(code));

const knownKeys: ReadonlySet<string> = new Set(I18N_KEYS);

/** Indica se um valor arbitrário é uma {@link I18nKey} conhecida. */
export function isI18nKey(value: unknown): value is I18nKey {
  return typeof value === 'string' && knownKeys.has(value);
}

/** Esquema de uma chave de tradução; aceita apenas as chaves de {@link I18N_KEYS}. */
export const I18nKeySchema = z.custom<I18nKey>(isI18nKey, { error: 'Unknown i18n key.' });
