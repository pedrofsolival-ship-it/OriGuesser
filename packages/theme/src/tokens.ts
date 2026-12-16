/**
 * Token schema: semantic names only, no values. Values live in themes (src/themes/*).
 * Replacing a theme's values is all that is needed to apply a different design.
 */

export const COLOR_TOKENS = [
  'surface',
  'surfaceRaised',
  'text',
  'textMuted',
  'primary',
  'onPrimary',
  'accent',
  'border',
  'success',
  'warning',
  'danger',
  'onDanger',
  'info',
  'focusRing',
  'mapGuess',
  'mapTarget',
  'mapLine',
  'mapEdge',
  'mapHalo',
] as const;

export const FONT_FAMILY_TOKENS = ['heading', 'body', 'numeric'] as const;

export const FONT_SIZE_TOKENS = [
  'xs',
  'sm',
  'md',
  'lg',
  'xl',
  '2xl',
  '3xl',
  'numSm',
  'numMd',
  'numLg',
  'numXl',
] as const;

export const FONT_WEIGHT_TOKENS = ['regular', 'medium', 'semibold', 'bold', 'extrabold'] as const;

export const SPACE_TOKENS = ['0', '1', '2', '3', '4', '5', '6', '8', '10', '12', '16'] as const;

export const RADIUS_TOKENS = ['none', 'xs', 'full'] as const;

export const SHADOW_TOKENS = ['none', 'sm', 'md', 'hard'] as const;

export const MOTION_DURATION_TOKENS = ['instant', 'fast', 'base', 'slow'] as const;

export const MOTION_EASING_TOKENS = ['standard', 'enter', 'exit'] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];
export type FontFamilyToken = (typeof FONT_FAMILY_TOKENS)[number];
export type FontSizeToken = (typeof FONT_SIZE_TOKENS)[number];
export type FontWeightToken = (typeof FONT_WEIGHT_TOKENS)[number];
export type SpaceToken = (typeof SPACE_TOKENS)[number];
export type RadiusToken = (typeof RADIUS_TOKENS)[number];
export type ShadowToken = (typeof SHADOW_TOKENS)[number];
export type MotionDurationToken = (typeof MOTION_DURATION_TOKENS)[number];
export type MotionEasingToken = (typeof MOTION_EASING_TOKENS)[number];

/** Complete set of values a theme must provide (every token of the schema, as a CSS string). */
export interface ThemeTokens {
  color: Record<ColorToken, string>;
  font: Record<FontFamilyToken, string> & {
    size: Record<FontSizeToken, string>;
    lineHeight: Record<FontSizeToken, string>;
    weight: Record<FontWeightToken, string>;
  };
  space: Record<SpaceToken, string>;
  radius: Record<RadiusToken, string>;
  shadow: Record<ShadowToken, string>;
  motion: {
    duration: Record<MotionDurationToken, string>;
    easing: Record<MotionEasingToken, string>;
  };
}

/** A theme: its token values plus the CSS `color-scheme` it declares. */
export interface ThemeDefinition {
  colorScheme: 'light' | 'dark';
  tokens: ThemeTokens;
}

/** Prefix of every generated CSS custom property. */
export const CSS_VAR_PREFIX = '--og-';

/** Dotted token path of the whole schema, for example `color.surface`. */
export type TokenPath =
  | `color.${ColorToken}`
  | `font.${FontFamilyToken}`
  | `font.size.${FontSizeToken}`
  | `font.lineHeight.${FontSizeToken}`
  | `font.weight.${FontWeightToken}`
  | `space.${SpaceToken}`
  | `radius.${RadiusToken}`
  | `shadow.${ShadowToken}`
  | `motion.duration.${MotionDurationToken}`
  | `motion.easing.${MotionEasingToken}`;

function withPrefix<P extends string, T extends string>(
  prefix: P,
  keys: readonly T[],
): `${P}.${T}`[] {
  return keys.map((k): `${P}.${T}` => `${prefix}.${k}`);
}

/** All token paths of the schema, in schema order. */
export const TOKEN_PATHS: readonly TokenPath[] = [
  ...withPrefix('color', COLOR_TOKENS),
  ...withPrefix('font', FONT_FAMILY_TOKENS),
  ...withPrefix('font.size', FONT_SIZE_TOKENS),
  ...withPrefix('font.lineHeight', FONT_SIZE_TOKENS),
  ...withPrefix('font.weight', FONT_WEIGHT_TOKENS),
  ...withPrefix('space', SPACE_TOKENS),
  ...withPrefix('radius', RADIUS_TOKENS),
  ...withPrefix('shadow', SHADOW_TOKENS),
  ...withPrefix('motion.duration', MOTION_DURATION_TOKENS),
  ...withPrefix('motion.easing', MOTION_EASING_TOKENS),
];

/** Reads the value of a dotted token path from a theme; undefined if absent. */
export function getTokenValue(tokens: ThemeTokens, path: TokenPath): string | undefined {
  let node: unknown = tokens;
  for (const part of path.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/** `color.surfaceRaised` becomes `--og-color-surface-raised`; `font.size.2xl` becomes `--og-font-size-2xl`. */
export function tokenPathToCssVar(path: TokenPath): string {
  const kebab = path
    .split('.')
    .map((part) => part.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase())
    .join('-');
  return `${CSS_VAR_PREFIX}${kebab}`;
}
