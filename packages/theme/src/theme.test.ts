/// <reference types="node" />
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME,
  THEME_NAMES,
  TOKEN_PATHS,
  applyTheme,
  devNeutralCss,
  devNeutralThemes,
  generateCss,
  getTokenValue,
  themeToCssVars,
  tokenPathToCssVar,
} from './index';
import { readFileSync } from 'node:fs';

describe('token schema', () => {
  it('contains the semantic names required by the design spec', () => {
    for (const p of [
      'color.surface',
      'color.focusRing',
      'color.mapHalo',
      'font.size.numXl',
      'font.lineHeight.2xl',
      'space.16',
      'radius.full',
      'shadow.hard',
      'motion.duration.slow',
      'motion.easing.exit',
    ]) {
      expect(TOKEN_PATHS).toContain(p);
    }
    expect(new Set(TOKEN_PATHS).size).toBe(TOKEN_PATHS.length);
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
      const v = getTokenValue(devNeutralThemes[name], path);
      expect(v, `${name}: ${path}`).toBeTruthy();
    }
  });

  it('uses only greys for colours (r = g = b)', () => {
    for (const name of THEME_NAMES) {
      for (const [token, value] of Object.entries(devNeutralThemes[name].color)) {
        expect(value, `${name}: ${token}`).toMatch(/^#([0-9a-f]{2})\1\1$/);
      }
    }
  });

  it('uses only system typography', () => {
    const { font } = devNeutralThemes.light;
    for (const f of [font.heading, font.body, font.numeric]) {
      expect(f).toMatch(/^(system-ui|ui-monospace)/);
    }
  });

  it('is marked as provisional', () => {
    const src = readFileSync(new URL('./themes/dev-neutral.ts', import.meta.url), 'utf8');
    expect(src).toContain('PROVISIONAL: not an approved design');
  });
});

describe('css generation and theme switch', () => {
  it('generates a --og-* variable for every token', () => {
    const vars = themeToCssVars(devNeutralThemes.light);
    expect(Object.keys(vars)).toHaveLength(TOKEN_PATHS.length);
    for (const name of Object.keys(vars)) expect(name.startsWith('--og-')).toBe(true);
    expect(devNeutralCss).toContain('--og-color-surface: #ffffff;');
  });

  it('changes the variables when the theme changes', () => {
    const light = themeToCssVars(devNeutralThemes.light);
    const dark = themeToCssVars(devNeutralThemes.dark);
    expect(light['--og-color-surface']).not.toBe(dark['--og-color-surface']);
    expect(devNeutralCss).toContain(':root,\n[data-theme="light"] {');
    expect(devNeutralCss).toContain('[data-theme="dark"] {');
    const darkBlock = devNeutralCss.split('[data-theme="dark"] {')[1] ?? '';
    expect(darkBlock).toContain(`--og-color-surface: ${dark['--og-color-surface'] ?? ''};`);
  });

  it('sets data-theme on the root element', () => {
    const attrs = new Map<string, string>();
    applyTheme({ setAttribute: (n, v) => attrs.set(n, v) }, 'dark');
    expect(attrs.get('data-theme')).toBe('dark');
  });

  it('zeroes durations under prefers-reduced-motion', () => {
    expect(devNeutralCss).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*--og-motion-duration-base: 0ms;/,
    );
  });

  it('fails when a theme lacks a token', () => {
    const broken = structuredClone(devNeutralThemes.light) as unknown as {
      color: Record<string, string>;
    };
    delete broken.color['surface'];
    expect(() => generateCss({ a: broken as never }, 'a')).toThrow(/color\.surface/);
    expect(DEFAULT_THEME).toBe('light');
  });
});
