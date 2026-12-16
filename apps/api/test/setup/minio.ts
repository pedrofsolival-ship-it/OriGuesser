import { randomBytes } from 'node:crypto';
import { MinioContainer } from '@testcontainers/minio';
import { GenericContainer, Network, type StartedTestContainer } from 'testcontainers';
import type { MinioInfo } from './context';

/** Dados do MinIO arrancado e forma de o parar. */
export interface StartedMinio {
  readonly info: MinioInfo;
  stop(): Promise<void>;
}

/** Nome do MinIO na rede interna do Docker (o `mc` liga-se por aqui). */
const MINIO_ALIAS = 'minio';
const MINIO_INTERNAL_PORT = 9000;

/**
 * Arranca o MinIO (imagem Chainguard) e um contentor com o cliente `mc` na mesma rede.
 *
 * Não há SDK de S3 nas dependências (a escolha do cliente S3 é da tarefa FOT): os testes criam
 * *buckets* e objetos com o `mc`, executado dentro do contentor do cliente (`docker exec`).
 * O contentor do cliente fica em repouso (`tail -f /dev/null`); a prontidão do MinIO vem do
 * health check HTTP do módulo (`/minio/health/live`), sem esperas fixas.
 *
 * @param image Imagem do MinIO.
 * @param clientImage Imagem do cliente `mc` (com shell).
 */
export async function startMinio(image: string, clientImage: string): Promise<StartedMinio> {
  const accessKey = `og${randomBytes(6).toString('hex')}`;
  const secretKey = randomBytes(18).toString('hex');
  const network = await new Network().start();
  const started: StartedTestContainer[] = [];

  const stopAll = async (): Promise<void> => {
    await Promise.allSettled(
      started.map((container) =>
        container.stop({ timeout: 2_000, remove: true, removeVolumes: true }),
      ),
    );
    await network.stop();
  };

  try {
    const minio = await new MinioContainer(image)
      .withUsername(accessKey)
      .withPassword(secretKey)
      .withNetwork(network)
      .withNetworkAliases(MINIO_ALIAS)
      .start();
    started.push(minio);

    const client = await new GenericContainer(clientImage)
      .withNetwork(network)
      .withEntrypoint(['/bin/sh', '-c'])
      .withCommand(['tail -f /dev/null'])
      .withEnvironment({
        // O alias `local` do `mc` configurado por variável: `http://chave:segredo@anfitrião:porta`.
        MC_HOST_local: `http://${accessKey}:${secretKey}@${MINIO_ALIAS}:${String(MINIO_INTERNAL_PORT)}`,
      })
      .start();
    started.push(client);

    return {
      info: {
        endpoint: minio.getConnectionUrl(),
        accessKey,
        secretKey,
        region: 'us-east-1',
        forcePathStyle: true,
        clientContainerId: client.getId(),
      },
      stop: stopAll,
    };
  } catch (error) {
    await stopAll();
    throw error;
  }
}
