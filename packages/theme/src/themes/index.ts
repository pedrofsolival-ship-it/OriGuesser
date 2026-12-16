import type { ThemeDefinition } from '../tokens';
import { devNeutralDark, devNeutralLight } from './dev-neutral';

/** Theme registry: names accepted by `data-theme` and the theme behind each one. */
export const THEME_NAMES = ['light', 'dark'] as const;
export type ThemeName = (typeof THEME_NAMES)[number];

/** Theme used when the root element has no `data-theme` attribute. */
export const DEFAULT_THEME: ThemeName = 'light';

export const themes: Record<ThemeName, ThemeDefinition> = {
  light: devNeutralLight,
  dark: devNeutralDark,
};
