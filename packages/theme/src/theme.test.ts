/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME,
  THEME_NAMES,
  TOKEN_PATHS,
  applyTheme,
  devNeutralCss,
  generateCss,
  getTokenValue,
  themeToCssVars,
  themes,
  tokenPathToCssVar,
  type TokenPath,
} from './index';

/** Dotted leaf paths of the approved token file, with the light/dark mode level removed. */
function designTokenPaths(): string[] {
  const raw = readFileSync(
    new URL('../../../design/entregaveis/tokens/origuesser-tokens.json', import.meta.url),
    'utf8',
  );
  const json = JSON.parse(raw) as Record<string, unknown>;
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

describe('dev-neutral themes', () => {
  it.each(THEME_NAMES)('theme "%s" has a non-empty value for every token', (name) => {
    for (const path of TOKEN_PATHS) {
      expect(getTokenValue(themes[name].tokens, path), `${name}: ${path}`).toBeTruthy();
    }
  });

  it('uses only greys for colours (r = g = b)', () => {
    for (const name of THEME_NAMES) {
      for (const [token, value] of Object.entries(themes[name].tokens.color)) {
        expect(value, `${name}: ${token}`).toMatch(/^#([0-9a-f]{2})\1\1$/);
      }
    }
  });

  it('uses only system typography', () => {
    const { font } = themes.light.tokens;
    for (const f of [font.heading, font.body, font.numeric]) {
      expect(f).toMatch(/^(system-ui|ui-monospace)/);
    }
  });

  it('keeps the map colours identical in both themes', () => {
    for (const k of ['mapTarget', 'mapLine', 'mapEdge', 'mapHalo'] as const) {
      expect(themes.dark.tokens.color[k]).toBe(themes.light.tokens.color[k]);
    }
  });

  it('has no signature hard shadow (hard equals md)', () => {
    for (const name of THEME_NAMES) {
      expect(themes[name].tokens.shadow.hard).toBe(themes[name].tokens.shadow.md);
    }
  });

  it('is marked as provisional', () => {
    const src = readFileSync(new URL('./themes/dev-neutral.ts', import.meta.url), 'utf8');
    expect(src).toContain('PROVISIONAL: not an approved design');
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
    expect(devNeutralCss).toContain('--og-color-surface: #ffffff;');
  });

  it('changes the variables when the theme changes', () => {
    const dark = themeToCssVars(themes.dark.tokens);
    expect(themeToCssVars(themes.light.tokens)['--og-color-surface']).not.toBe(
      dark['--og-color-surface'],
    );
    expect(devNeutralCss).toContain(':root:not([data-theme]),\n[data-theme="light"] {');
    const darkBlock = devNeutralCss.split('[data-theme="dark"] {')[1] ?? '';
    expect(darkBlock).toContain(`--og-color-surface: ${dark['--og-color-surface'] ?? ''};`);
  });

  it('declares color-scheme in each theme block', () => {
    expect(devNeutralCss).toMatch(/\[data-theme="light"\] \{\n {2}color-scheme: light;/);
    expect(devNeutralCss).toMatch(/\[data-theme="dark"\] \{\n {2}color-scheme: dark;/);
  });

  it('does not depend on the key order of the themes map', () => {
    const reversed = { dark: themes.dark, light: themes.light };
    expect(generateCss(reversed, 'light')).toBe(generateCss(themes, 'light'));
    expect(generateCss(reversed, 'light')).toBe(devNeutralCss);
    expect(devNeutralCss.indexOf('[data-theme="light"]')).toBeLessThan(
      devNeutralCss.indexOf('[data-theme="dark"]'),
    );
  });

  it('sets data-theme on the root element', () => {
    const attrs = new Map<string, string>();
    applyTheme({ setAttribute: (n, v) => attrs.set(n, v) }, 'dark');
    expect(attrs.get('data-theme')).toBe('dark');
  });

  it('zeroes every duration under prefers-reduced-motion', () => {
    const media = devNeutralCss.split('@media (prefers-reduced-motion: reduce)')[1] ?? '';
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
