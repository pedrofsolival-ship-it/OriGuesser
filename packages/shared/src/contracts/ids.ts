import { z } from 'zod';

/**
 * Cria o esquema de um identificador opaco e tipado (*branded*).
 *
 * O valor é um UUID em texto, no formato canónico de 36 caracteres (RFC 9562),
 * normalizado para minúsculas. A versão recomendada para gerar identificadores
 * novos é a 7 (ordenável no tempo), mas o esquema aceita qualquer versão para
 * não rejeitar valores gerados pela base de dados (ver ADR-0002).
 *
 * A marca (`brand`) só existe no sistema de tipos: impede que, por exemplo, um
 * `MapId` seja passado onde se espera um `PhotoId`, sem custo em tempo de
 * execução. A única forma de obter um valor marcado é validar com o esquema.
 *
 * @param brand Nome da marca, em PascalCase e terminado em `Id`.
 */
export function createIdSchema<const TBrand extends string>(brand: TBrand) {
  return z
    .uuid({ error: `Invalid ${brand}: expected a UUID string.` })
    .toLowerCase()
    .brand<TBrand>();
}

/** Esquema do identificador de um utilizador (tabela `users`). */
export const UserIdSchema = createIdSchema('UserId');
/** Identificador opaco de um utilizador. */
export type UserId = z.infer<typeof UserIdSchema>;

/** Esquema do identificador de uma organização ou clube (tabela `organizations`). */
export const OrganizationIdSchema = createIdSchema('OrganizationId');
/** Identificador opaco de uma organização ou clube. */
export type OrganizationId = z.infer<typeof OrganizationIdSchema>;

/** Esquema do identificador de um mapa de orientação (tabela `orienteering_maps`). */
export const MapIdSchema = createIdSchema('MapId');
/** Identificador opaco de um mapa de orientação. */
export type MapId = z.infer<typeof MapIdSchema>;

/** Esquema do identificador de um ponto de controlo de um mapa (tabela `map_control_points`). */
export const ControlPointIdSchema = createIdSchema('ControlPointId');
/** Identificador opaco de um ponto de controlo de georreferenciação. */
export type ControlPointId = z.infer<typeof ControlPointIdSchema>;

/** Esquema do identificador de uma fotografia (tabela `photos`). */
export const PhotoIdSchema = createIdSchema('PhotoId');
/** Identificador opaco de uma fotografia. */
export type PhotoId = z.infer<typeof PhotoIdSchema>;

/** Esquema do identificador de uma configuração de pontuação versionada (tabela `scoring_configs`). */
export const ScoringConfigIdSchema = createIdSchema('ScoringConfigId');
/** Identificador opaco de uma configuração de pontuação versionada. */
export type ScoringConfigId = z.infer<typeof ScoringConfigIdSchema>;

/** Esquema do identificador de um desafio (tabela `challenges`). */
export const ChallengeIdSchema = createIdSchema('ChallengeId');
/** Identificador opaco de um desafio. */
export type ChallengeId = z.infer<typeof ChallengeIdSchema>;

/** Esquema do identificador de uma partida (tabela `games`). */
export const GameIdSchema = createIdSchema('GameId');
/** Identificador opaco de uma partida. */
export type GameId = z.infer<typeof GameIdSchema>;

/** Esquema do identificador de uma ronda de uma partida (tabela `game_rounds`). */
export const GameRoundIdSchema = createIdSchema('GameRoundId');
/** Identificador opaco de uma ronda de uma partida. */
export type GameRoundId = z.infer<typeof GameRoundIdSchema>;

/** Esquema do identificador de um palpite (tabela `guesses`). */
export const GuessIdSchema = createIdSchema('GuessId');
/** Identificador opaco de um palpite. */
export type GuessId = z.infer<typeof GuessIdSchema>;
