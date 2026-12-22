import { defineConfig } from 'vitest/config';

/**
 * Testes unitários da API (`pnpm test`): rápidos e sem Docker.
 *
 * Incluem os testes ao lado do código (pasta `src`) e os dos utilitários de teste (ficheiros `*.unit.test.ts`
 * da pasta `test`). Os testes com Testcontainers (ficheiros `*.integration.test.ts` da pasta `test`)
 * pertencem a `test/vitest.integration.config.ts`.
 *
 * A cobertura mede-se com `vitest.coverage.config.ts`, em conjunto com os testes de integração.
 */
export default defineConfig({
  test: {
    name: 'api-unit',
    include: ['src/**/*.test.ts', 'test/**/*.unit.test.ts'],
  },
});
