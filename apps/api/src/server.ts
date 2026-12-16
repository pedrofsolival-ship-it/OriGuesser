import { buildApp } from './app';
import { ConfigError, loadConfig, type AppConfig } from './config';

/** Sinais que provocam um encerramento ordenado (o Docker envia `SIGTERM`). */
const SHUTDOWN_SIGNALS = ['SIGINT', 'SIGTERM'] as const;

function readConfig(): AppConfig | undefined {
  try {
    return loadConfig();
  } catch (error) {
    if (error instanceof ConfigError) {
      // Mensagem clara para quem opera; lista variáveis e motivos, nunca valores.
      process.stderr.write(`${error.message}\n`);
      return undefined;
    }
    throw error;
  }
}

async function main(): Promise<void> {
  const config = readConfig();
  if (!config) {
    process.exitCode = 1;
    return;
  }

  const app = await buildApp({ config });

  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, () => {
      app.log.info({ signal }, 'shutting down');
      app.close().then(
        () => {
          process.exitCode = 0;
        },
        (error: unknown) => {
          app.log.error({ err: error }, 'error while shutting down');
          process.exitCode = 1;
        },
      );
    });
  }

  try {
    await app.listen({ host: config.host, port: config.port });
  } catch (error) {
    app.log.fatal({ err: error }, 'failed to start');
    await app.close();
    process.exitCode = 1;
  }
}

await main();
