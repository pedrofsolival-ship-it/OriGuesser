import { AwsClient } from 'aws4fetch';
import type { AppConfig } from '../config';

/** Objeto lido do armazenamento. */
export interface StoredObject {
  readonly body: ReadableStream<Uint8Array>;
  readonly contentType: string;
  /** Tamanho em bytes, se for conhecido. */
  readonly size: number | undefined;
}

/** Armazenamento de ficheiros. Os módulos dependem desta interface e não do fornecedor. */
export interface ObjectStorage {
  /** Abre um objeto; falha se ele não existir. */
  get(key: string): Promise<StoredObject>;
  /** Guarda um objeto, substituindo o que existir com a mesma chave. */
  put(key: string, body: Uint8Array<ArrayBuffer>, contentType: string): Promise<void>;
  /** Apaga um objeto; sem efeito se ele não existir. */
  delete(key: string): Promise<void>;
}

const TIMEOUT_MS = 10_000;

/** Cria o acesso a um armazenamento compatível com S3, com o *bucket* no caminho do endereço. */
export function createS3Storage(config: AppConfig['storage']): ObjectStorage {
  const client = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    region: config.region,
    service: 's3',
    retries: 1,
  });
  const base = `${config.endpoint.replace(/\/+$/, '')}/${config.bucket}/`;
  const request = async (key: string, init: RequestInit): Promise<Response> => {
    const response = await client.fetch(base + key.split('/').map(encodeURIComponent).join('/'), {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return response;
    await response.body?.cancel();
    throw new Error(`Object storage answered ${String(response.status)}.`);
  };
  return {
    async get(key) {
      const { body, headers } = await request(key, { method: 'GET' });
      if (body === null) throw new Error('Object storage answered without a body.');
      const size = headers.get('content-length');
      return {
        body,
        contentType: headers.get('content-type') ?? 'application/octet-stream',
        size: size === null ? undefined : Number(size),
      };
    },
    async put(key, body, contentType) {
      const response = await request(key, {
        method: 'PUT',
        body,
        headers: { 'content-type': contentType },
      });
      await response.body?.cancel();
    },
    async delete(key) {
      const response = await request(key, { method: 'DELETE' });
      await response.body?.cancel();
    },
  };
}
