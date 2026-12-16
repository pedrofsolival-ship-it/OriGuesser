/**
 * PROVISIONAL: not an approved design
 *
 * Development-only neutral themes: greyscale and system typography, nothing else.
 * They make no visual identity choice (no hue, no brand font, no signature shapes or motion).
 * Structural values (spacing, radii, durations) are generic placeholders so that components
 * can be built; the approved design replaces these values (task UI-11), never the token names.
 *
 * Two themes (light and dark) are provided, rather than a single one, because the approved
 * dark-theme requirement (DS-04, P30) needs the theme switch to be exercised from the start.
 * The map colours are the same in both: the map is light paper in either theme (DS-10).
 * Shadows are plain neutral drop shadows; there is no signature hard shadow (hard equals md).
 */
import type { ThemeDefinition, ThemeTokens } from '../tokens';

const systemSans = 'system-ui, sans-serif';
const systemMono = 'ui-monospace, monospace';

const shared = {
  font: {
    heading: systemSans,
    body: systemSans,
    numeric: systemMono,
    size: {
      xs: '0.75rem',
      sm: '0.875rem',
      md: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '3xl': '2rem',
      numSm: '0.875rem',
      numMd: '1.25rem',
      numLg: '1.75rem',
      numXl: '2.5rem',
    },
    lineHeight: {
      xs: '1rem',
      sm: '1.25rem',
      md: '1.5rem',
      lg: '1.75rem',
      xl: '1.75rem',
      '2xl': '2rem',
      '3xl': '2.5rem',
      numSm: '1.25rem',
      numMd: '1.75rem',
      numLg: '2.25rem',
      numXl: '3rem',
    },
    weight: {
      regular: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
      extrabold: '800',
    },
  },
  space: {
    '0': '0',
    '1': '0.25rem',
    '2': '0.5rem',
    '3': '0.75rem',
    '4': '1rem',
    '5': '1.25rem',
    '6': '1.5rem',
    '8': '2rem',
    '10': '2.5rem',
    '12': '3rem',
    '16': '4rem',
  },
  radius: {
    none: '0',
    xs: '2px',
    full: '9999px',
  },
  motion: {
    duration: {
      instant: '0ms',
      fast: '100ms',
      base: '200ms',
      slow: '300ms',
    },
    easing: {
      standard: 'ease',
      enter: 'ease-out',
      exit: 'ease-in',
    },
  },
} satisfies Pick<ThemeTokens, 'font' | 'space' | 'radius' | 'motion'>;

const lightTokens: ThemeTokens = {
  ...shared,
  color: {
    surface: '#ffffff',
    surfaceRaised: '#f2f2f2',
    text: '#1a1a1a',
    textMuted: '#595959',
    primary: '#333333',
    onPrimary: '#ffffff',
    accent: '#666666',
    border: '#808080',
    success: '#4d4d4d',
    warning: '#4d4d4d',
    danger: '#262626',
    onDanger: '#ffffff',
    info: '#4d4d4d',
    focusRing: '#1a1a1a',
    mapGuess: '#666666',
    mapTarget: '#1a1a1a',
    mapLine: '#1a1a1a',
    mapEdge: '#1a1a1a',
    mapHalo: '#ffffff',
  },
  shadow: {
    none: 'none',
    sm: '0 1px 2px rgba(0, 0, 0, 0.2)',
    md: '0 4px 12px rgba(0, 0, 0, 0.2)',
    hard: '0 4px 12px rgba(0, 0, 0, 0.2)',
  },
};

const darkTokens: ThemeTokens = {
  ...shared,
  color: {
    surface: '#141414',
    surfaceRaised: '#232323',
    text: '#f0f0f0',
    textMuted: '#a6a6a6',
    primary: '#d9d9d9',
    onPrimary: '#141414',
    accent: '#a6a6a6',
    border: '#737373',
    success: '#bfbfbf',
    warning: '#bfbfbf',
    danger: '#e6e6e6',
    onDanger: '#141414',
    info: '#bfbfbf',
    focusRing: '#f0f0f0',
    mapGuess: lightTokens.color.mapGuess,
    mapTarget: lightTokens.color.mapTarget,
    mapLine: lightTokens.color.mapLine,
    mapEdge: lightTokens.color.mapEdge,
    mapHalo: lightTokens.color.mapHalo,
  },
  shadow: {
    none: 'none',
    sm: '0 1px 2px rgba(0, 0, 0, 0.6)',
    md: '0 4px 12px rgba(0, 0, 0, 0.6)',
    hard: '0 4px 12px rgba(0, 0, 0, 0.6)',
  },
};

export const devNeutralLight: ThemeDefinition = { colorScheme: 'light', tokens: lightTokens };
export const devNeutralDark: ThemeDefinition = { colorScheme: 'dark', tokens: darkTokens };
