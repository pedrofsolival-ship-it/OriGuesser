import type { LatLng, PixelPoint } from '../contracts/coordinates';
import { EARTH_MEAN_RADIUS_METERS, haversineMeters } from '../geo';
import type { ControlPoint, GeoTransform } from './types';

/** Número mínimo de pontos de controlo de uma transformação afim. */
export const MIN_CONTROL_POINTS = 3;

/**
 * Dispersão mínima dos pontos, medida pela razão entre as larguras da nuvem de pontos na direção mais estreita e
 * na mais larga. Abaixo deste valor, os pontos estão praticamente em linha reta e a transformação não é fiável.
 */
const MIN_SPREAD_RATIO = 0.01;

/** Os pontos de controlo não permitem calcular uma transformação. */
export class GeoreferencingError extends Error {
  readonly reason: 'too_few_points' | 'collinear_points';

  constructor(reason: GeoreferencingError['reason'], message: string) {
    super(message);
    this.name = 'GeoreferencingError';
    this.reason = reason;
  }
}

interface Point {
  readonly x: number;
  readonly y: number;
}

const METERS_PER_DEGREE = (EARTH_MEAN_RADIUS_METERS * Math.PI) / 180;

const mean = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

/** Média dos produtos de duas séries centradas em zero. */
const covariance = (a: readonly number[], b: readonly number[]): number =>
  mean(a.map((value, index) => value * (b[index] ?? 0)));

function centered(points: readonly Point[]) {
  const center = { x: mean(points.map((p) => p.x)), y: mean(points.map((p) => p.y)) };
  return {
    center,
    x: points.map((p) => p.x - center.x),
    y: points.map((p) => p.y - center.y),
  };
}

/** Falha se os pontos estiverem (quase) em linha reta ou repetidos. */
function assertSpread(xx: number, xy: number, yy: number): void {
  // Valores próprios da matriz de covariância: quadrados das larguras da nuvem de pontos.
  const middle = (xx + yy) / 2;
  const radius = Math.hypot((xx - yy) / 2, xy);
  const [wide, narrow] = [middle + radius, middle - radius];
  if (!(wide > 0) || !(narrow > wide * MIN_SPREAD_RATIO ** 2)) {
    throw new GeoreferencingError(
      'collinear_points',
      'The control points are on a straight line. Spread them over the map.',
    );
  }
}

/**
 * Ajusta, por mínimos quadrados, a transformação afim entre os píxeis de um mapa e as coordenadas WGS84. Aceita
 * mapas rodados. As coordenadas são tratadas num plano local em metros, adequado a mapas com alguns quilómetros.
 *
 * @throws GeoreferencingError Com menos de {@link MIN_CONTROL_POINTS} pontos, ou com pontos em linha reta.
 */
export function fitAffine(controlPoints: readonly ControlPoint[]): GeoTransform {
  if (controlPoints.length < MIN_CONTROL_POINTS) {
    throw new GeoreferencingError(
      'too_few_points',
      `At least ${String(MIN_CONTROL_POINTS)} control points are required.`,
    );
  }
  const origin: LatLng = {
    lat: mean(controlPoints.map((point) => point.latLng.lat)),
    lng: mean(controlPoints.map((point) => point.latLng.lng)),
  };
  const metersPerLng = METERS_PER_DEGREE * Math.cos((origin.lat * Math.PI) / 180);
  const toPlane = ({ lat, lng }: LatLng): Point => ({
    x: (lng - origin.lng) * metersPerLng,
    y: (lat - origin.lat) * METERS_PER_DEGREE,
  });

  const pixels = centered(controlPoints.map((point) => point.pixel));
  const ground = centered(controlPoints.map((point) => toPlane(point.latLng)));
  const xx = covariance(pixels.x, pixels.x);
  const xy = covariance(pixels.x, pixels.y);
  const yy = covariance(pixels.y, pixels.y);
  assertSpread(xx, xy, yy);
  assertSpread(
    covariance(ground.x, ground.x),
    covariance(ground.x, ground.y),
    covariance(ground.y, ground.y),
  );

  // Equações normais: cada coordenada do terreno é uma combinação linear de x e y do píxel.
  const determinant = xx * yy - xy * xy;
  const solve = (values: readonly number[]): readonly [number, number] => {
    const xv = covariance(pixels.x, values);
    const yv = covariance(pixels.y, values);
    return [(yy * xv - xy * yv) / determinant, (xx * yv - xy * xv) / determinant];
  };
  const [a, b] = solve(ground.x);
  const [c, d] = solve(ground.y);
  const inverse = a * d - b * c;
  if (!(Math.abs(inverse) > 0)) {
    throw new GeoreferencingError(
      'collinear_points',
      'The control points do not define an invertible transformation.',
    );
  }

  const toLatLng = (pixel: PixelPoint): LatLng => {
    const dx = pixel.x - pixels.center.x;
    const dy = pixel.y - pixels.center.y;
    return {
      lat: origin.lat + (ground.center.y + c * dx + d * dy) / METERS_PER_DEGREE,
      lng: origin.lng + (ground.center.x + a * dx + b * dy) / metersPerLng,
    };
  };
  const toPixel = (latLng: LatLng): PixelPoint => {
    const point = toPlane(latLng);
    const gx = point.x - ground.center.x;
    const gy = point.y - ground.center.y;
    return {
      x: pixels.center.x + (d * gx - b * gy) / inverse,
      y: pixels.center.y + (a * gy - c * gx) / inverse,
    };
  };
  const residuals = controlPoints.map(
    (point) => haversineMeters(toLatLng(point.pixel), point.latLng) ** 2,
  );
  return { toLatLng, toPixel, residualErrorMeters: Math.sqrt(mean(residuals)) };
}

/** Cantos de uma imagem: superior esquerdo, superior direito, inferior direito e inferior esquerdo. */
export type ImageCorners = readonly [LatLng, LatLng, LatLng, LatLng];

/** Posição dos quatro cantos de uma imagem com as dimensões dadas, em píxeis. */
export function imageCorners(
  transform: Pick<GeoTransform, 'toLatLng'>,
  size: { readonly width: number; readonly height: number },
): ImageCorners {
  return [
    transform.toLatLng({ x: 0, y: 0 }),
    transform.toLatLng({ x: size.width, y: 0 }),
    transform.toLatLng({ x: size.width, y: size.height }),
    transform.toLatLng({ x: 0, y: size.height }),
  ];
}
