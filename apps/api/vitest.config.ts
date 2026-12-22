import { defineConfig } from 'vitest/config';

/**
 * Testes unitários da API (`pnpm test`): rápidos e sem Docker.
 *
 * Incluem os testes ao lado do código (pasta `src`) e os dos utilitários de teste (ficheiros `*.unit.test.ts`
 * da pasta `test`). Os testes com Testcontainers (ficheiros `*.integration.test.ts` da pasta `test`)
 * pertencem a `test/vitest.integration.config.ts`.
 *
 * Cobertura (`pnpm test:coverage`, que corre dentro de `apps/api`): no modo `projects` (`vitest.workspace.ts`) o Vitest
 * ignora o `coverage` de cada projeto, por isso a cobertura só vale quando este ficheiro é a configuração principal.
 * Mede apenas o que estes testes executam, sem base de dados.
 * Os limiares são um piso: ficam ligeiramente abaixo do valor medido e só devem subir.
 * Nunca se baixam para fazer passar uma alteração; excluir ficheiros da medição exige justificação na revisão.
 */
export default defineConfig({
  test: {
    name: 'api-unit',
    include: ['src/**/*.test.ts', 'test/**/*.unit.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // `testing.ts` só contém utilitários de teste. O esquema (`db/schema`) é declarativo: as suas funções só correm no
      // drizzle-kit ou contra uma base de dados real, e quem o verifica são os testes de integração (`core-schema`, `rollback`).
      exclude: ['src/**/*.test.ts', 'src/testing.ts', 'src/db/schema/**', 'src/**/*.d.ts'],
      reporter: ['text', 'html', 'lcov', 'json-summary'],
      reportsDirectory: './coverage',
      thresholds: { statements: 85, branches: 80, functions: 88, lines: 85 },
    },
  },
});
