import { sql } from 'drizzle-orm';
import {
  check,
  doublePrecision,
  index,
  pgEnum,
  pgTable,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, instant, updatedAt } from './columns';
import { users } from './core';
import { point } from './geometry';
import { orienteeringMaps } from './maps';

/** Estado de moderação. Só as fotografias aprovadas entram em partidas. */
export const photoStatus = pgEnum('photo_status', ['pending', 'approved', 'rejected']);

/** Origem da posição: dados EXIF ou marcação manual no mapa. */
export const photoPositionSource = pgEnum('photo_position_source', ['exif', 'manual']);

/** Fotografias (BD-03). O histórico de moderação entra com a moderação (ADM-02). */
export const photos = pgTable(
  'photos',
  {
    id: uuid().primaryKey().defaultRandom(),
    mapId: uuid()
      .notNull()
      .references(() => orienteeringMaps.id, { onDelete: 'restrict' }),
    /** Nulo se a conta do autor tiver sido apagada. */
    authorId: uuid().references(() => users.id, { onDelete: 'set null' }),
    position: point().notNull(),
    positionSource: photoPositionSource().notNull(),
    /** Direção da câmara em graus, de 0 (norte) a 360, no sentido dos ponteiros do relógio. */
    headingDegrees: doublePrecision(),
    takenAt: instant(),
    status: photoStatus().notNull().default('pending'),
    /** Chave do ficheiro original (privado, com metadados). Nula depois de o original ser apagado (P16). */
    originalKey: text(),
    /** Chave da imagem a publicar: com desfocagem e sem metadados. */
    imageKey: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    // Permite que `challenge_photos` garanta que a fotografia é do mapa do desafio.
    unique('photos_id_map_id_unique').on(table.id, table.mapId),
    index().on(table.mapId, table.status),
    index().on(table.authorId),
    index().using('gist', table.position),
    check(
      'photos_approved_has_image',
      sql`${table.status} <> 'approved' or ${table.imageKey} is not null`,
    ),
    check(
      'photos_heading_range',
      sql`${table.headingDegrees} >= 0 and ${table.headingDegrees} <= 360`,
    ),
  ],
);

/** Retângulos a desfocar, em frações da imagem com a orientação corrigida (P13). */
export const photoBlurRegions = pgTable(
  'photo_blur_regions',
  {
    id: uuid().primaryKey().defaultRandom(),
    photoId: uuid()
      .notNull()
      .references(() => photos.id, { onDelete: 'cascade' }),
    x: doublePrecision().notNull(),
    y: doublePrecision().notNull(),
    width: doublePrecision().notNull(),
    height: doublePrecision().notNull(),
  },
  (table) => [
    index().on(table.photoId),
    check(
      'photo_blur_regions_fractions',
      sql`${table.x} between 0 and 1 and ${table.y} between 0 and 1
        and ${table.width} > 0 and ${table.width} <= 1 and ${table.height} > 0 and ${table.height} <= 1`,
    ),
  ],
);
