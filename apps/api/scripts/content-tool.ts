import { randomUUID } from 'node:crypto';
import { readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  BlurRegionsSchema,
  ContentDraftSchema,
  ContentFolderSchema,
  ReadMapRequestSchema,
  ReadMapResponseSchema,
  type Content,
  type ContentDraft,
  type ContentFile,
  type ReadMapRequest,
} from '@origuesser/shared';
import Fastify, { type FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ApiHttpError } from '../src/errors';
import { createMapDerivative } from '../src/modules/maps/derivative';
import { createPhotoDerivative } from '../src/modules/photos/derivative';
import { readPhotoMetadata } from '../src/modules/photos/exif';
import { registerErrorHandling } from '../src/plugins/error-handling';
import { registerZodValidation, type ZodTypeProvider } from '../src/plugins/zod';
import { readMap, type Read } from './content-import';

/** Nome do ficheiro que descreve o conteúdo da pasta. */
export const CONTENT_FILE = 'conteudo.json';

const KINDS: Readonly<Record<string, ContentFile['kind']>> = {
  '.jpg': 'photo',
  '.jpeg': 'photo',
  '.png': 'photo',
  '.tif': 'tiff',
  '.tiff': 'tiff',
  '.kmz': 'kmz',
  '.pgw': 'world_file',
  '.jgw': 'world_file',
  '.tfw': 'world_file',
  '.heic': 'heic',
  '.heif': 'heic',
};

const MIME_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
};

/** Só se carregam imagens desta página e os mosaicos do OpenStreetMap. */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://tile.openstreetmap.org",
  "connect-src 'self' blob: https://tile.openstreetmap.org",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
].join('; ');

/** Número de fotografias já reduzidas guardadas em memória. */
const PHOTO_CACHE_SIZE = 40;

const NameParamsSchema = z.strictObject({ name: z.string().min(1) });

/** Mensagem de um erro de leitura, para mostrar a quem prepara a pasta. */
const invalid = (error: unknown) =>
  new ApiHttpError(
    'validation_error',
    error instanceof Error ? error.message : 'The file could not be read.',
  );

/** Um mapa em preparação pode ainda não ter tudo o que a leitura exige. */
function toReadable({
  image,
  georeference,
}: ReadMapRequest): Pick<Content['map'], 'image' | 'georeference'> {
  if (georeference.type !== 'world_file') return { image, georeference };
  const { file, epsg } = georeference;
  if (file === undefined || epsg === undefined) {
    throw new ApiHttpError('validation_error', 'Choose the world file and its coordinate system.');
  }
  return { image, georeference: { type: 'world_file', file, epsg } };
}

