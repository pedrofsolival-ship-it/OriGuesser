import { fitAffine, imageCorners, type ControlPoint, type GeoTransform } from '@origuesser/shared';
import { eq } from 'drizzle-orm';
import type { OrmClient } from '../../db';
import { mapControlPoints, orienteeringMaps } from '../../db/schema';

/** Erro residual máximo de um alinhamento aceitável, em metros (MAP-02, valor provisório). */
export const MAX_RESIDUAL_METERS = 5;

/** Os pontos de controlo não coincidem entre si: pelo menos um deve estar mal marcado. */
export class WeakAlignmentError extends Error {
  readonly residualErrorMeters: number;

  constructor(residualErrorMeters: number) {
    super(
      `The control points disagree by ${residualErrorMeters.toFixed(1)} m (maximum ${String(MAX_RESIDUAL_METERS)} m).`,
    );
    this.name = 'WeakAlignmentError';
    this.residualErrorMeters = residualErrorMeters;
  }
}

/**
 * Substitui os pontos de controlo de um mapa e recalcula o seu contorno no terreno. É a única forma de os alterar:
 * assim, o contorno corresponde sempre aos pontos.
 *
 * @returns A transformação calculada, com o erro residual.
 * @throws GeoreferencingError Se os pontos não permitirem calcular a transformação; nada é alterado.
 * @throws WeakAlignmentError Se o erro residual exceder {@link MAX_RESIDUAL_METERS}; nada é alterado.
 */
export async function setControlPoints(
  orm: Pick<OrmClient, 'transaction'>,
  mapId: string,
  points: readonly ControlPoint[],
): Promise<GeoTransform> {
  const transform = fitAffine(points);
  if (transform.residualErrorMeters > MAX_RESIDUAL_METERS) {
    throw new WeakAlignmentError(transform.residualErrorMeters);
  }
  await orm.transaction(async (tx) => {
    // Bloqueia o mapa: duas alterações em simultâneo não podem misturar os seus pontos.
    const [map] = await tx
      .select({ width: orienteeringMaps.widthPx, height: orienteeringMaps.heightPx })
      .from(orienteeringMaps)
      .where(eq(orienteeringMaps.id, mapId))
      .for('update');
    if (map === undefined) throw new Error('Unknown map.');
    await tx.delete(mapControlPoints).where(eq(mapControlPoints.mapId, mapId));
    await tx.insert(mapControlPoints).values(
      points.map(({ pixel, latLng }) => ({
        mapId,
        pixelX: pixel.x,
        pixelY: pixel.y,
        position: latLng,
      })),
    );
    await tx
      .update(orienteeringMaps)
      .set({ extent: imageCorners(transform, map) })
      .where(eq(orienteeringMaps.id, mapId));
  });
  return transform;
}
