import { THEME_NAMES, devNeutralCss } from '@origuesser/theme';
import { describe, expect, it } from 'vitest';
import {
  THEME_CSS_MODULE_ID,
  THEME_STORAGE_KEY,
  createThemeBootScript,
  ogTheme,
} from './og-theme-plugin';

type Hook = (this: unknown, ...args: unknown[]) => unknown;

describe('ogTheme plugin', () => {
  const plugin = ogTheme();
  const call = (name: 'resolveId' | 'load' | 'transformIndexHtml', ...args: unknown[]) =>
    (plugin[name] as Hook).call({}, ...args);

  it('serves the generated theme CSS through a virtual .css module', () => {
    expect(THEME_CSS_MODULE_ID.endsWith('.css')).toBe(true);
    const resolved = call('resolveId', THEME_CSS_MODULE_ID) as string;
    expect(resolved).toBeTypeOf('string');
    expect(call('load', resolved)).toBe(devNeutralCss);
    expect(devNeutralCss).toContain('--og-');
  });

  it('ignores other modules', () => {
    expect(call('resolveId', './other.css')).toBeUndefined();
    expect(call('load', './other.css')).toBeUndefined();
  });

  it('injects the boot script first in <head>', () => {
    expect(call('transformIndexHtml')).toEqual([
      { tag: 'script', children: createThemeBootScript(), injectTo: 'head-prepend' },
    ]);
  });
});

describe('theme boot script', () => {
  const run = (stored: string | null) => {
    document.documentElement.removeAttribute('data-theme');
    localStorage.clear();
    if (stored !== null) localStorage.setItem(THEME_STORAGE_KEY, stored);
    // Executes the exact inline script that is injected into <head>.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call
    new Function(createThemeBootScript())();
    return document.documentElement.getAttribute('data-theme');
  };

  it.each(THEME_NAMES)('applies the stored theme %s', (name) => {
    expect(run(name)).toBe(name);
  });

  it('does nothing without a stored value or with an unknown one', () => {
    expect(run(null)).toBeNull();
    expect(run('hacker"]{}')).toBeNull();
  });

  it('does not use prefers-color-scheme (UI-14)', () => {
    expect(createThemeBootScript()).not.toContain('prefers-color-scheme');
  });
});
