import { generateCss } from './css';
import { DEFAULT_THEME, themes } from './themes/index';

export * from './tokens';
export * from './css';
export * from './themes/index';
export { balizaDark, balizaLight } from './themes/baliza';

/** Application stylesheet: light, or dark by system preference; `data-theme` overrides both. */
export const themeCss: string = /* @__PURE__ */ generateCss(themes, DEFAULT_THEME, 'dark');
