import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { ogTheme } from './vite/og-theme-plugin.ts';

/** Interface da ferramenta local `pnpm content:prepare`. Não faz parte do site publicado. */
export default defineConfig({
  plugins: [react(), ogTheme()],
  publicDir: false,
  build: {
    outDir: 'dist-tool',
    emptyOutDir: true,
    rolldownOptions: { input: 'tool.html' },
    // É servida do próprio computador: o tamanho não pesa.
    chunkSizeWarningLimit: 2_000,
  },
});
