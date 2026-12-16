import { defineConfig } from 'vitest/config';

/**
 * Ponto de entrada dos testes do repositório (TST-01).
 *
 * O Vitest 4 removeu o ficheiro `vitest.workspace.*` e a opção `test.workspace`: o equivalente
 * atual é `test.projects`. Como este ficheiro não tem o nome de um ficheiro de configuração
 * descoberto automaticamente, usa-se sempre com `--config vitest.workspace.ts`.
 *
 * Projetos:
 * - `@origuesser/shared` e `@origuesser/theme`: testes unitários (sem Docker).
 * - `api-unit`: testes unitários da API (sem Docker).
 * - `api-integration`: testes da API com Testcontainers (PostgreSQL/PostGIS e MinIO); exige Docker.
 *
 * Exemplos (a partir da raiz):
 * - `pnpm test:integration`: só os testes de integração da API.
 * - `pnpm exec vitest run --config vitest.workspace.ts --project '!api-integration'`: tudo o que não precisa de Docker, num só processo.
 *
 * `apps/web` fica de fora de propósito: o teste do plugin `og-theme` carrega `@origuesser/theme` com
 * `runnerImport`, que resolve a partir do diretório atual; a partir da raiz falha (2 testes), por isso
 * os testes da web correm só com `pnpm --filter @origuesser/web test` (e com `pnpm test`).
 * Quando o plugin passar a indicar a raiz (`runnerImport(id, { root })`), basta acrescentar `'apps/web'` abaixo.
 */
export default defineConfig({
  test: {
    projects: [
      'packages/shared',
      'packages/theme',
      'apps/api/vitest.config.ts',
      'apps/api/test/vitest.integration.config.ts',
    ],
  },
});