async function readDraft(folder: string): Promise<ContentDraft> {
  let text: string;
  try {
    text = await readFile(path.join(folder, CONTENT_FILE), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return { map: {}, photos: [], challenge: {} };
  }
  const parsed = ContentDraftSchema.safeParse(JSON.parse(text));
  if (!parsed.success) throw new Error(`${CONTENT_FILE}:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/** Ficheiros da interface compilada, por caminho relativo. */
async function readInterface(folder: string): Promise<Map<string, Buffer>> {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile());
  return new Map(
    await Promise.all(
      files.map(async (entry): Promise<[string, Buffer]> => {
        const file = path.join(entry.parentPath, entry.name);
        return [path.relative(folder, file).replaceAll(path.sep, '/'), await readFile(file)];
      }),
    ),
  );
}

/** Opções de {@link createContentTool}. */
export interface ContentToolOptions {
  /** Pasta com o mapa e as fotografias. */
  readonly folder: string;
  /** Caminho da pasta a mostrar, tal como a pessoa o escreveu. */
  readonly displayPath: string;
  /** Pasta com a interface compilada (`apps/web/dist-tool`). */
  readonly interfaceFolder: string;
}

/**
 * Servidor local da preparação de conteúdo: mostra os ficheiros de uma pasta e grava o `conteudo.json`. Só lê ficheiros
 * que estejam diretamente nessa pasta e só escreve esse.
 *
 * Destina-se a escutar em `127.0.0.1`. Verifica os cabeçalhos `Host` e `Origin`, para que nenhuma página aberta no mesmo
 * navegador consiga ler a pasta nem escrever nela.
 */
export async function createContentTool(options: ContentToolOptions): Promise<FastifyInstance> {
  const { folder } = options;
  // Falha já, com uma mensagem clara, se a pasta não existir ou o ficheiro estiver estragado.
  await Promise.all([readdir(folder), readDraft(folder)]);
  const pages = await readInterface(options.interfaceFolder);

  const read: Read = async (name) => {
    // O nome tem de ser o de um ficheiro da pasta: um caminho nunca coincide.
    const entries = await readdir(folder, { withFileTypes: true });
    if (!entries.some((entry) => entry.isFile() && entry.name === name)) {
      throw new ApiHttpError('not_found', `${name}: file not found in the folder.`);
    }
    return new Uint8Array(await readFile(path.join(folder, name)));
  };

  const app = Fastify().withTypeProvider<ZodTypeProvider>();
  registerErrorHandling(app);
  registerZodValidation(app);
  app.addHook('onRequest', (request, reply, done) => {
    const { host, origin } = request.headers;
    const local = /^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(host ?? '');
    const sameOrigin = request.method === 'GET' || origin === `http://${host ?? ''}`;
    void reply.header('cache-control', 'no-store').header('x-content-type-options', 'nosniff');
    done(local && sameOrigin ? undefined : new ApiHttpError('forbidden', 'Local access only.'));
  });

  app.get('/tool/folder', { schema: { response: { 200: ContentFolderSchema } } }, async () => {
    const entries = await readdir(folder, { withFileTypes: true });
    const files = await Promise.all(
      entries
        .filter((entry) => entry.isFile())
        .flatMap(({ name }) => {
          const kind = KINDS[path.extname(name).toLowerCase()];
          return kind === undefined ? [] : [{ name, kind }];
        })
        .map(async ({ name, kind }): Promise<ContentFile> => {
          const position =
            kind === 'photo' ? (await readPhotoMetadata(await read(name))).position : null;
          return { name, kind, position };
        }),
    );
    files.sort((a, b) => a.name.localeCompare(b.name, 'pt', { numeric: true }));
    return { path: options.displayPath, files, draft: await readDraft(folder) };
  });

  app.put(
    '/tool/content',
    { schema: { body: ContentDraftSchema, response: { 204: z.null() } } },
    async (request, reply) => {
      const target = path.join(folder, CONTENT_FILE);
      const temporary = `${target}.${randomUUID()}.tmp`;
      // Escreve ao lado e troca: uma falha a meio não estraga o ficheiro existente.
      await writeFile(temporary, `${JSON.stringify(request.body, null, 2)}\n`);
      await rename(temporary, target);
      return reply.status(204).send(null);
    },
  );

  let map: { readonly id: string; readonly file: Uint8Array } | undefined;
  app.post(
    '/tool/map',
    { schema: { body: ReadMapRequestSchema, response: { 200: ReadMapResponseSchema } } },
    async (request) => {
      const readable = toReadable(request.body);
      try {
        const { image, points } = await readMap(readable, read);
        const { file, widthPx, heightPx } = await createMapDerivative(image);
        map = { id: randomUUID(), file };
        return {
          imagePath: `/map/${map.id}`,
          width: widthPx,
          height: heightPx,
          points: [...points],
        };
      } catch (error) {
        throw invalid(error);
      }
    },
  );
  app.get('/tool/map/:name', { schema: { params: NameParamsSchema } }, async (request, reply) => {
    if (map?.id !== request.params.name) throw new ApiHttpError('not_found', 'Map not found.');
    return reply.type('image/webp').send(Buffer.from(map.file));
  });

  const photos = new Map<string, Uint8Array>();
  app.get(
    '/tool/photos/:name',
    { schema: { params: NameParamsSchema } },
    async (request, reply) => {
      const { name } = request.params;
      let file = photos.get(name);
      if (file === undefined) {
        const original = await read(name);
        try {
          ({ file } = await createPhotoDerivative(original, []));
        } catch (error) {
          throw invalid(error);
        }
        const [oldest] = photos.keys();
        if (photos.size >= PHOTO_CACHE_SIZE && oldest !== undefined) photos.delete(oldest);
        photos.set(name, file);
      }
      return reply.type('image/webp').send(Buffer.from(file));
    },
  );
  app.post(
    '/tool/photos/:name/preview',
    { schema: { params: NameParamsSchema, body: z.strictObject({ blur: BlurRegionsSchema }) } },
    async (request, reply) => {
      const original = await read(request.params.name);
      const { file } = await createPhotoDerivative(original, request.body.blur);
      return reply.type('image/webp').send(Buffer.from(file));
    },
  );

  app.get('/*', async (request, reply) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const name = pathname === '/' ? 'tool.html' : pathname.slice(1);
    const page = pages.get(name);
    if (page === undefined) throw new ApiHttpError('not_found', 'Page not found.');
    return reply
      .header('content-security-policy', CONTENT_SECURITY_POLICY)
      .type(MIME_TYPES[path.extname(name)] ?? 'application/octet-stream')
      .send(page);
  });

  return app;
}
