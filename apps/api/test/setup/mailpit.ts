import { GenericContainer, Wait } from 'testcontainers';
import type { MailpitInfo } from './context';

/** Dados do Mailpit arrancado e forma de o parar. */
export interface StartedMailpit {
  readonly info: MailpitInfo;
  stop(): Promise<void>;
}

const SMTP_PORT = 1025;
const HTTP_PORT = 8025;

/** Arranca o Mailpit: servidor SMTP de testes, com as mensagens recebidas disponíveis por HTTP. */
export async function startMailpit(image: string): Promise<StartedMailpit> {
  const container = await new GenericContainer(image)
    .withExposedPorts(SMTP_PORT, HTTP_PORT)
    .withWaitStrategy(Wait.forHttp('/readyz', HTTP_PORT))
    .start();
  const host = container.getHost();
  return {
    info: {
      smtpUrl: `smtp://${host}:${String(container.getMappedPort(SMTP_PORT))}`,
      apiUrl: `http://${host}:${String(container.getMappedPort(HTTP_PORT))}/api/v1`,
    },
    async stop() {
      await container.stop({ timeout: 2_000, remove: true, removeVolumes: true });
    },
  };
}
