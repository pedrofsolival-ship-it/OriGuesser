/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME,
  THEME_NAMES,
  TOKEN_PATHS,
  applyTheme,
  themeCss,
  generateCss,
  getTokenValue,
  themeToCssVars,
  themes,
  tokenPathToCssVar,
  type TokenPath,
} from './index';

/** The approved token file (source of truth of the values). */
function designTokens(): Record<string, unknown> {
  const raw = readFileSync(
    new URL('../../../design/entregaveis/tokens/origuesser-tokens.json', import.meta.url),
    'utf8',
  );
  return JSON.parse(raw) as Record<string, unknown>;
}

/** Dotted leaf paths of the approved token file, with the light/dark mode level removed. */
function designTokenPaths(): string[] {
  const json = designTokens();
  const out = new Set<string>();
  const walk = (node: unknown, path: string[]): void => {
    if (typeof node !== 'object' || node === null) return;
    const rec = node as Record<string, unknown>;
    if ('$value' in rec) {
      out.add(
        path
          .filter(
            (p, i) =>
              !(
                i === 1 &&
                (p === 'light' || p === 'dark') &&
                ['color', 'shadow'].includes(path[0] ?? '')
              ),
          )
          .join('.'),
      );
      return;
    }
    for (const [k, v] of Object.entries(rec)) if (!k.startsWith('$')) walk(v, [...path, k]);
  };
  walk(json, []);
  return [...out];
}

describe('token schema', () => {
  it('covers exactly the tokens of the approved design token file', () => {
    expect([...TOKEN_PATHS].sort()).toEqual(designTokenPaths().sort());
  });

  it('has unique token paths and unique CSS variable names', () => {
    expect(new Set(TOKEN_PATHS).size).toBe(TOKEN_PATHS.length);
    const vars = TOKEN_PATHS.map(tokenPathToCssVar);
    expect(new Set(vars).size).toBe(vars.length);
  });

  it('maps token paths to --og-* variable names', () => {
    expect(tokenPathToCssVar('color.surface')).toBe('--og-color-surface');
    expect(tokenPathToCssVar('color.surfaceRaised')).toBe('--og-color-surface-raised');
    expect(tokenPathToCssVar('font.size.numSm')).toBe('--og-font-size-num-sm');
    expect(tokenPathToCssVar('font.size.2xl')).toBe('--og-font-size-2xl');
  });
});

/** Value of a token in the approved file, converted to the units used by the theme. */
function approvedValue(mode: 'light' | 'dark', path: TokenPath): string {
  const [group = '', ...rest] = path.split('.');
  const keys = group === 'color' || group === 'shadow' ? [group, mode, ...rest] : [group, ...rest];
  let node: unknown = designTokens();
  for (const key of keys) node = (node as Record<string, unknown>)[key];
  const value = String((node as { $value: unknown }).$value);
  const px = /^(\d+)px$/.exec(value)?.[1];
  if (px === undefined) return value;
  if (px === '0') return '0';
  return group === 'radius' ? value : `${String(Number(px) / 16)}rem`;
}

