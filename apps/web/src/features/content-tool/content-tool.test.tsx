import {
  ContentSchema,
  EARTH_MEAN_RADIUS_METERS,
  type ContentDraft,
  type ContentFolder,
  type LatLng,
} from '@origuesser/shared';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider, LOCALES } from '../../lib/i18n';
import type { PointMapProps } from '../map';
import { createSheet } from './align-editor';
import { moveRegion, resizeRegion } from './blur-editor';
import { quotePath } from './challenge-step';
import { ContentTool } from './content-tool';
import { placeMap } from './draft';
import { toolMessages } from './messages';
import { createToolClient, type ToolClient } from './tool-client';

/** Último `onPick` de cada mapa: o jsdom não tem WebGL, e o mapa verdadeiro é verificado no navegador. */
const picks = new Map<string, PointMapProps['onPick']>();
vi.mock('../map', () => ({
  PointMap: ({ label, points, image, onPick }: PointMapProps) => {
    picks.set(label, onPick);
    return (
      <div data-testid={label} data-image={image !== undefined}>
        {points.map((point) => point.label).join(' ')}
      </div>
    );
  },
}));

const SIZE = { width: 1000, height: 800 };
const DEGREE = (EARTH_MEAN_RADIUS_METERS * Math.PI) / 180;
/** Terreno com 1 m por píxel, com o canto superior esquerdo em (32,65; -16,91). */
const ground = (x: number, y: number): LatLng => ({
  lat: 32.65 - y / DEGREE,
  lng: -16.91 + x / (DEGREE * Math.cos((32.65 * Math.PI) / 180)),
});

const FOLDER: ContentFolder = {
  path: 'conteudo/centro',
  files: [
    { name: 'mapa.png', kind: 'photo', position: null },
    { name: 'com-gps.jpg', kind: 'photo', position: ground(500, 400) },
    { name: 'sem-gps.jpg', kind: 'photo', position: null },
    { name: 'iphone.heic', kind: 'heic', position: null },
  ],
  draft: { map: {}, photos: [], challenge: {} },
};

