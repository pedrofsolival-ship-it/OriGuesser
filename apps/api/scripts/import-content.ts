// Uso: pnpm content:import <pasta> [--verificar]. Ver infra/content/README.md.
import path from 'node:path';
import { loadConfig } from '../src/config';
import { createDatabase } from '../src/db';
import { createS3Storage } from '../src/infra/storage';
import { importContent } from './content-import';

const args = process.argv.slice(2);
const dryRun = args.includes('--verificar');
const [folder, ...extra] = args.filter((arg) => arg !== '--verificar');
if (folder === undefined || extra.length > 0) {
  console.error('Uso: pnpm content:import <pasta> [--verificar]');
  process.exit(1);
}

const config = loadConfig();
const database = createDatabase({
  connectionString: config.databaseUrl,
  onError: (error) => {
    console.error(error.message);
  },
});
try {
  // O pnpm muda de pasta: os caminhos relativos referem-se àquela de onde se chamou o comando.
  const base = process.env['INIT_CWD'] ?? process.cwd();
  const report = await importContent(
    database.orm,
    createS3Storage(config.storage),
    path.resolve(base, folder),
    { dryRun },
  );
  console.log(dryRun ? 'Verificação concluída, nada foi gravado.' : 'Conteúdo carregado.');
  console.log(`Erro do alinhamento: ${report.residualErrorMeters.toFixed(2)} m`);
  console.table(report.photos);
  if (!dryRun) console.log(`Desafio: ${config.appOrigin}/desafios/${report.challengeId}/jogar`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await database.close();
}
