import { sql } from 'drizzle-orm';
import {
  check,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';
import { createdAt, updatedAt } from './columns';
import { organizations } from './core';
import { imageOutline, point } from './geometry';

/** Norma cartográfica: ISSprOM (sprint, a da versão 1.0) ou ISOM (floresta, futura). */
export const mapStandard = pgEnum('map_standard', ['issprom', 'isom']);

/** Mapas de orientação (BD-02). */
export const orienteeringMaps = pgTable(
  'orienteering_maps',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    standard: mapStandard().notNull(),
    /** Denominador da escala: 4000 num mapa a 1:4000. */
    scaleDenominator: integer().notNull(),
    /** Clube a que pertence; nulo se for da plataforma. */
    organizationId: uuid().references(() => organizations.id, { onDelete: 'restrict' }),
    /** Autoria e licença, a mostrar junto do mapa. */
    attribution: text(),
    /** Chave do ficheiro original (privado); nula nos mapas sem original guardado. */
    originalKey: text(),
    /** Chave da imagem a publicar. */
    imageKey: text().notNull(),
    /** Dimensões da imagem a que se referem os pontos de controlo: a original. */
    widthPx: integer().notNull(),
    heightPx: integer().notNull(),
    /**
     * Contorno da imagem no terreno. Nulo enquanto o mapa não estiver georreferenciado; é calculado a partir dos
     * pontos de controlo e só se altera com eles (ver `modules/maps/control-points.ts`).
     */
    extent: imageOutline(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index().on(table.organizationId),
    index().using('gist', table.extent),
    check('orienteering_maps_scale_positive', sql`${table.scaleDenominator} > 0`),
    check('orienteering_maps_size_positive', sql`${table.widthPx} > 0 and ${table.heightPx} > 0`),
  ],
);

/** Pontos de controlo: o mesmo local na imagem e no terreno. */
export const mapControlPoints = pgTable(
  'map_control_points',
  {
    id: uuid().primaryKey().defaultRandom(),
    mapId: uuid()
      .notNull()
      .references(() => orienteeringMaps.id, { onDelete: 'cascade' }),
    pixelX: doublePrecision().notNull(),
    pixelY: doublePrecision().notNull(),
    position: point().notNull(),
  },
  (table) => [index().on(table.mapId), index().using('gist', table.position)],
);
