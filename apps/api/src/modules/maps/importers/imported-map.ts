import type { ControlPoint } from '@origuesser/shared';

/** Imagem de um mapa e a sua georreferenciação, tal como saem de um importador. */
export interface ImportedMap {
  /** Imagem JPEG, PNG ou TIFF. */
  readonly image: Uint8Array<ArrayBuffer>;
  /** Os píxeis referem-se a {@link ImportedMap.image}, a partir do canto superior esquerdo. */
  readonly points: readonly ControlPoint[];
}

/** O ficheiro não pode ser importado. A mensagem destina-se a quem o preparou. */
export class MapImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MapImportError';
  }
}

/** Pontos de controlo nos quatro cantos de uma imagem. */
export function cornerPoints(
  size: { readonly width: number; readonly height: number },
  toLatLng: (x: number, y: number) => ControlPoint['latLng'],
): ControlPoint[] {
  const { width, height } = size;
  return [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ].map(([x = 0, y = 0]) => ({ pixel: { x, y }, latLng: toLatLng(x, y) }));
}
