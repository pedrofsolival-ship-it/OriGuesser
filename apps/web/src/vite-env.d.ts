/// <reference types="vite/client" />

declare module 'virtual:og-theme.css';

interface ImportMetaEnv {
  /** Base URL of the API (no trailing slash). Defaults to `/api`. */
  readonly VITE_API_BASE_URL?: string;
}
