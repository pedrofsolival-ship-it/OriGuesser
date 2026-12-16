import { THEME_ATTRIBUTE, THEME_NAMES, devNeutralCss } from '@origuesser/theme';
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

  it('serves the generated theme CSS through a virtual .css module', async () => {
    expect(THEME_CSS_MODULE_ID.endsWith('.css')).toBe(true);
    const resolved = call('resolveId', THEME_CSS_MODULE_ID) as string;
    expect(resolved).toBeTypeOf('string');
    expect(await call('load', resolved)).toBe(devNeutralCss);
    expect(devNeutralCss).toContain('--og-');
  });

  it('ignores other modules', async () => {
    expect(call('resolveId', './other.css')).toBeUndefined();
    expect(await call('load', './other.css')).toBeUndefined();
  });

  it('injects the boot script first in <head>', async () => {
    expect(await call('transformIndexHtml')).toEqual([
      {
        tag: 'script',
        children: createThemeBootScript(THEME_NAMES, THEME_ATTRIBUTE),
        injectTo: 'head-prepend',
      },
    ]);
  });
});

describe('theme boot script', () => {
  const script = createThemeBootScript(THEME_NAMES, THEME_ATTRIBUTE);

  const run = (stored: string | null) => {
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
    localStorage.clear();
    if (stored !== null) localStorage.setItem(THEME_STORAGE_KEY, stored);
    // Executes the exact inline script that is injected into <head>; the Function constructor is
    // the only way to run a string in jsdom without enabling its script execution.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call
    new Function(script)();
    return document.documentElement.getAttribute(THEME_ATTRIBUTE);
  };

  it.each(THEME_NAMES)('applies the stored theme %s', (name) => {
    expect(run(name)).toBe(name);
  });

  it('does nothing without a stored value or with an unknown one', () => {
    expect(run(null)).toBeNull();
    expect(run('hacker"]{}')).toBeNull();
  });

  it('takes the attribute name from the theme package', () => {
    expect(script).toContain(JSON.stringify(THEME_ATTRIBUTE));
  });

  it('escapes < so that embedded JSON cannot close the script element', () => {
    const hostile = createThemeBootScript(['</script><b>'], THEME_ATTRIBUTE);
    expect(hostile).not.toContain('<');
    expect(hostile).toContain('\\u003c/script>');
  });

  it('does not use prefers-color-scheme (UI-14)', () => {
    expect(script).not.toContain('prefers-color-scheme');
  });
});
