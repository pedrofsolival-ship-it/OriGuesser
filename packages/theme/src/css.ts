import { TOKEN_PATHS, getTokenValue, tokenPathToCssVar, type ThemeTokens } from './tokens';

/** Attribute that selects the active theme on a root element. */
export const THEME_ATTRIBUTE = 'data-theme';

const DURATION_PREFIX = 'motion.duration.';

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

function declarations(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n');
}

/**
 * Generates the stylesheet: the default theme under `:root` (and its own `data-theme` selector),
 * every other theme under `[data-theme="name"]`, and a reduced-motion block zeroing all durations.
 */
export function generateCss<N extends string>(
  themes: Record<N, ThemeTokens>,
  defaultTheme: N,
): string {
  const names = Object.keys(themes) as N[];
  const blocks: string[] = [];
  for (const name of names) {
    const selector =
      name === defaultTheme
        ? `:root,\n[${THEME_ATTRIBUTE}="${name}"]`
        : `[${THEME_ATTRIBUTE}="${name}"]`;
    blocks.push(`${selector} {\n${declarations(themeToCssVars(themes[name]))}\n}`);
  }
  const zeroed = TOKEN_PATHS.filter((p) => p.startsWith(DURATION_PREFIX))
    .map((p) => `    ${tokenPathToCssVar(p)}: 0ms;`)
    .join('\n');
  blocks.push(
    `@media (prefers-reduced-motion: reduce) {\n  :root,\n  [${THEME_ATTRIBUTE}] {\n${zeroed}\n  }\n}`,
  );
  return `${blocks.join('\n\n')}\n`;
}

/** Minimal shape of a DOM element, so that this package needs no DOM typings. */
export interface ThemeRoot {
  setAttribute(name: string, value: string): void;
}

/** Theme switch mechanism: sets `data-theme` on the root element (normally `<html>`). */
export function applyTheme(root: ThemeRoot, name: string): void {
  root.setAttribute(THEME_ATTRIBUTE, name);
}
