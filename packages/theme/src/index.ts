import { generateCss } from './css';
import { DEFAULT_THEME, themes } from './themes/index';

export * from './tokens';
export * from './css';
export * from './themes/index';
export { devNeutralLight, devNeutralDark } from './themes/dev-neutral';

/** Stylesheet of the provisional development themes (light default, dark via data-theme). */
export const devNeutralCss: string = /* @__PURE__ */ generateCss(themes, DEFAULT_THEME);
