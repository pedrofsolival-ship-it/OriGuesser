import { haversineMeters, type LatLng } from '@origuesser/shared';
import { useMemo, useState } from 'react';
import { Button } from '../../components/button';
import { formatDistance } from '../../lib/format';
import { PointMap, type MapPoint } from '../map';
import { OpacityField } from './align-editor';
import styles from './content-tool.module.css';
import type { PlacedMap } from './draft';
import { useToolText } from './messages';

/** Confirma ou corrige o local de onde uma fotografia foi tirada (FOT-06). */
export function PositionEditor({
  placed,
  gps,
  position,
  onChange,
}: {
  placed: PlacedMap | undefined;
  gps: LatLng | null;
  /** Local marcado à mão. */
  position: LatLng | undefined;
  onChange: (position: LatLng | undefined) => void;
}) {
  const text = useToolText();
  const [opacity, setOpacity] = useState(100);
  const image = useMemo(
    () => placed && { url: placed.map.url, corners: placed.placement.corners },
    [placed],
  );
  const points: MapPoint[] = [
    ...(gps === null ? [] : [{ id: 'gps', label: 'GPS', position: gps, active: !position }]),
    ...(position === undefined ? [] : [{ id: 'manual', label: '●', position, active: true }]),
  ];
  let summary = text('position_none');
  if (position !== undefined) {
    summary =
      gps === null
        ? text('position_manual')
        : text('position_moved', { distance: formatDistance(haversineMeters(gps, position)) });
  } else if (gps !== null) summary = text('position_gps');

  return (
    <section className={styles['stack']} aria-labelledby="position">
      <h3 id="position">{text('position')}</h3>
      {placed === undefined || image === undefined ? (
        <p>{text('position_needs_map')}</p>
      ) : (
        <>
          <p>{text('position_help')}</p>
          <div className={styles['mapFrame']}>
            <PointMap
              label={text('position')}
              streets
              image={image}
              imageOpacity={opacity / 100}
              points={points}
              initialView={placed.placement.corners}
              onPick={onChange}
            />
          </div>
          <OpacityField value={opacity} onChange={setOpacity} />
          <p role="status">{summary}</p>
          {gps !== null && position !== undefined && (
            <div className={styles['actions']}>
              <Button
                variant="secondary"
                onClick={() => {
                  onChange(undefined);
                }}
              >
                {text('position_use_gps')}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
