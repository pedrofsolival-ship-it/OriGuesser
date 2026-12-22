import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Testes de integração da API (`pnpm test:integration`): exigem um daemon Docker.
 *
 * O `globalSetup` arranca PostgreSQL com PostGIS e MinIO com Testcontainers, uma vez por execução,
 * e cada ficheiro de teste obtém a sua própria base de dados a partir de um modelo
 * (ver `test/setup/global-setup.ts` e `test/support/database.ts`). Sem Docker a execução falha:
 * nunca salta em silêncio.
 */
export default defineConfig({
  // A raiz do projeto é `apps/api` (e não esta pasta), para os caminhos abaixo valerem a partir de qualquer diretório.
  root: fileURLToPath(new URL('..', import.meta.url)),
  test: {
    name: 'api-integration',
    include: ['test/**/*.integration.test.ts'],
    globalSetup: ['./test/setup/global-setup.ts'],
    // Os testes esperam por condições observáveis; os prazos são só o limite de segurança.
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // Cada worker abre ligações ao mesmo PostgreSQL (`max_connections=300`); limita-se o paralelismo em máquinas grandes.
    maxWorkers: Math.min(8, availableParallelism()),
    // Corre depois dos unitários quando os dois projetos correm juntos (o Vitest exige-o, por terem `maxWorkers` diferentes).
    sequence: { groupOrder: 1 },
  },
});
