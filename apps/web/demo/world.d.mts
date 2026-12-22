interface Camera {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly heading: number;
}

export const SIZE: { readonly width: number; readonly height: number };
export const TITLE: string;
export const DESCRIPTION: string;
export const ORIGIN: { readonly lat: number; readonly lng: number };
export const cameras: readonly Camera[];
