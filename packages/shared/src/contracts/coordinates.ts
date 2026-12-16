import { z } from 'zod';

/** Latitude mínima admissível, em graus decimais (WGS84). */
export const MIN_LATITUDE = -90;
/** Latitude máxima admissível, em graus decimais (WGS84). */
export const MAX_LATITUDE = 90;
/** Longitude mínima admissível, em graus decimais (WGS84). */
export const MIN_LONGITUDE = -180;
/** Longitude máxima admissível, em graus decimais (WGS84). */
export const MAX_LONGITUDE = 180;

/**
 * Esquema de um ponto geográfico em WGS84 (EPSG:4326), em graus decimais.
 *
 * Os campos têm nome explícito (`lat`, `lng`) para evitar a ambiguidade da ordem
 * dos pares numéricos (a MapLibre e o GeoJSON usam longitude primeiro).
 * Ambos os valores têm de ser números finitos dentro dos limites; propriedades
 * desconhecidas são rejeitadas.
 */
export const LatLngSchema = z.strictObject({
  lat: z.number().min(MIN_LATITUDE).max(MAX_LATITUDE),
  lng: z.number().min(MIN_LONGITUDE).max(MAX_LONGITUDE),
});

/** Ponto geográfico em WGS84 (graus decimais), inferido de {@link LatLngSchema}. */
export type LatLng = z.infer<typeof LatLngSchema>;

/**
 * Esquema de um ponto na imagem raster de um mapa de orientação, em píxeis.
 *
 * Origem no canto superior esquerdo da imagem, `x` cresce para a direita e `y`
 * para baixo. Admite valores fracionários e fora da imagem (por exemplo, o
 * resultado de uma transformação inversa); só exige números finitos.
 */
export const PixelPointSchema = z.strictObject({
  x: z.number(),
  y: z.number(),
});

/** Ponto na imagem de um mapa, em píxeis, inferido de {@link PixelPointSchema}. */
export type PixelPoint = z.infer<typeof PixelPointSchema>;
