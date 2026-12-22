import {
  ContentFolderSchema,
  ReadMapResponseSchema,
  type BlurRegion,
  type ContentDraft,
  type ContentFolder,
  type ReadMapRequest,
  type ReadMapResponse,
} from '@origuesser/shared';
import { z } from 'zod';
import { createApiClient } from '../../lib/api';

/** Mapa lido, com o endereço da imagem pronto a usar. */
export type LoadedMap = Omit<ReadMapResponse, 'imagePath'> & { readonly url: string };

/** Operações do servidor local (`pnpm content:prepare`). */
export interface ToolClient {
  readFolder(): Promise<ContentFolder>;
  save(draft: ContentDraft): Promise<void>;
  readMap(request: ReadMapRequest): Promise<LoadedMap>;
  photoUrl(name: string): string;
  /** Imagem com as zonas já desfocadas, tal como seria publicada. */
  previewPhoto(name: string, blur: readonly BlurRegion[]): Promise<Blob>;
}

/** Cria o cliente do servidor local. */
export function createToolClient(doFetch: typeof fetch = (...args) => fetch(...args)): ToolClient {
  const api = createApiClient({ baseUrl: '/tool', fetch: doFetch });
  const photoPath = (name: string) => `/photos/${encodeURIComponent(name)}`;
  return {
    readFolder: () => api.get('/folder', ContentFolderSchema),
    async save(draft) {
      await api.request({ method: 'PUT', path: '/content', schema: z.undefined(), body: draft });
    },
    async readMap(request) {
      const { imagePath, ...map } = await api.post('/map', ReadMapResponseSchema, request);
      return { ...map, url: api.url(imagePath) };
    },
    photoUrl: (name) => api.url(photoPath(name)),
    async previewPhoto(name, blur) {
      const response = await doFetch(api.url(`${photoPath(name)}/preview`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blur }),
      });
      if (!response.ok) throw new Error(`Preview failed (${String(response.status)}).`);
      return response.blob();
    },
  };
}
