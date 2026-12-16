import type { LatLng } from '../contracts/coordinates';

/**
 * Raio médio da Terra, em metros: 6 371 008,8 m.
 *
 * Corresponde ao raio médio R1 = (2a + b) / 3 do elipsoide WGS84
 * (a = 6 378 137 m, f = 1 / 298,257223563), arredondado ao decímetro.
 */
export const EARTH_MEAN_RADIUS_METERS = 6_371_008.8;

const DEGREES_TO_RADIANS = Math.PI / 180;

/**
 * Distância de círculo máximo entre dois pontos WGS84, em metros, pela fórmula
 * de haversine sobre uma esfera de raio {@link EARTH_MEAN_RADIUS_METERS}.
 *
 * Precisão: face à distância geodésica no elipsoide WGS84, o desvio relativo do
 * modelo esférico fica, na maioria dos casos, abaixo de 0,3 %; o máximo (cerca
 * de 0,56 %) ocorre em trajetos curtos norte-sul junto ao equador. À escala
 * urbana em Portugal continental e na Madeira o desvio não excede cerca de
 * 0,3 % (menos de 1 m em 300 m), o que é suficiente para a pontuação do jogo.
 *
 * A função é pura, simétrica e devolve exatamente 0 para pontos iguais. Não
 * valida as entradas: os pontos devem ser validados antes com `LatLngSchema`.
 * O valor intermédio é limitado a [0, 1] para evitar `NaN` por erros de
 * arredondamento em pontos (quase) antipodais.
 *
 * @param a Primeiro ponto, em graus decimais.
 * @param b Segundo ponto, em graus decimais.
 * @returns Distância em metros, entre 0 e π × {@link EARTH_MEAN_RADIUS_METERS}.
 */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const lat1 = a.lat * DEGREES_TO_RADIANS;
  const lat2 = b.lat * DEGREES_TO_RADIANS;
  const deltaLat = lat2 - lat1;
  const deltaLng = (b.lng - a.lng) * DEGREES_TO_RADIANS;

  const sinHalfDeltaLat = Math.sin(deltaLat / 2);
  const sinHalfDeltaLng = Math.sin(deltaLng / 2);
  const h =
    sinHalfDeltaLat * sinHalfDeltaLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfDeltaLng * sinHalfDeltaLng;
  const clamped = Math.min(1, Math.max(0, h));

  return 2 * EARTH_MEAN_RADIUS_METERS * Math.asin(Math.sqrt(clamped));
}
