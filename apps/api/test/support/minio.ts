import { randomBytes } from 'node:crypto';
import { getContainerRuntimeClient, type ContainerRuntimeClient } from 'testcontainers';
import { afterAll, beforeAll, inject } from 'vitest';
import type { MinioInfo } from '../setup/context';

/** *Bucket* de teste no MinIO, com operações feitas pelo cliente `mc`. */
export interface TestBucket {
  /** Nome único do *bucket*. */
  readonly name: string;
  /** Ponto de acesso S3 do MinIO (para clientes S3, por exemplo `${endpoint}/${name}/chave`). */
  readonly endpoint: string;
  readonly accessKey: string;
  readonly secretKey: string;
  /** Região S3 (`us-east-1`) e estilo de endereçamento (`forcePathStyle: true`) para clientes S3. */
  readonly region: string;
  readonly forcePathStyle: boolean;
  /** Guarda um texto como objeto. */
  putText(key: string, text: string): Promise<void>;
  /** Lê um objeto como texto. */
  getText(key: string): Promise<string>;
  /** Chaves dos objetos (por ordem alfabética). */
  listKeys(): Promise<string[]>;
  /** Permite descarregar os objetos sem credenciais (`GET` anónimo no ponto de acesso). */
  allowAnonymousDownload(): Promise<void>;
  /** Remove o *bucket* e o seu conteúdo. Seguro de chamar mais de uma vez. */
  remove(): Promise<void>;
}

let runtimeClient: Promise<ContainerRuntimeClient> | undefined;

/** Executa um comando no contentor do cliente `mc`; falha se o código de saída não for 0. */
async function run(minio: MinioInfo, command: readonly string[]): Promise<string> {
  runtimeClient ??= getContainerRuntimeClient();
  const client = await runtimeClient;
  const container = client.container.getById(minio.clientContainerId);
  const result = await client.container.exec(container, [...command]);
  if (result.exitCode !== 0) {
    throw new Error(
      `${command.slice(0, 2).join(' ')} failed (exit ${String(result.exitCode)}): ${result.output}`,
    );
  }
  return result.stdout;
}

function mc(minio: MinioInfo, args: readonly string[]): Promise<string> {
  return run(minio, ['mc', ...args]);
}

/**
 * Cria um *bucket* com nome único no MinIO de testes.
 *
 * @param minio Ligação ao MinIO (por omissão, `inject('infrastructure').minio`).
 */
export async function createTestBucket(
  minio = inject('infrastructure').minio,
): Promise<TestBucket> {
  const name = `og-test-${randomBytes(6).toString('hex')}`;
  await mc(minio, ['mb', `local/${name}`]);
  let removed = false;
  return {
    name,
    endpoint: minio.endpoint,
    accessKey: minio.accessKey,
    secretKey: minio.secretKey,
    region: minio.region,
    forcePathStyle: minio.forcePathStyle,
    async putText(key, text) {
      // O texto e o destino passam como argumentos do shell (`$1`, `$2`), nunca interpolados no comando.
      await run(minio, [
        'sh',
        '-c',
        'printf %s "$1" | mc pipe "$2"',
        'sh',
        text,
        `local/${name}/${key}`,
      ]);
    },
    getText(key) {
      return mc(minio, ['cat', `local/${name}/${key}`]);
    },
    async listKeys() {
      const output = await mc(minio, ['ls', '--recursive', '--json', `local/${name}`]);
      return output
        .split('\n')
        .filter((line) => line.trim() !== '')
        .map((line) => (JSON.parse(line) as { key: string }).key)
        .sort();
    },
    async allowAnonymousDownload() {
      await mc(minio, ['anonymous', 'set', 'download', `local/${name}`]);
    },
    async remove() {
      if (removed) return;
      removed = true;
      await mc(minio, ['rb', '--force', `local/${name}`]);
    },
  };
}

/**
 * Regista os *hooks* que dão a cada suite um *bucket* próprio, removido no fim.
 *
 * @returns Função que devolve o *bucket* da suite (só pode ser chamada dentro dos testes).
 */
export function useTestBucket(): () => TestBucket {
  let current: TestBucket | undefined;
  beforeAll(async () => {
    current = await createTestBucket();
  });
  afterAll(async () => {
    const bucket = current;
    current = undefined;
    await bucket?.remove();
  });
  return () => {
    if (current === undefined) {
      throw new Error('The test bucket is only available inside tests and hooks.');
    }
    return current;
  };
}
