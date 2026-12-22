interface Camera {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly heading: number;
}

export const SIZE: { readonly width: number; readonly height: number };
export const cameras: readonly Camera[];
