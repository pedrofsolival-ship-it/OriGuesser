import { buildApp } from './app';
import { shutdown } from './shutdown';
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
      void shutdown(app, config.shutdownTimeoutMs).then((code) => {
        process.exitCode = code;
      });
    });
  }

  try {
    await app.listen({ host: config.host, port: config.port });
  } catch (error) {
    app.log.fatal({ err: error }, 'failed to start');
    await shutdown(app, config.shutdownTimeoutMs);
    process.exitCode = 1;
  }
}

await main();