function renderTool(folder: Partial<ContentFolder> = {}) {
  const client = {
    readFolder: vi.fn<ToolClient['readFolder']>(() => Promise.resolve({ ...FOLDER, ...folder })),
    save: vi.fn<ToolClient['save']>(() => Promise.resolve()),
    readMap: vi.fn<ToolClient['readMap']>(() =>
      Promise.resolve({ ...SIZE, url: 'mapa.webp', points: [] }),
    ),
    photoUrl: (name: string) => `/fotos/${name}`,
    previewPhoto: vi.fn<ToolClient['previewPhoto']>(() => Promise.resolve(new Blob(['x']))),
  };
  render(
    <I18nProvider>
      <ContentTool client={client} />
    </I18nProvider>,
  );
  return client;
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const type = (label: string | RegExp, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};
const pick = (map: string, point: LatLng) => {
  const onPick = picks.get(map);
  if (onPick === undefined) throw new Error(`Missing map: ${map}`);
  act(() => {
    onPick(point);
  });
};
const listOf = (name: string) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((item) => item.textContent);

const PLACED: ContentDraft = {
  map: {
    name: 'Centro',
    scale: 4000,
    attribution: 'Clube X',
    image: 'mapa.png',
    georeference: {
      type: 'control_points',
      points: [
        [0, 0],
        [1000, 0],
        [1000, 800],
        [0, 800],
      ].map(([x = 0, y = 0]) => ({ pixel: { x, y }, latLng: ground(x, y) })),
    },
  },
  photos: [],
  challenge: {},
};

beforeEach(() => {
  picks.clear();
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
});

describe('<ContentTool />', () => {
  it('aligns a map with pairs of points, in any order, and corrects a wrong one', async () => {
    renderTool();
    fireEvent.change(await screen.findByLabelText('Ficheiro do mapa'), {
      target: { value: 'mapa.png' },
    });
    await screen.findByTestId('Mapa de orientação');
    const { toSheet } = createSheet(SIZE);
    const mark = (x: number, y: number, latLng = ground(x, y)) => {
      pick('Mapa de orientação', toSheet({ x, y }));
      pick('Mapa de ruas', latLng);
    };

    pick('Mapa de ruas', ground(100, 100));
    expect(screen.getByText('Falta marcar o ponto 1 no mapa de orientação.')).toBeInTheDocument();
    pick('Mapa de orientação', toSheet({ x: 100, y: 100 }));
    mark(900, 100);
    expect(screen.getByText('Pontos em falta para posicionar o mapa: 1.')).toBeInTheDocument();
    expect(screen.getByTestId('Mapa de ruas')).toHaveAttribute('data-image', 'false');
    mark(900, 700);
    expect(screen.getByText(/Com três pontos, o erro é sempre zero/)).toBeInTheDocument();
    expect(screen.getByTestId('Mapa de ruas')).toHaveAttribute('data-image', 'true');

    // Quarto ponto 60 m ao lado.
    mark(100, 700, ground(160, 700));
    expect(screen.getByRole('alert')).toHaveTextContent('O erro é demasiado grande');
    fireEvent.click(button('Corrigir o ponto 4'));
    pick('Mapa de ruas', ground(100, 700));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Erro do alinhamento: 0.0 m.')).toBeInTheDocument();
    expect(listOf('Pontos de controlo')).toHaveLength(4);
    fireEvent.click(button('Apagar o ponto 1'));
    expect(listOf('Pontos de controlo')).toHaveLength(3);
  });

  it('prepares the photos and the challenge, saves and shows how to load them', async () => {
    const client = renderTool({ draft: PLACED });
    await screen.findByTestId('Mapa de ruas');
    fireEvent.click(button('2. Fotografias'));
    expect(screen.getByText(/converter para JPEG: iphone\.heic/)).toBeInTheDocument();

    fireEvent.click(button(/com-gps\.jpg/));
    fireEvent.click(screen.getByLabelText('Usar esta fotografia'));
    expect(button(/com-gps\.jpg/)).toHaveTextContent('Por verificar');
    expect(screen.getByText(/Posição do GPS da fotografia/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Procurei rostos e matrículas/));
    expect(button(/com-gps\.jpg/)).toHaveTextContent('Pronta');
    pick('Local da fotografia', ground(530, 400));
    expect(screen.getByText(/a 30 m do GPS/)).toBeInTheDocument();
    fireEvent.click(button('Voltar à posição do GPS'));
    expect(screen.getByText(/Posição do GPS da fotografia/)).toBeInTheDocument();

    fireEvent.click(button(/sem-gps\.jpg/));
    fireEvent.click(screen.getByLabelText('Usar esta fotografia'));
    expect(button(/sem-gps\.jpg/)).toHaveTextContent('Sem posição');
    pick('Local da fotografia', ground(1100, 400));
    expect(button(/sem-gps\.jpg/)).toHaveTextContent('Fora do mapa');

    fireEvent.click(button('3. Desafio'));
    type(/Número de rondas/, '5');
    expect(listOf('O que falta')).toEqual([
      'Corrigir o local de sem-gps.jpg, que está fora do mapa.',
      'Procurar rostos e matrículas em sem-gps.jpg.',
      'Dar um título ao desafio.',
      'Reduzir o número de rondas ao de fotografias escolhidas: 2.',
    ]);

    fireEvent.click(button('2. Fotografias'));
    fireEvent.click(button(/sem-gps\.jpg/));
    pick('Local da fotografia', ground(200, 200));
    fireEvent.click(button('Juntar zona'));
    fireEvent.click(button('3. Desafio'));
    type('Título do desafio', 'Centro');
    type(/Número de rondas/, '2');
    expect(screen.getByText('pnpm content:import conteudo/centro')).toBeInTheDocument();

    fireEvent.click(button('Guardar'));
    expect(await screen.findByText('Guardado em conteudo.json.')).toBeInTheDocument();
    expect(button('Guardar')).toBeDisabled();
    const saved = JSON.parse(JSON.stringify(client.save.mock.calls[0]?.[0])) as unknown;
    const content = ContentSchema.parse(saved);
    expect(content.photos.map(({ blur }) => blur.length)).toEqual([0, 1]);
    expect(content.photos[0]).not.toHaveProperty('position');
  });

  it('edits the areas with the keyboard and shows the result', async () => {
    const client = renderTool({ draft: { ...PLACED, photos: [{ file: 'com-gps.jpg' }] } });
    await screen.findByTestId('Mapa de ruas');
    fireEvent.click(button('2. Fotografias'));
    fireEvent.click(button('Juntar zona'));
    expect(screen.getByLabelText(/Procurei rostos e matrículas/)).toBeChecked();
    fireEvent.keyDown(screen.getByRole('group', { name: 'Zona 1' }), { key: 'ArrowRight' });
    fireEvent.keyDown(screen.getByRole('group', { name: 'Zona 1' }), {
      key: 'ArrowDown',
      shiftKey: true,
    });
    fireEvent.click(button('Ver resultado'));
    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'Fotografia com-gps.jpg' })).toHaveAttribute(
        'src',
        'blob:preview',
      );
    });
    const [region] = client.previewPhoto.mock.calls[0]?.[1] ?? [];
    expect(region?.x).toBeCloseTo(0.41);
    expect(region?.height).toBeCloseTo(0.21);

    fireEvent.click(button('Voltar à edição'));
    fireEvent.keyDown(screen.getByRole('group', { name: 'Zona 1' }), { key: 'Delete' });
    expect(screen.queryByRole('group', { name: 'Zona 1' })).not.toBeInTheDocument();
  });

  it('explains a map that cannot be read', async () => {
    const file = { name: 'mapa.tif', kind: 'tiff' as const, position: null };
    const doFetch = vi.fn<typeof fetch>((url) =>
      Promise.resolve(
        (url as string) === '/tool/folder'
          ? Response.json({ ...FOLDER, files: [file] })
          : Response.json(
              { error: { code: 'validation_error', message: 'mapa.tif: no georeferencing' } },
              { status: 400 },
            ),
      ),
    );
    render(<ContentTool client={createToolClient(doFetch)} />);
    fireEvent.change(await screen.findByLabelText('Ficheiro do mapa'), {
      target: { value: 'mapa.tif' },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível ler o mapa: mapa.tif: no georeferencing',
    );
  });

  it('keeps the changes when saving fails', async () => {
    const client = renderTool();
    client.save.mockRejectedValueOnce(new Error('offline'));
    await screen.findByLabelText('Ficheiro do mapa');
    type('Nome do mapa', 'Centro');
    fireEvent.click(button('Guardar'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível guardar.');
    expect(screen.getByLabelText('Nome do mapa')).toHaveValue('Centro');
    expect(button('Guardar')).toBeEnabled();
  });

  it('says when the folder cannot be read', async () => {
    const doFetch = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('offline')));
    render(<ContentTool client={createToolClient(doFetch)} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível ler a pasta.');
  });
});

