import {
  MAX_RESIDUAL_METERS,
  type ControlPoint,
  type ImageCorners,
  type LatLng,
  type PixelPoint,
} from '@origuesser/shared';
import { useMemo, useState } from 'react';
import { Button } from '../../components/button';
import { Icon } from '../../components/icon';
import { PointMap, type MapPoint } from '../map';
import styles from './content-tool.module.css';
import type { Placement } from './draft';
import { useToolText, type ToolKey } from './messages';
import type { LoadedMap } from './tool-client';

/**
 * Tamanho, em graus, com que a imagem é mostrada junto do equador, onde os graus são iguais nos dois sentidos. É só uma
 * forma de a pôr num mapa com zoom, sem posição real.
 */
const SHEET_DEGREES = 0.02;

/** Converte entre píxeis da imagem e a folha onde ela é mostrada. */
export function createSheet({ width, height }: { width: number; height: number }) {
  const scale = SHEET_DEGREES / Math.max(width, height);
  const toSheet = ({ x, y }: PixelPoint): LatLng => ({
    lat: (height / 2 - y) * scale,
    lng: (x - width / 2) * scale,
  });
  const toPixel = ({ lat, lng }: LatLng): PixelPoint => ({
    x: Math.min(width, Math.max(0, lng / scale + width / 2)),
    y: Math.min(height, Math.max(0, height / 2 - lat / scale)),
  });
  const corners: ImageCorners = [
    toSheet({ x: 0, y: 0 }),
    toSheet({ x: width, y: 0 }),
    toSheet({ x: width, y: height }),
    toSheet({ x: 0, y: height }),
  ];
  return { toSheet, toPixel, corners };
}

const NEW = 'new';

/** Marca pares de pontos no mapa de orientação e no mapa de ruas (MAP-05). */
export function AlignEditor({
  map,
  points,
  placement,
  streetsView,
  onChange,
}: {
  map: LoadedMap;
  points: readonly ControlPoint[];
  placement: Placement | 'too_few_points' | 'collinear_points';
  /** Zona do mapa de ruas a mostrar no início. */
  streetsView: readonly LatLng[];
  onChange: (points: ControlPoint[]) => void;
}) {
  const text = useToolText();
  const [pending, setPending] = useState<Partial<ControlPoint>>({});
  const [editing, setEditing] = useState<number>();
  const [opacity, setOpacity] = useState(60);
  const sheet = useMemo(() => createSheet(map), [map]);
  const sheetImage = useMemo(() => ({ url: map.url, corners: sheet.corners }), [map, sheet]);
  const corners = typeof placement === 'string' ? undefined : placement.corners;
  const overlay = useMemo(
    () => (corners === undefined ? undefined : { url: map.url, corners }),
    [map, corners],
  );

  const change = (side: Partial<ControlPoint>) => {
    if (editing !== undefined) {
      onChange(points.map((point, index) => (index === editing ? { ...point, ...side } : point)));
      return;
    }
    const next = { ...pending, ...side };
    if (next.pixel !== undefined && next.latLng !== undefined) {
      onChange([...points, { pixel: next.pixel, latLng: next.latLng }]);
      setPending({});
    } else {
      setPending(next);
    }
  };

  const marks = (positionOf: (point: Partial<ControlPoint>) => LatLng | undefined): MapPoint[] =>
    [...points, pending].flatMap((point, index) => {
      const position = positionOf(point);
      if (position === undefined) return [];
      const isNew = index === points.length;
      return {
        id: isNew ? NEW : String(index),
        label: String(index + 1),
        position,
        active: isNew || index === editing,
      };
    });

  const number = (editing ?? points.length) + 1;
  let instruction: ToolKey = 'align_next_both';
  if (editing !== undefined) instruction = 'align_editing';
  else if (pending.pixel !== undefined) instruction = 'align_next_streets';
  else if (pending.latLng !== undefined) instruction = 'align_next_map';

  return (
    <div className={styles['stack']}>
      <p>{text('align_help')}</p>
      <p role="status" className={styles['instruction']}>
        {text(instruction, { number })}
      </p>
      <div className={styles['maps']}>
        <section className={styles['mapFrame']} aria-label={text('align_map')}>
          <PointMap
            label={text('align_map')}
            image={sheetImage}
            points={marks(({ pixel }) => (pixel === undefined ? undefined : sheet.toSheet(pixel)))}
            initialView={sheet.corners}
            onPick={(point) => {
              change({ pixel: sheet.toPixel(point) });
            }}
          />
        </section>
        <section className={styles['mapFrame']} aria-label={text('align_streets')}>
          <PointMap
            label={text('align_streets')}
            streets
            image={overlay}
            imageOpacity={opacity / 100}
            points={marks(({ latLng }) => latLng)}
            initialView={corners ?? streetsView}
            onPick={(latLng) => {
              change({ latLng });
            }}
          />
        </section>
      </div>
      {corners !== undefined && <OpacityField value={opacity} onChange={setOpacity} />}
      <AlignResult placement={placement} count={points.length} />
      {points.length > 0 && (
        <ul className={styles['points']} aria-label={text('points')}>
          {points.map((point, index) => {
            const error = typeof placement === 'string' ? undefined : placement.errors[index];
            const label = { number: index + 1 };
            return (
              <li key={`${String(point.pixel.x)}|${String(point.pixel.y)}|${String(index)}`}>
                <span>{text('point', label)}</span>
                <span className={styles['number']}>
                  {error === undefined ? '' : `${error.toFixed(1)} m`}
                </span>
                <Button
                  variant="secondary"
                  className={styles['small']}
                  aria-pressed={editing === index}
                  onClick={() => {
                    setEditing(editing === index ? undefined : index);
                  }}
                >
                  {editing === index ? text('point_edit_done') : text('point_edit', label)}
                </Button>
                <Button
                  variant="icon"
                  aria-label={text('point_remove', label)}
                  onClick={() => {
                    setEditing(undefined);
                    onChange(points.filter((_, other) => other !== index));
                  }}
                >
                  <Icon name="close" size={20} />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Cursor da opacidade do mapa de orientação. */
export function OpacityField({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const text = useToolText();
  return (
    <label className={styles['range']}>
      {text('opacity')}
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(event) => {
          onChange(Number(event.target.value));
        }}
      />
    </label>
  );
}

function AlignResult({
  placement,
  count,
}: {
  placement: Placement | 'too_few_points' | 'collinear_points';
  count: number;
}) {
  const text = useToolText();
  if (placement === 'too_few_points') {
    return <p className={styles['muted']}>{text('align_need_more', { count: 3 - count })}</p>;
  }
  if (placement === 'collinear_points') {
    return (
      <p role="alert" className={styles['error']}>
        {text('align_line')}
      </p>
    );
  }
  if (count === 3) return <p className={styles['warning']}>{text('align_three')}</p>;
  const error = placement.transform.residualErrorMeters;
  return (
    <>
      <p>{text('align_error', { error: error.toFixed(1) })}</p>
      {error > MAX_RESIDUAL_METERS && (
        <p role="alert" className={styles['error']}>
          {text('align_bad', { max: MAX_RESIDUAL_METERS })}
        </p>
      )}
    </>
  );
}
