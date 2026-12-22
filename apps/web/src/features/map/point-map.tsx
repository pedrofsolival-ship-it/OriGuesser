import type { ImageCorners, LatLng } from '@origuesser/shared';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../components/button';
import { Icon } from '../../components/icon';
import { useTranslation } from '../../lib/i18n';
import {
  AttributionControl,
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  type ImageSource,
  type StyleSpecification,
} from './maplibre';
import styles from './orienteering-map-view.module.css';
import pointStyles from './point-map.module.css';

/** Ponto a mostrar no mapa. */
export interface MapPoint {
  readonly id: string;
  /** Texto curto dentro da marca. */
  readonly label: string;
  readonly position: LatLng;
  /** Em destaque: o ponto que se está a editar. */
  readonly active?: boolean;
}

export interface PointMapProps {
  /** Nome acessível do mapa. */
  readonly label: string;
  /** Mostra o OpenStreetMap por baixo. */
  readonly streets?: boolean;
  /** Imagem colocada no mapa. */
  readonly image?: { readonly url: string; readonly corners: ImageCorners } | undefined;
  /** Opacidade da imagem, de 0 a 1. */
  readonly imageOpacity?: number;
  readonly points: readonly MapPoint[];
  /** Zona a mostrar no início. */
  readonly initialView: readonly LatLng[];
  /** Chamado com o local escolhido, com o rato, o toque ou a barra de espaço. */
  readonly onPick: (point: LatLng) => void;
}

const toLngLat = ({ lat, lng }: LatLng): [number, number] => [lng, lat];
type Coordinates = Parameters<ImageSource['setCoordinates']>[0];
const toCoordinates = (corners: ImageCorners) => corners.map(toLngLat) as Coordinates;

const IMAGE = 'image';

const STREETS: StyleSpecification['sources'] = {
  // Endereço e atribuição exigidos por https://operations.osmfoundation.org/policies/tiles/
  streets: {
    type: 'raster',
    tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
    tileSize: 256,
    maxzoom: 19,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a>',
  },
};

/** Mapa onde se escolhem locais e se mostram pontos numerados, para preparar mapas e fotografias. */
export function PointMap({
  label,
  streets = false,
  image,
  imageOpacity = 1,
  points,
  initialView,
  onPick,
}: PointMapProps) {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const keysId = useId();
  const [map, setMap] = useState<MapLibreMap>();
  const [failed, setFailed] = useState(false);
  const pick = useEffectEvent((point: LatLng) => {
    onPick({ lat: point.lat, lng: point.lng });
  });
  const getInitialBounds = useEffectEvent(() =>
    initialView.reduce((all, point) => all.extend(toLngLat(point)), new LngLatBounds()),
  );

  useEffect(() => {
    const element = container.current;
    if (element === null) return;
    let created: MapLibreMap;
    try {
      created = new MapLibreMap({
        container: element,
        style: {
          version: 8,
          sources: streets ? STREETS : {},
          layers: streets ? [{ id: 'streets', type: 'raster', source: 'streets' }] : [],
        },
        bounds: getInitialBounds(),
        fitBoundsOptions: { padding: 24, maxZoom: 21 },
        maxZoom: 22,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
      });
    } catch {
      // Sem WebGL, por exemplo.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    if (streets) created.addControl(new AttributionControl({ compact: false }));
    created.touchZoomRotate.disableRotation();
    created.keyboard.disableRotation();
    created.getCanvas().setAttribute('aria-label', label);
    created.getCanvas().setAttribute('aria-describedby', keysId);
    created.on('click', (event) => {
      pick(event.lngLat);
    });
    created.on('load', () => {
      setMap(created);
    });
    return () => {
      setMap(undefined);
      created.remove();
    };
  }, [label, streets, keysId]);

  const url = image?.url;
  const corners = image?.corners;
  useEffect(() => {
    if (map === undefined || url === undefined || corners === undefined) return;
    const existing = map.getSource<ImageSource>(IMAGE);
    if (existing === undefined) {
      map.addSource(IMAGE, { type: 'image', url, coordinates: toCoordinates(corners) });
      map.addLayer({
        id: IMAGE,
        type: 'raster',
        source: IMAGE,
        paint: { 'raster-fade-duration': 0 },
      });
    } else {
      existing.setCoordinates(toCoordinates(corners));
    }
  }, [map, url, corners]);
  // Ao trocar ou retirar a imagem, sai a anterior.
  useEffect(() => {
    if (map === undefined || url === undefined) return;
    return () => {
      // Depois de `map.remove()`, o mapa já não tem estilo, ao contrário do que diz o tipo.
      const style = map.style as typeof map.style | undefined;
      if (style?.getLayer(IMAGE) === undefined) return;
      map.removeLayer(IMAGE);
      map.removeSource(IMAGE);
    };
  }, [map, url]);
  useEffect(() => {
    if (map?.getLayer(IMAGE) !== undefined) {
      map.setPaintProperty(IMAGE, 'raster-opacity', imageOpacity);
    }
  }, [map, url, corners, imageOpacity]);

  return (
    <div
      className={styles['view']}
      data-interactive
      onKeyDown={(event) => {
        if (event.key !== ' ' || event.target !== map?.getCanvas()) return;
        event.preventDefault();
        onPick({ lat: map.getCenter().lat, lng: map.getCenter().lng });
      }}
    >
      <div ref={container} className={styles['canvas']} />
      <p id={keysId} hidden>
        {t('game.pick_keys')}
      </p>
      <svg className={styles['crosshair']} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 1v8M12 15v8M1 12h8M15 12h8" />
      </svg>
      <div className={styles['zoom']}>
        <Button variant="icon" aria-label={t('game.zoom_in')} onClick={() => map?.zoomIn()}>
          <Icon name="plus" />
        </Button>
        <Button variant="icon" aria-label={t('game.zoom_out')} onClick={() => map?.zoomOut()}>
          <Icon name="minus" />
        </Button>
      </div>
      {map !== undefined &&
        points.map((point) => <PointMarker key={point.id} map={map} point={point} />)}
      {failed && (
        <p className={styles['error']} role="alert">
          {t('game.map_error')}
        </p>
      )}
    </div>
  );
}

function PointMarker({ map, point }: { map: MapLibreMap; point: MapPoint }) {
  const [element] = useState(() => {
    const created = document.createElement('div');
    // O mapa é que responde ao toque.
    created.style.pointerEvents = 'none';
    return created;
  });
  const marker = useRef<Marker>(undefined);
  const { lat, lng } = point.position;
  useEffect(() => {
    marker.current ??= new Marker({ element });
    marker.current.setLngLat([lng, lat]).addTo(map);
  }, [map, element, lat, lng]);
  useEffect(
    () => () => {
      marker.current?.remove();
    },
    [],
  );
  return createPortal(
    <span className={pointStyles['point']} data-active={point.active === true || undefined}>
      {point.label}
    </span>,
    element,
  );
}
