import type { LatLng } from '@origuesser/shared';
import { LngLatBounds, Map as MapLibreMap, Marker, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../components/button';
import { Icon } from '../../components/icon';
import { useTranslation } from '../../lib/i18n';
import { GuessMark, TargetMark } from './marks';
import styles from './orienteering-map-view.module.css';

setWorkerUrl(workerUrl);

/** Imagem de um mapa de orientação e a posição dos seus quatro cantos. */
export interface MapImage {
  readonly url: string;
  /** Cantos superior esquerdo, superior direito, inferior direito e inferior esquerdo. */
  readonly corners: readonly [LatLng, LatLng, LatLng, LatLng];
}

export interface OrienteeringMapViewProps {
  readonly image: MapImage;
  readonly guess?: LatLng | undefined;
  /** Local correto. Quando existe, a vista ajusta-se a ele e ao palpite, se houver, com uma linha entre os dois. */
  readonly target?: LatLng | undefined;
  /** Chamado com o ponto escolhido. Sem esta função, o mapa só se pode consultar. */
  readonly onGuess?: ((point: LatLng) => void) | undefined;
  /** Chamado com a tecla Enter. */
  readonly onConfirm?: (() => void) | undefined;
}

const toLngLat = ({ lat, lng }: LatLng): [number, number] => [lng, lat];

const LINE = 'guess-line';

/** Elementos do mapa que só existem depois de ele ser criado. */
interface MapHandle {
  readonly map: MapLibreMap;
  readonly guess: { readonly marker: Marker; readonly element: HTMLElement };
  readonly target: { readonly marker: Marker; readonly element: HTMLElement };
}

function createHandle(container: HTMLElement, image: MapImage, label: string): MapHandle {
  const corners = image.corners.map(toLngLat) as [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ];
  const bounds = corners.reduce((all, corner) => all.extend(corner), new LngLatBounds());
  const color = (name: string) =>
    getComputedStyle(container).getPropertyValue(`--og-color-map-${name}`).trim() || '#000000';
  const line = (id: string, width: number, name: string, dash?: [number, number]) => ({
    id,
    type: 'line' as const,
    source: LINE,
    layout: { 'line-cap': 'round' as const },
    paint: {
      'line-width': width,
      'line-color': color(name),
      ...(dash === undefined ? {} : { 'line-dasharray': dash }),
    },
  });
  const map = new MapLibreMap({
    container,
    style: {
      version: 8,
      sources: {
        map: { type: 'image', url: image.url, coordinates: corners },
        [LINE]: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      },
      layers: [
        // Sem efeito de transição: o mapa não muda de cor (DS-10).
        { id: 'map', type: 'raster', source: 'map', paint: { 'raster-fade-duration': 0 } },
        line('line-edge', 8, 'edge'),
        line('line-halo', 6, 'halo'),
        line('line', 3, 'line', [0.67, 2]),
      ],
    },
    bounds,
    fitBoundsOptions: { padding: 8 },
    maxZoom: 21,
    attributionControl: false,
    // O norte do mapa fica sempre para cima.
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    // Permite arrastar para fora do mapa, mas não o perder de vista.
    maxBounds: new LngLatBounds(
      [
        bounds.getWest() - (bounds.getEast() - bounds.getWest()),
        bounds.getSouth() - (bounds.getNorth() - bounds.getSouth()),
      ],
      [
        bounds.getEast() + (bounds.getEast() - bounds.getWest()),
        bounds.getNorth() + (bounds.getNorth() - bounds.getSouth()),
      ],
    ),
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.getCanvas().setAttribute('aria-label', label);
  const mark = (anchor: 'bottom' | 'center', offset: [number, number] = [0, 0]) => {
    const element = document.createElement('div');
    // As marcas não podem tapar o toque nem receber o foco: o mapa é que responde.
    element.style.pointerEvents = 'none';
    return { element, marker: new Marker({ element, anchor, offset }) };
  };
  // A ponta da baliza está 6 px acima do fundo do desenho.
  return { map, guess: mark('bottom', [0, 6]), target: mark('center') };
}

/** Mapa de orientação com zoom e deslocação, onde se marca um palpite. Isola o MapLibre do resto da aplicação. */
export function OrienteeringMapView({
  image,
  guess,
  target,
  onGuess,
  onConfirm,
}: OrienteeringMapViewProps) {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const keysId = useId();
  const [handle, setHandle] = useState<MapHandle>();
  const [failed, setFailed] = useState(false);
  const label = t('game.map');

  const choose = useEffectEvent((point: { lat: number; lng: number }) => {
    onGuess?.({ lat: point.lat, lng: point.lng });
  });

  useEffect(() => {
    const element = container.current;
    if (element === null) return;
    let created: MapHandle;
    try {
      created = createHandle(element, image, label);
    } catch {
      // Sem WebGL, por exemplo.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    const { map } = created;
    map.getCanvas().setAttribute('aria-describedby', keysId);
    map.on('click', (event) => {
      choose(event.lngLat);
    });
    map.on('error', () => {
      setFailed(true);
    });
    map.on('load', () => {
      setHandle(created);
    });
    return () => {
      setHandle(undefined);
      map.remove();
    };
  }, [image, label, keysId]);

  useEffect(() => {
    if (handle === undefined) return;
    const { map } = handle;
    for (const [{ marker }, point] of [
      [handle.guess, guess],
      [handle.target, target],
    ] as const) {
      if (point === undefined) marker.remove();
      else marker.setLngLat(toLngLat(point)).addTo(map);
    }
    const points = guess !== undefined && target !== undefined ? [guess, target] : [];
    void map.getSource<import('maplibre-gl').GeoJSONSource>(LINE)?.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: points.map(toLngLat) },
    });
    // Uma ronda pode terminar sem palpite: nesse caso, mostra-se só o local correto.
    const visible = target === undefined ? [] : [target, ...(guess === undefined ? [] : [guess])];
    if (visible.length > 0) {
      const bounds = visible.reduce(
        (all, point) => all.extend(toLngLat(point)),
        new LngLatBounds(),
      );
      // Espaço para as marcas, os botões e a legenda, sem encolher demasiado o mapa num ecrã baixo.
      const { clientWidth, clientHeight } = map.getContainer();
      const x = Math.min(70, clientWidth / 5);
      const y = Math.min(90, clientHeight / 5);
      map.fitBounds(bounds, {
        padding: { top: y, right: x, bottom: y, left: x },
        maxZoom: 19,
        duration: 320,
      });
    }
  }, [handle, guess, target]);

  return (
    <div
      className={styles['view']}
      data-interactive={onGuess !== undefined || undefined}
      onKeyDown={(event) => {
        if (event.target !== handle?.map.getCanvas()) return;
        if (event.key === ' ' && onGuess !== undefined) {
          event.preventDefault();
          const { lat, lng } = handle.map.getCenter();
          onGuess({ lat, lng });
        } else if (event.key === 'Enter' && onConfirm !== undefined) {
          event.preventDefault();
          onConfirm();
        }
      }}
    >
      <div ref={container} className={styles['canvas']} />
      {onGuess !== undefined && (
        <>
          <p id={keysId} hidden>
            {t('game.map_keys')}
          </p>
          <svg className={styles['crosshair']} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 1v8M12 15v8M1 12h8M15 12h8" />
          </svg>
        </>
      )}
      <div className={styles['zoom']}>
        <Button variant="icon" aria-label={t('game.zoom_in')} onClick={() => handle?.map.zoomIn()}>
          <Icon name="plus" />
        </Button>
        <Button
          variant="icon"
          aria-label={t('game.zoom_out')}
          onClick={() => handle?.map.zoomOut()}
        >
          <Icon name="minus" />
        </Button>
      </div>
      {handle !== undefined && createPortal(<GuessMark />, handle.guess.element)}
      {handle !== undefined && createPortal(<TargetMark />, handle.target.element)}
      {failed && (
        <p className={styles['error']} role="alert">
          {t('game.map_error')}
        </p>
      )}
    </div>
  );
}
