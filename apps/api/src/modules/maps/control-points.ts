import { fitAffine, imageCorners, type ControlPoint, type GeoTransform } from '@origuesser/shared';
import { eq } from 'drizzle-orm';
import type { OrmClient } from '../../db';
import { mapControlPoints, orienteeringMaps } from '../../db/schema';

/**
 * Substitui os pontos de controlo de um mapa e recalcula o seu contorno no terreno. É a única forma de os alterar:
 * assim, o contorno corresponde sempre aos pontos.
 *
 * @returns A transformação calculada, com o erro residual.
 * @throws GeoreferencingError Se os pontos não permitirem calcular a transformação; nada é alterado.
 */
export async function setControlPoints(
  orm: Pick<OrmClient, 'transaction'>,
  mapId: string,
  points: readonly ControlPoint[],
): Promise<GeoTransform> {
  const transform = fitAffine(points);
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
