import { z } from 'zod';

const fraction = z.number().min(0).max(1);

/**
 * Retângulo a desfocar numa fotografia. As medidas são frações da imagem já com a orientação corrigida (0 a 1), a
 * contar do canto superior esquerdo, por isso não dependem do tamanho em que é mostrada.
 */
export const BlurRegionSchema = z.strictObject({
  x: fraction,
  y: fraction,
  width: fraction.positive(),
  height: fraction.positive(),
});
/** Retângulo a desfocar, inferido de {@link BlurRegionSchema}. */
export type BlurRegion = z.infer<typeof BlurRegionSchema>;

/** Número máximo de regiões numa fotografia. */
export const MAX_BLUR_REGIONS = 100;

/** Regiões a desfocar numa fotografia. */
export const BlurRegionsSchema = z.array(BlurRegionSchema).max(MAX_BLUR_REGIONS);
