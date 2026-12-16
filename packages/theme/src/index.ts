import { devNeutralThemes, DEFAULT_THEME } from './themes/dev-neutral';
import { generateCss } from './css';

export * from './tokens';
export * from './css';
export * from './themes/dev-neutral';

/** Stylesheet of the provisional development themes (light default, dark via data-theme). */
export const devNeutralCss: string = generateCss(devNeutralThemes, DEFAULT_THEME);
