import { randomUUID } from 'node:crypto';
import { mkdir, open, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { AwsClient } from 'aws4fetch';
import type { StorageConfig } from '../config';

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
export function createS3Storage(
  config: Omit<Extract<StorageConfig, { type: 's3' }>, 'type'>,
): ObjectStorage {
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

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.tif': 'image/tiff',
};

/**
 * Cria o armazenamento numa pasta deste servidor. Chega para uma instalação com um só servidor (P22) e dispensa outro
 * serviço. O tipo do conteúdo deduz-se da extensão da chave, que é sempre escolhida por nós.
 */
export function createFolderStorage(folder: string): ObjectStorage {
  const root = path.resolve(folder);
  const locate = (key: string): string => {
    const valid = key.split('/').every((part) => /^[a-z0-9][a-z0-9._-]*$/i.test(part));
    if (!valid) throw new Error('Invalid object key.');
    return path.join(root, key);
  };
  return {
    async get(key) {
      const file = await open(locate(key), 'r');
      try {
        const { size } = await file.stat();
        // O descritor fecha-se quando a leitura termina ou é abandonada.
        const body = Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array>;
        const contentType = CONTENT_TYPES[path.extname(key)] ?? 'application/octet-stream';
        return { body, contentType, size };
      } catch (error) {
        await file.close();
        throw error;
      }
    },
    async put(key, body) {
      const target = locate(key);
      await mkdir(path.dirname(target), { recursive: true });
      // Escreve ao lado e troca: ninguém chega a ler um ficheiro incompleto.
      const temporary = `${target}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, body, { flag: 'wx' });
        await rename(temporary, target);
      } catch (error) {
        await rm(temporary, { force: true });
        throw error;
      }
    },
    async delete(key) {
      await rm(locate(key), { force: true });
    },
  };
}

/** Cria o armazenamento indicado na configuração. */
export function createStorage(config: StorageConfig): ObjectStorage {
  return config.type === 'folder' ? createFolderStorage(config.path) : createS3Storage(config);
}