describe('helpers', () => {
  it('converts between the image and the sheet where it is shown', () => {
    const { toSheet, toPixel } = createSheet(SIZE);
    const back = toPixel(toSheet({ x: 123.4, y: 567.8 }));
    expect(back.x).toBeCloseTo(123.4, 6);
    expect(back.y).toBeCloseTo(567.8, 6);
    // Um toque fora da imagem fica na borda.
    expect(toPixel({ lat: 1, lng: 1 })).toEqual({ x: 1000, y: 0 });
  });

  it('says why a map cannot be placed', () => {
    const line = [0, 1, 2].map((n) => ({ pixel: { x: n, y: n }, latLng: ground(n, n) }));
    expect(placeMap(SIZE, [])).toBe('too_few_points');
    expect(placeMap(SIZE, line)).toBe('collinear_points');
  });

  it('keeps the areas inside the photo', () => {
    const region = { x: 0.7, y: 0.1, width: 0.2, height: 0.2 };
    expect(moveRegion(region, 0.5, -0.5)).toMatchObject({ x: 0.8, y: 0 });
    expect(resizeRegion(region, 0.5, -0.5).width).toBeCloseTo(0.3);
    expect(resizeRegion(region, 0.5, -0.5).height).toBeCloseTo(0.01);
  });

  it('quotes a folder with spaces', () => {
    expect(quotePath('conteudo/centro')).toBe('conteudo/centro');
    expect(quotePath("os meus/d'água")).toBe("'os meus/d'\\''água'");
  });

  it('has the same markers in every language', () => {
    const markers = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort();
    for (const locale of LOCALES) {
      for (const [key, message] of Object.entries(toolMessages[locale])) {
        const reference = toolMessages['pt-PT'][key as keyof (typeof toolMessages)['pt-PT']];
        expect(message, key).not.toBe('');
        expect(markers(message), key).toEqual(markers(reference));
      }
    }
  });
});