/** WCAG 2.1 contrast ratio between two `#rrggbb` colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string): number => {
    const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => {
      const c = parseInt(hex.slice(at, at + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe('baliza themes', () => {
  it.each(THEME_NAMES)('theme "%s" has exactly the approved values', (name) => {
    for (const path of TOKEN_PATHS) {
      expect(getTokenValue(themes[name].tokens, path), path).toBe(approvedValue(name, path));
    }
  });

  it.each(THEME_NAMES)('theme "%s" meets WCAG 2.1 AA', (name) => {
    const { color } = themes[name].tokens;
    const text = [
      ['text', 'surface'],
      ['text', 'surfaceRaised'],
      ['textMuted', 'surface'],
      ['textMuted', 'surfaceRaised'],
      ['primary', 'surface'],
      ['onPrimary', 'primary'],
      ['onDanger', 'danger'],
      ['success', 'surface'],
      ['warning', 'surface'],
      ['danger', 'surface'],
      ['info', 'surface'],
    ] as const;
    for (const [a, b] of text) {
      expect(contrast(color[a], color[b]), `${a}/${b}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(color.border, color.surface)).toBeGreaterThanOrEqual(3);
    expect(contrast(color.focusRing, color.surface)).toBeGreaterThanOrEqual(3);
  });

  it('keeps the map colours identical in both themes', () => {
    for (const k of ['mapGuess', 'mapTarget', 'mapLine', 'mapEdge', 'mapHalo'] as const) {
      expect(themes.dark.tokens.color[k]).toBe(themes.light.tokens.color[k]);
    }
  });

  it('registers a default theme', () => {
    expect(THEME_NAMES).toContain(DEFAULT_THEME);
  });
});

describe('css generation and theme switch', () => {
  it('generates a --og-* variable for every token', () => {
    const vars = themeToCssVars(themes.light.tokens);
    expect(Object.keys(vars)).toHaveLength(TOKEN_PATHS.length);
    for (const name of Object.keys(vars)) expect(name.startsWith('--og-')).toBe(true);
    expect(themeCss).toContain('--og-color-surface: #FFFFFF;');
  });

  it('changes the variables when the theme changes', () => {
    const dark = themeToCssVars(themes.dark.tokens);
    expect(themeToCssVars(themes.light.tokens)['--og-color-surface']).not.toBe(
      dark['--og-color-surface'],
    );
    expect(themeCss).toContain(':root:not([data-theme]),\n[data-theme="light"] {');
    const darkBlock = themeCss.split('[data-theme="dark"] {')[1] ?? '';
    expect(darkBlock).toContain(`--og-color-surface: ${dark['--og-color-surface'] ?? ''};`);
  });

  it('declares color-scheme in each theme block', () => {
    expect(themeCss).toMatch(/\[data-theme="light"\] \{\n {2}color-scheme: light;/);
    expect(themeCss).toMatch(/\[data-theme="dark"\] \{\n {2}color-scheme: dark;/);
  });

  it('does not depend on the key order of the themes map', () => {
    const reversed = { dark: themes.dark, light: themes.light };
    expect(generateCss(reversed, 'light', 'dark')).toBe(generateCss(themes, 'light', 'dark'));
    expect(generateCss(reversed, 'light', 'dark')).toBe(themeCss);
    expect(themeCss.indexOf('[data-theme="light"]')).toBeLessThan(
      themeCss.indexOf('[data-theme="dark"]'),
    );
  });

  it('sets data-theme on the root element', () => {
    const attrs = new Map<string, string>();
    applyTheme({ setAttribute: (n, v) => attrs.set(n, v) }, 'dark');
    expect(attrs.get('data-theme')).toBe('dark');
  });

  it('follows the system preference only when no theme was chosen', () => {
    const media = themeCss.split('@media (prefers-color-scheme: dark)')[1] ?? '';
    const surface = themes.dark.tokens.color.surface;
    expect(media).toMatch(/^ \{\n {2}:root:not\(\[data-theme\]\) \{\n {4}color-scheme: dark;/);
    expect(media).toContain(`--og-color-surface: ${surface};`);
    expect(generateCss(themes, 'light')).not.toContain('prefers-color-scheme');
  });

  it('zeroes every duration under prefers-reduced-motion', () => {
    const media = themeCss.split('@media (prefers-reduced-motion: reduce)')[1] ?? '';
    const durations = TOKEN_PATHS.filter((p) => p.startsWith('motion.duration.'));
    expect(durations.length).toBeGreaterThan(0);
    for (const p of durations) expect(media).toContain(`${tokenPathToCssVar(p)}: 0ms;`);
  });

  it('fails when a theme lacks a token', () => {
    const color = { ...themes.light.tokens.color } as Partial<Record<string, string>>;
    delete color['surface'];
    const broken = { colorScheme: 'light', tokens: { ...themes.light.tokens, color } } as never;
    const path: TokenPath = 'color.surface';
    expect(() => generateCss({ a: broken }, 'a')).toThrow(path);
  });
});
