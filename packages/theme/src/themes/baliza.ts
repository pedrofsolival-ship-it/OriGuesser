/**
 * "Baliza": the approved OriGuesser design (docs/design/DESIGN_SPEC.md).
 *
 * The source of every value is design/entregaveis/tokens/origuesser-tokens.json; a test compares both.
 * Lengths are in rem (base 16 px), so that they follow the reader's font size; radii stay in px.
 * The map colours are the same in both themes, because the map itself never changes (DS-10).
 */
import type { ThemeDefinition, ThemeTokens } from '../tokens';

const shared = {
  font: {
    heading: "'Archivo', system-ui, sans-serif",
    body: "'Atkinson Hyperlegible', system-ui, sans-serif",
    numeric: "'JetBrains Mono', ui-monospace, monospace",
    size: {
      xs: '0.8125rem',
      sm: '0.9375rem',
      md: '1.0625rem',
      lg: '1.125rem',
      xl: '1.5rem',
      '2xl': '2rem',
      '3xl': '2.75rem',
      numSm: '1.125rem',
      numMd: '1.75rem',
      numLg: '2.25rem',
      numXl: '3.25rem',
    },
    lineHeight: {
      xs: '1.125rem',
      sm: '1.375rem',
      md: '1.625rem',
      lg: '1.5rem',
      xl: '1.875rem',
      '2xl': '2.25rem',
      '3xl': '3rem',
      numSm: '1.5rem',
      numMd: '2rem',
      numLg: '2.5rem',
      numXl: '3.5rem',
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
    0: '0',
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    8: '2rem',
    10: '2.5rem',
    12: '3rem',
    16: '4rem',
  },
  radius: {
    none: '0',
    xs: '2px',
    full: '9999px',
  },
  motion: {
    duration: {
      instant: '0ms',
      fast: '120ms',
      base: '200ms',
      slow: '320ms',
    },
    easing: {
      standard: 'cubic-bezier(0.2, 0, 0, 1)',
      enter: 'cubic-bezier(0, 0, 0, 1)',
      exit: 'cubic-bezier(0.3, 0, 1, 1)',
    },
  },
} satisfies Pick<ThemeTokens, 'font' | 'space' | 'radius' | 'motion'>;

export const balizaLight: ThemeDefinition = {
  colorScheme: 'light',
  tokens: {
    ...shared,
    color: {
      surface: '#FFFFFF',
      surfaceRaised: '#F3F2EF',
      text: '#111111',
      textMuted: '#575550',
      primary: '#C2410C',
      onPrimary: '#FFFFFF',
      accent: '#FF6A13',
      border: '#8A8780',
      success: '#1A7F37',
      warning: '#8A5A00',
      danger: '#B91C1C',
      info: '#1D4ED8',
      mapGuess: '#FF6A13',
      mapTarget: '#111111',
      mapLine: '#111111',
      mapEdge: '#111111',
      mapHalo: '#FFFFFF',
      onDanger: '#FFFFFF',
      focusRing: '#111111',
    },
    shadow: {
      none: 'none',
      sm: '0 1px 2px rgba(17,17,17,0.12)',
      md: '0 8px 24px rgba(17,17,17,0.16)',
      hard: '4px 4px 0 #111111',
    },
  },
};

export const balizaDark: ThemeDefinition = {
  colorScheme: 'dark',
  tokens: {
    ...shared,
    color: {
      surface: '#0F0F0E',
      surfaceRaised: '#1C1B19',
      text: '#F5F4F0',
      textMuted: '#ABA89F',
      primary: '#FF7A3D',
      onPrimary: '#111111',
      accent: '#FF6A13',
      border: '#6B6862',
      success: '#4ADE80',
      warning: '#FBBF24',
      danger: '#F87171',
      info: '#7AA7FF',
      mapGuess: '#FF6A13',
      mapTarget: '#111111',
      mapLine: '#111111',
      mapEdge: '#111111',
      mapHalo: '#FFFFFF',
      onDanger: '#111111',
      focusRing: '#F5F4F0',
    },
    shadow: {
      none: 'none',
      sm: '0 1px 2px rgba(0,0,0,0.5)',
      md: '0 8px 24px rgba(0,0,0,0.6)',
      hard: '4px 4px 0 #FF6A13',
    },
  },
};
