// Uso: pnpm content:prepare <pasta>. Ver infra/content/README.md.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContentTool } from './content-tool';

const PORT = 5174;

const [folder, ...extra] = process.argv.slice(2);
if (folder === undefined || extra.length > 0) {
  console.error('Uso: pnpm content:prepare <pasta>');
  process.exit(1);
}

try {
  // O pnpm muda de pasta: os caminhos relativos referem-se àquela de onde se chamou o comando.
  const app = await createContentTool({
    folder: path.resolve(process.env['INIT_CWD'] ?? process.cwd(), folder),
    displayPath: folder,
    interfaceFolder: fileURLToPath(new URL('../../web/dist-tool', import.meta.url)),
  });
  const address = await app.listen({ host: '127.0.0.1', port: PORT });
  console.log(`Abrir no navegador: ${address}`);
  console.log('Para terminar: Ctrl+C');
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      void app.close();
    });
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
