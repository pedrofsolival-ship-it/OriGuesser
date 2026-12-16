import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { ogTheme } from './vite/og-theme-plugin.ts';

export default defineConfig({
  plugins: [react(), ogTheme()],
  server: { port: 5173 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
