import {
  fitAffine,
  GeoreferencingError,
  haversineMeters,
  imageCorners,
  MAX_RESIDUAL_METERS,
  type ContentDraft,
  type ContentFile,
  type ControlPoint,
  type GeoTransform,
  type ImageCorners,
  type LatLng,
} from '@origuesser/shared';
import type { MessageParams } from '../../lib/i18n';
import type { ToolKey } from './messages';
import type { LoadedMap } from './tool-client';

/** Fotografia de um rascunho. */
export type PhotoDraft = ContentDraft['photos'][number];

/** Posição de um mapa no terreno, calculada a partir dos pontos de controlo. */
export interface Placement {
  readonly transform: GeoTransform;
  readonly corners: ImageCorners;
  /** Erro de cada ponto, em metros, pela ordem dos pontos. */
  readonly errors: readonly number[];
}

/** Calcula a posição de um mapa; diz porque não é possível, se for o caso. */
export function placeMap(
  size: { readonly width: number; readonly height: number },
  points: readonly ControlPoint[],
): Placement | GeoreferencingError['reason'] {
  try {
    const transform = fitAffine(points);
    return {
      transform,
      corners: imageCorners(transform, size),
      errors: points.map(({ pixel, latLng }) => haversineMeters(transform.toLatLng(pixel), latLng)),
    };
  } catch (error) {
    if (error instanceof GeoreferencingError) return error.reason;
    throw error;
  }
}

/** Mapa pronto a receber fotografias. */
export interface PlacedMap {
  readonly map: LoadedMap;
  readonly placement: Placement;
}

/** Junta o mapa lido e os pontos do rascunho; `undefined` se ainda não estiver bem posicionado. */
export function toPlacedMap(
  map: LoadedMap | undefined,
  draft: ContentDraft,
): PlacedMap | undefined {
  if (map === undefined) return undefined;
  const { georeference } = draft.map;
  const points = georeference?.type === 'control_points' ? georeference.points : map.points;
  const placement = placeMap(map, points);
  if (typeof placement === 'string') return undefined;
  if (placement.transform.residualErrorMeters > MAX_RESIDUAL_METERS) return undefined;
  return { map, placement };
}

/** Indica se um local está dentro da imagem do mapa. */
export function isInside({ map, placement }: PlacedMap, position: LatLng): boolean {
  const { x, y } = placement.transform.toPixel(position);
  return x >= 0 && y >= 0 && x <= map.width && y <= map.height;
}

/** Local de uma fotografia: o marcado à mão ou, na falta dele, o do GPS. */
export function positionOf(photo: PhotoDraft, files: readonly ContentFile[]): LatLng | undefined {
  return photo.position ?? files.find((file) => file.name === photo.file)?.position ?? undefined;
}

/** Estado de uma fotografia, do problema mais grave para o menos grave. */
export function photoStatus(
  photo: PhotoDraft | undefined,
  files: readonly ContentFile[],
  placed: PlacedMap | undefined,
): 'unused' | 'no_position' | 'outside' | 'unchecked' | 'ready' {
  if (photo === undefined) return 'unused';
  const position = positionOf(photo, files);
  if (position === undefined) return 'no_position';
  if (placed !== undefined && !isInside(placed, position)) return 'outside';
  return photo.blur === undefined ? 'unchecked' : 'ready';
}

/** Algo que falta para se poder carregar a pasta. */
export interface Missing {
  readonly key: ToolKey;
  readonly params?: MessageParams;
}

const isBlank = (text: string | undefined) => text === undefined || text.trim() === '';

/** Lista o que falta, pela ordem dos passos. Vazia quando a pasta se pode carregar. */
export function findMissing(
  draft: ContentDraft,
  files: readonly ContentFile[],
  placed: PlacedMap | undefined,
): Missing[] {
  const { map, photos, challenge } = draft;
  const missing: Missing[] = [];
  if (map.image === undefined) missing.push({ key: 'need_map_file' });
  if (isBlank(map.name)) missing.push({ key: 'need_map_name' });
  if (map.scale === undefined) missing.push({ key: 'need_map_scale' });
  if (isBlank(map.attribution)) missing.push({ key: 'need_map_attribution' });
  if (map.image !== undefined && placed === undefined) missing.push({ key: 'need_map_placement' });
  if (photos.length === 0) missing.push({ key: 'need_photos' });
  for (const photo of photos) {
    const params = { name: photo.file };
    const status = photoStatus(photo, files, placed);
    if (status === 'no_position') missing.push({ key: 'need_position', params });
    if (status === 'outside') missing.push({ key: 'need_inside', params });
    if (photo.blur === undefined) missing.push({ key: 'need_blur', params });
  }
  if (isBlank(challenge.title)) missing.push({ key: 'need_title' });
  if (photos.length > 0 && (challenge.rounds ?? 0) > photos.length) {
    missing.push({ key: 'need_fewer_rounds', params: { count: photos.length } });
  }
  return missing;
}
