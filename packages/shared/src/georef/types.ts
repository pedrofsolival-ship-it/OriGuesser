import { z } from 'zod';
import { LatLngSchema, PixelPointSchema } from '../contracts/coordinates';
import type { LatLng, PixelPoint } from '../contracts/coordinates';

/**
 * Esquema de um ponto de controlo de georreferenciação: um ponto da imagem do
 * mapa (`pixel`) e o ponto WGS84 correspondente no terreno (`latLng`).
 */
export const ControlPointSchema = z.strictObject({
  pixel: PixelPointSchema,
  latLng: LatLngSchema,
});

/** Ponto de controlo de georreferenciação, inferido de {@link ControlPointSchema}. */
export type ControlPoint = z.infer<typeof ControlPointSchema>;

/**
 * Transformação entre píxeis da imagem de um mapa de orientação e coordenadas
 * WGS84 (MASTER_PLAN, ponto 4.3).
 *
 * Só o contrato está definido aqui; o ajuste (`fitAffine`) e as implementações
 * pertencem à tarefa MAP-01.
 */
export interface GeoTransform {
  /** Converte um ponto da imagem, em píxeis, em coordenadas WGS84. */
  toLatLng(pixel: PixelPoint): LatLng;
  /** Converte coordenadas WGS84 num ponto da imagem, em píxeis. */
  toPixel(latLng: LatLng): PixelPoint;
  /** Erro residual do ajuste nos pontos de controlo, em metros. */
  readonly residualErrorMeters: number;
}
