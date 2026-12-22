import { z } from 'zod';
import { ControlPointSchema } from '../georef/types';
import { MAX_ROUNDS } from './challenges';
import { LatLngSchema } from './coordinates';
import { BlurRegionsSchema } from './photos';

/** Normas cartográficas: ISSprOM (urbana) e ISOM (floresta). */
export const MAP_STANDARDS = ['issprom', 'isom'] as const;

/** Erro residual máximo de um alinhamento aceitável, em metros (MAP-02, valor provisório). */
export const MAX_RESIDUAL_METERS = 5;

const FileNameSchema = z.string().min(1);

const GeoreferenceSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('world_file'),
    file: FileNameSchema,
    epsg: z.int().positive(),
  }),
  z.strictObject({ type: z.literal('kmz') }),
  z.strictObject({
    type: z.literal('geotiff'),
    /** Só é preciso se o ficheiro não indicar o seu sistema de coordenadas. */
    epsg: z.int().positive().optional(),
  }),
  z.strictObject({
    type: z.literal('control_points'),
    points: z.array(ControlPointSchema).min(3),
  }),
]);

/** Conteúdo de `conteudo.json`: um mapa, as suas fotografias e um desafio (ver `infra/content/README.md`). */
export const ContentSchema = z.strictObject({
  map: z.strictObject({
    name: z.string().min(1),
    standard: z.enum(MAP_STANDARDS).default('issprom'),
    /** Denominador da escala: 4000 num mapa a 1:4000. */
    scale: z.int().positive(),
    /** Autoria e licença: obrigatórias, para ninguém publicar um mapa sem as confirmar. */
    attribution: z.string().min(1),
    /** Imagem, GeoTIFF ou KMZ. */
    image: FileNameSchema,
    georeference: GeoreferenceSchema,
  }),
  photos: z
    .array(
      z.strictObject({
        file: FileNameSchema,
        /** Substitui a posição dos metadados. */
        position: LatLngSchema.optional(),
        /** Obrigatório, mesmo que vazio: declara que se procuraram rostos e matrículas. */
        blur: BlurRegionsSchema,
      }),
    )
    .min(1),
  challenge: z.strictObject({
    title: z.string().min(1),
    description: z.string().min(1).optional(),
    rounds: z.int().min(1).max(MAX_ROUNDS).optional(),
    timeLimitSeconds: z.int().positive().optional(),
  }),
});
/** Conteúdo a carregar, inferido de {@link ContentSchema}. */
export type Content = z.infer<typeof ContentSchema>;

const GeoreferenceDraftSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('world_file'),
    file: FileNameSchema.optional(),
    epsg: z.int().positive().optional(),
  }),
  z.strictObject({ type: z.literal('kmz') }),
  z.strictObject({ type: z.literal('geotiff'), epsg: z.int().positive().optional() }),
  z.strictObject({ type: z.literal('control_points'), points: z.array(ControlPointSchema) }),
]);

/** Conteúdo em preparação: o mesmo formato, em que tudo pode faltar. */
export const ContentDraftSchema = z.strictObject({
  map: z.strictObject({
    name: z.string().optional(),
    standard: z.enum(MAP_STANDARDS).optional(),
    scale: z.int().positive().optional(),
    attribution: z.string().optional(),
    image: FileNameSchema.optional(),
    georeference: GeoreferenceDraftSchema.optional(),
  }),
  photos: z.array(
    z.strictObject({
      file: FileNameSchema,
      position: LatLngSchema.optional(),
      /** Em falta enquanto ninguém verificou a fotografia. */
      blur: BlurRegionsSchema.optional(),
    }),
  ),
  challenge: z.strictObject({
    title: z.string().optional(),
    description: z.string().optional(),
    rounds: z.int().min(1).max(MAX_ROUNDS).optional(),
    timeLimitSeconds: z.int().positive().optional(),
  }),
});
/** Conteúdo em preparação, inferido de {@link ContentDraftSchema}. */
export type ContentDraft = z.infer<typeof ContentDraftSchema>;

/** Ficheiro de uma pasta em preparação. */
export const ContentFileSchema = z.object({
  name: z.string(),
  kind: z.enum(['photo', 'tiff', 'kmz', 'world_file', 'heic']),
  /** Posição dos metadados, só nas fotografias. */
  position: LatLngSchema.nullable(),
});
/** Ficheiro de uma pasta, inferido de {@link ContentFileSchema}. */
export type ContentFile = z.infer<typeof ContentFileSchema>;

/** Resposta de `GET /tool/folder`. */
export const ContentFolderSchema = z.object({
  /** Caminho da pasta, tal como foi indicado no comando. */
  path: z.string(),
  files: z.array(ContentFileSchema),
  draft: ContentDraftSchema,
});
/** Pasta em preparação, inferida de {@link ContentFolderSchema}. */
export type ContentFolder = z.infer<typeof ContentFolderSchema>;

/** Pedido de `POST /tool/map`. */
export const ReadMapRequestSchema = z.strictObject({
  image: FileNameSchema,
  georeference: GeoreferenceDraftSchema,
});
/** Pedido de leitura de um mapa, inferido de {@link ReadMapRequestSchema}. */
export type ReadMapRequest = z.infer<typeof ReadMapRequestSchema>;

/** Mapa lido: imagem para mostrar e, se já houver, pontos de controlo. */
export const ReadMapResponseSchema = z.object({
  imagePath: z.string(),
  width: z.number().positive(),
  height: z.number().positive(),
  points: z.array(ControlPointSchema),
});
/** Mapa lido, inferido de {@link ReadMapResponseSchema}. */
export type ReadMapResponse = z.infer<typeof ReadMapResponseSchema>;
