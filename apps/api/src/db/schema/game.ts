import type { ScoringConfig } from '@origuesser/shared';
import { sql } from 'drizzle-orm';
import {
  check,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, instant, updatedAt } from './columns';
import { organizations, sessions, users } from './core';
import { point } from './geometry';
import { orienteeringMaps } from './maps';
import { photos } from './photos';

/** Quem pode jogar: toda a gente, os membros do clube ou só quem criou o desafio. */
export const challengeVisibility = pgEnum('challenge_visibility', ['public', 'club', 'private']);

/**
 * Configurações de pontuação (BD-04). São imutáveis: um *trigger* recusa qualquer alteração, por isso as pontuações
 * antigas podem ser sempre recalculadas. Mudar a pontuação de um desafio é associar-lhe outra configuração.
 */
export const scoringConfigs = pgTable(
  'scoring_configs',
  {
    id: uuid().primaryKey().defaultRandom(),
    strategy: text().$type<ScoringConfig['strategy']>().notNull(),
    version: integer().notNull(),
    params: jsonb().$type<ScoringConfig['params']>().notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique('scoring_configs_content_unique').on(table.strategy, table.version, table.params),
  ],
);

/** Desafios. */
export const challenges = pgTable(
  'challenges',
  {
    id: uuid().primaryKey().defaultRandom(),
    title: text().notNull(),
    description: text(),
    mapId: uuid()
      .notNull()
      .references(() => orienteeringMaps.id, { onDelete: 'restrict' }),
    organizationId: uuid().references(() => organizations.id, { onDelete: 'restrict' }),
    /** Nulo se a conta tiver sido apagada. */
    createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
    visibility: challengeVisibility().notNull().default('private'),
    roundCount: integer().notNull(),
    /** Tempo máximo de cada ronda; nulo sem limite. */
    timeLimitSeconds: integer(),
    scoringConfigId: uuid()
      .notNull()
      .references(() => scoringConfigs.id, { onDelete: 'restrict' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    unique('challenges_id_map_id_unique').on(table.id, table.mapId),
    index().on(table.organizationId),
    index().on(table.createdBy),
    check('challenges_round_count_range', sql`${table.roundCount} between 1 and 20`),
    check('challenges_time_limit_positive', sql`${table.timeLimitSeconds} > 0`),
    check(
      'challenges_club_has_organization',
      sql`${table.visibility} <> 'club' or ${table.organizationId} is not null`,
    ),
  ],
);

/** Fotografias de um desafio, de entre as quais se sorteiam as rondas. São todas do mapa do desafio. */
export const challengePhotos = pgTable(
  'challenge_photos',
  {
    challengeId: uuid().notNull(),
    photoId: uuid().notNull(),
    mapId: uuid().notNull(),
  },
  (table) => [
    primaryKey({ name: 'challenge_photos_pkey', columns: [table.challengeId, table.photoId] }),
    index().on(table.photoId),
    foreignKey({
      name: 'challenge_photos_challenge_fk',
      columns: [table.challengeId, table.mapId],
      foreignColumns: [challenges.id, challenges.mapId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'challenge_photos_photo_fk',
      columns: [table.photoId, table.mapId],
      foreignColumns: [photos.id, photos.mapId],
    }).onDelete('cascade'),
  ],
);

/**
 * Partidas. Pertencem a uma conta ou a uma sessão de convidado, nunca às duas: os rankings e o histórico usam só as
 * que têm `user_id`, e as de convidado desaparecem com a sessão.
 */
export const games = pgTable(
  'games',
  {
    id: uuid().primaryKey().defaultRandom(),
    challengeId: uuid()
      .notNull()
      .references(() => challenges.id, { onDelete: 'restrict' }),
    userId: uuid().references(() => users.id, { onDelete: 'cascade' }),
    guestSessionId: uuid().references(() => sessions.id, { onDelete: 'cascade' }),
    /** Regras no momento em que a partida começou: alterar o desafio não muda as partidas em curso. */
    scoringConfigId: uuid()
      .notNull()
      .references(() => scoringConfigs.id, { onDelete: 'restrict' }),
    timeLimitSeconds: integer(),
    createdAt: createdAt(),
  },
  (table) => [
    index().on(table.challengeId),
    index().on(table.userId),
    index().on(table.guestSessionId),
    index().on(table.scoringConfigId),
    check('games_one_player', sql`num_nonnulls(${table.userId}, ${table.guestSessionId}) = 1`),
  ],
);

/** Rondas de uma partida, sorteadas quando ela começa. As horas são sempre as da base de dados. */
export const gameRounds = pgTable(
  'game_rounds',
  {
    id: uuid().primaryKey().defaultRandom(),
    gameId: uuid()
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    number: integer().notNull(),
    photoId: uuid()
      .notNull()
      .references(() => photos.id, { onDelete: 'restrict' }),
    startedAt: instant(),
    finishedAt: instant(),
    /** Local correto no fim da ronda: corrigir depois a posição da fotografia não altera os resultados. */
    target: point(),
    points: integer(),
  },
  (table) => [
    unique('game_rounds_game_id_number_unique').on(table.gameId, table.number),
    unique('game_rounds_game_id_photo_id_unique').on(table.gameId, table.photoId),
    index().on(table.photoId),
    check('game_rounds_number_positive', sql`${table.number} > 0`),
    check('game_rounds_finished_after_start', sql`${table.finishedAt} >= ${table.startedAt}`),
    check(
      'game_rounds_finished_complete',
      sql`num_nonnulls(${table.finishedAt}, ${table.target}, ${table.points}) in (0, 3)
        and (${table.finishedAt} is null or ${table.startedAt} is not null)`,
    ),
    check('game_rounds_points_not_negative', sql`${table.points} >= 0`),
  ],
);

/** Palpites aceites: no máximo um por ronda. Uma ronda terminada sem palpite não tem linha aqui. */
export const guesses = pgTable(
  'guesses',
  {
    id: uuid().primaryKey().defaultRandom(),
    roundId: uuid()
      .notNull()
      .unique('guesses_round_id_unique')
      .references(() => gameRounds.id, { onDelete: 'cascade' }),
    position: point().notNull(),
    distanceMeters: doublePrecision().notNull(),
    createdAt: createdAt(),
  },
  (table) => [check('guesses_distance_not_negative', sql`${table.distanceMeters} >= 0`)],
);
