import { defineConfig } from 'vitest/config';

/**
 * Cobertura da API (`pnpm test:coverage`): testes unitários e de integração em conjunto. Exige Docker.
 *
 * Medir só os testes unitários penalizava o código que se testa contra uma base de dados real (os módulos) e
 * levava a excluí-lo da medição.
 *
 * Os limiares são um piso: ficam ligeiramente abaixo do valor medido e só devem subir.
 * Nunca se baixam para fazer passar uma alteração; excluir ficheiros da medição exige justificação na revisão.
 */
export default defineConfig({
  test: {
    projects: ['./vitest.config.ts', './test/vitest.integration.config.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // `testing.ts` só contém utilitários de teste.
      exclude: ['src/**/*.test.ts', 'src/testing.ts', 'src/**/*.d.ts'],
      reporter: ['text', 'html', 'lcov', 'json-summary'],
      reportsDirectory: './coverage',
      thresholds: { statements: 85, branches: 80, functions: 88, lines: 85 },
    },
  },
});
