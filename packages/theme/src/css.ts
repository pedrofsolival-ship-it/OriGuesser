import {
  TOKEN_PATHS,
  getTokenValue,
  tokenPathToCssVar,
  type ThemeDefinition,
  type ThemeTokens,
} from './tokens';
import type { ThemeName } from './themes/index';

/** Attribute that selects the active theme on a root element. */
export const THEME_ATTRIBUTE = 'data-theme';

/** Flat map of CSS custom property name to value for one theme, in schema order. */
export function themeToCssVars(tokens: ThemeTokens): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const path of TOKEN_PATHS) {
    const value = getTokenValue(tokens, path);
    if (value === undefined) {
      throw new Error(`Theme is missing a value for token "${path}"`);
    }
    vars[tokenPathToCssVar(path)] = value;
  }
  return vars;
}

function block(selector: string, theme: ThemeDefinition, indent = ''): string {
  const lines = [
    `  color-scheme: ${theme.colorScheme};`,
    ...Object.entries(themeToCssVars(theme.tokens)).map(([n, v]) => `  ${n}: ${v};`),
  ];
  return `${selector} {\n${lines.join('\n')}\n}`.replace(/^/gm, indent);
}

/**
 * Generates the stylesheet. The default theme is always written first, under
 * `:root:not([data-theme])` (no attribute) and its own `[data-theme]` selector; every other theme
 * follows under `[data-theme="name"]`, so the key order of `themes` never changes the result.
 * A reduced-motion block zeroes every duration.
 *
 * When `systemDarkTheme` is given, a page without `data-theme` uses it if the system prefers dark.
 */
export function generateCss<N extends string>(
  themes: Record<N, ThemeDefinition>,
  defaultTheme: N,
  systemDarkTheme?: N,
): string {
  const others = (Object.keys(themes) as N[]).filter((n) => n !== defaultTheme).sort();
  const blocks = [
    block(
      `:root:not([${THEME_ATTRIBUTE}]),\n[${THEME_ATTRIBUTE}="${defaultTheme}"]`,
      themes[defaultTheme],
    ),
    ...others.map((n) => block(`[${THEME_ATTRIBUTE}="${n}"]`, themes[n])),
  ];
  if (systemDarkTheme !== undefined) {
    const dark = block(`:root:not([${THEME_ATTRIBUTE}])`, themes[systemDarkTheme], '  ');
    blocks.push(`@media (prefers-color-scheme: dark) {\n${dark}\n}`);
  }
  const zeroed = TOKEN_PATHS.filter((p) => p.startsWith('motion.duration.'))
    .map((p) => `    ${tokenPathToCssVar(p)}: 0ms;`)
    .join('\n');
  blocks.push(
    `@media (prefers-reduced-motion: reduce) {\n  :root:not([${THEME_ATTRIBUTE}]),\n  [${THEME_ATTRIBUTE}] {\n${zeroed}\n  }\n}`,
  );
  return `${blocks.join('\n\n')}\n`;
}

/** Minimal shape of a DOM element, so that this package needs no DOM typings. */
export interface ThemeRoot {
  setAttribute(name: string, value: string): void;
}

/** Theme switch mechanism: sets `data-theme` on the root element (normally `<html>`). */
export function applyTheme(root: ThemeRoot, name: ThemeName): void {
  root.setAttribute(THEME_ATTRIBUTE, name);
}
