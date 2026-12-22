import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  ApiErrorBodySchema,
  ContentFolderSchema,
  ReadMapResponseSchema,
  type ContentDraft,
} from '@origuesser/shared';
import type { FastifyInstance } from 'fastify';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createContentTool } from '../../scripts/content-tool';

const HOST = '127.0.0.1:5174';
const EMPTY: ContentDraft = { map: {}, photos: [], challenge: {} };

describe('local tool to prepare content', () => {
  let root: string;
  let folder: string;
  let app: FastifyInstance;

  const start = () =>
    createContentTool({
      folder,
      displayPath: 'conteudo/centro',
      interfaceFolder: path.join(root, 'interface'),
    });
  const request = (
    method: 'GET' | 'POST' | 'PUT',
    url: string,
    payload?: object,
    headers: Record<string, string> = {},
  ) =>
    app.inject({
      method,
      url,
      headers: { host: HOST, origin: `http://${HOST}`, ...headers },
      ...(payload === undefined ? {} : { payload }),
    });

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'og-tool-'));
    folder = path.join(root, 'centro');
    await mkdir(folder);
    await mkdir(path.join(root, 'interface', 'assets'), { recursive: true });
    await writeFile(path.join(root, 'interface', 'tool.html'), '<!doctype html>');
    await writeFile(path.join(root, 'interface', 'assets', 'worker.mjs'), 'x');
    await writeFile(path.join(root, 'segredo.jpg'), 'segredo');
    const photo = sharp({ create: { width: 300, height: 200, channels: 3, background: '#fc6' } });
    const gps = {
      GPSLatitudeRef: 'N',
      GPSLatitude: '32/1 39/1 0/1',
      GPSLongitudeRef: 'W',
      GPSLongitude: '16/1 54/1 0/1',
    };
    await writeFile(
      path.join(folder, 'foto 10.JPG'),
      await photo.clone().withExif({ IFD3: gps }).jpeg().toBuffer(),
    );
    await writeFile(path.join(folder, 'foto 2.jpg'), await photo.clone().jpeg().toBuffer());
    await writeFile(path.join(folder, 'notas.txt'), 'x');
    await writeFile(path.join(folder, 'iphone.heic'), 'x');
    const fixtures = '../../src/modules/maps/importers/fixtures/';
    await copyFile(
      new URL(`${fixtures}madeira.tif`, import.meta.url),
      path.join(folder, 'mapa.tif'),
    );
    app = await start();
  });
  afterEach(async () => {
    await app.close();
    await rm(root, { recursive: true, force: true });
  });

  it('lists the useful files, in natural order, with the position of the photos', async () => {
    const response = await request('GET', '/tool/folder');
    const { path: shown, files, draft } = ContentFolderSchema.parse(response.json());
    expect(shown).toBe('conteudo/centro');
    expect(draft).toEqual(EMPTY);
    expect(files.map(({ name, kind }) => [name, kind])).toEqual([
      ['foto 2.jpg', 'photo'],
      ['foto 10.JPG', 'photo'],
      ['iphone.heic', 'heic'],
      ['mapa.tif', 'tiff'],
    ]);
    expect(files[0]?.position).toBeNull();
    expect(files[1]?.position?.lat).toBeCloseTo(32.65, 6);
  });

  it('saves an unfinished draft and reads it again', async () => {
    const draft: ContentDraft = {
      map: { name: 'Centro', georeference: { type: 'control_points', points: [] } },
      photos: [{ file: 'foto 2.jpg' }],
      challenge: {},
    };
    expect((await request('PUT', '/tool/content', draft)).statusCode).toBe(204);
    expect(await readdir(folder)).toHaveLength(6);
    expect(JSON.parse(await readFile(path.join(folder, 'conteudo.json'), 'utf8'))).toEqual(draft);
    const again = ContentFolderSchema.parse((await request('GET', '/tool/folder')).json());
    expect(again.draft).toEqual(draft);

    const wrong = await request('PUT', '/tool/content', { ...draft, extra: 1 });
    expect(wrong.statusCode).toBe(400);
  });

  it('refuses to start with a damaged file or a missing folder', async () => {
    await writeFile(path.join(folder, 'conteudo.json'), '{"map":{"scale":"x"}}');
    await expect(start()).rejects.toThrow(/conteudo\.json:\n.*scale/s);
    folder = path.join(root, 'nada');
    await expect(start()).rejects.toThrow(/ENOENT/);
  });

  it('reads a map and serves its image', async () => {
    const body = { image: 'mapa.tif', georeference: { type: 'geotiff' } };
    const map = ReadMapResponseSchema.parse((await request('POST', '/tool/map', body)).json());
    expect(map).toMatchObject({ width: 40, height: 30, points: { length: 4 } });
    const image = await request('GET', `/tool${map.imagePath}`);
    expect(image.headers['content-type']).toBe('image/webp');
    expect(await sharp(image.rawPayload).metadata()).toMatchObject({ width: 40, height: 30 });
  });

  it('shows a map that still has no control points and explains an incomplete world file', async () => {
    const points = { image: 'foto 2.jpg', georeference: { type: 'control_points', points: [] } };
    const response = await request('POST', '/tool/map', points);
    expect(ReadMapResponseSchema.parse(response.json())).toMatchObject({ width: 300, points: [] });

    const body = { image: 'mapa.tif', georeference: { type: 'world_file' } };
    const incomplete = await request('POST', '/tool/map', body);
    expect(ApiErrorBodySchema.parse(incomplete.json()).error.message).toMatch(/world file/);
  });

  it('serves the photos without metadata and previews the blur', async () => {
    const photo = await request('GET', `/tool/photos/${encodeURIComponent('foto 10.JPG')}`);
    expect(photo.headers['content-type']).toBe('image/webp');
    expect((await sharp(photo.rawPayload).metadata()).exif).toBeUndefined();

    const preview = await request('POST', '/tool/photos/foto%202.jpg/preview', {
      blur: [{ x: 0, y: 0, width: 0.5, height: 0.5 }],
    });
    expect(preview.headers['content-type']).toBe('image/webp');
    expect((await request('GET', '/tool/photos/iphone.heic')).statusCode).toBe(400);
  });

  it('never leaves the folder', async () => {
    for (const name of ['../segredo.jpg', '..%2Fsegredo.jpg', 'nada.jpg', 'notas.txt/..']) {
      const response = await request('GET', `/tool/photos/${encodeURIComponent(name)}`);
      expect(response.statusCode).toBe(404);
    }
    expect((await request('GET', '/../segredo.jpg')).statusCode).toBe(404);
    const map = { image: '../segredo.jpg', georeference: { type: 'control_points', points: [] } };
    expect((await request('POST', '/tool/map', map)).statusCode).toBe(400);
  });

  it('answers only to its own page', async () => {
    const evil = { host: 'evil.test' };
    expect((await request('GET', '/tool/folder', undefined, evil)).statusCode).toBe(403);
    const origin = { origin: 'https://evil.test' };
    expect((await request('PUT', '/tool/content', EMPTY, origin)).statusCode).toBe(403);
    expect(await readdir(folder)).not.toContain('conteudo.json');
  });

  it('serves the compiled interface', async () => {
    const page = await request('GET', '/');
    expect(page.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(page.headers['content-security-policy']).toContain('https://tile.openstreetmap.org');
    const worker = await request('GET', '/assets/worker.mjs');
    expect(worker.headers['content-type']).toBe('text/javascript; charset=utf-8');
  });
});
