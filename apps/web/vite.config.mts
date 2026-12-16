import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { ogTheme } from './vite/og-theme-plugin.ts';

export default defineConfig({
  plugins: [react(), ogTheme()],
  server: {
    port: 5173,
    strictPort: true,
    // A API usa o prefixo /api: sem reescrita. 127.0.0.1 (e não localhost) evita a resolução para ::1.
    // changeOrigin fica falso (valor por omissão) para o Host coincidir com o Origin na verificação CSRF (AUT).
    proxy: { '/api': { target: 'http://127.0.0.1:3000' } },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
