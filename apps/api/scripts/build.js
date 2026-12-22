// Empacota a API com esbuild para apps/api/dist.
//
// - Formato ESM: o projeto é ESM ("type": "module"), tal como o @origuesser/shared; o Node 22 e o
//   Node 26 executam ESM sem opções e o código usa importação dinâmica (plugins só de desenvolvimento).
// - Alvo node22: sintaxe aceite pelo Node 22 LTS e, por compatibilidade para a frente, pelo Node 26.
// - O @origuesser/shared exporta TypeScript (.ts) e o Node não o executa a partir de node_modules,
//   por isso é incorporado no pacote (e por isso é uma devDependency da API). As restantes dependências (fastify, pg, drizzle-orm, zod...)
//   ficam externas e são instaladas com a API; o zod importado pelo código do shared resolve para
//   o zod da API, por isso a versão exata tem de ser a mesma nos dois pacotes.
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const externalPackages = Object.keys({
  ...packageJson.dependencies,
  ...packageJson.devDependencies,
}).filter((name) => name !== '@origuesser/shared');

await build({
  // O servidor e os comandos de administração que se executam no contentor de produção.
  entryPoints: [
    'src/server.ts',
    'scripts/migrate.ts',
    'scripts/db-seed.ts',
    'scripts/import-content.ts',
  ],
  outdir: 'dist',
  entryNames: '[name]',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: true,
  external: externalPackages,
  logLevel: 'info',
});
