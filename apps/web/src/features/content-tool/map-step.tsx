import {
  MAP_STANDARDS,
  type ContentDraft,
  type ContentFile,
  type LatLng,
} from '@origuesser/shared';
import { useMemo, useState } from 'react';
import { PointMap } from '../map';
import { AlignEditor, OpacityField } from './align-editor';
import styles from './content-tool.module.css';
import { placeMap, type Placement } from './draft';
import { NumberField, SelectField, TextField } from './field';
import { useToolText } from './messages';
import type { LoadedMap } from './tool-client';

type MapDraft = ContentDraft['map'];
type Georeference = NonNullable<MapDraft['georeference']>;

/** Estado da leitura do mapa. */
export type MapState =
  | { readonly status: 'none' | 'loading' }
  | { readonly status: 'failed'; readonly message: string }
  | { readonly status: 'loaded'; readonly map: LoadedMap };

/** Portugal continental: vista inicial quando nenhuma fotografia tem GPS. */
const DEFAULT_VIEW: readonly LatLng[] = [
  { lat: 42.2, lng: -9.6 },
  { lat: 36.9, lng: -6.1 },
];

/** Meio lado, em graus, da zona mostrada em volta das fotografias (cerca de 300 m). */
const VIEW_MARGIN = 0.003;

/** Zona das fotografias com GPS, para o mapa de ruas abrir já no sítio certo. */
function viewAround(files: readonly ContentFile[]): readonly LatLng[] {
  const positions = files.flatMap(({ position }) => position ?? []);
  if (positions.length === 0) return DEFAULT_VIEW;
  return positions.flatMap(({ lat, lng }) => [
    { lat: lat - VIEW_MARGIN, lng: lng - VIEW_MARGIN },
    { lat: lat + VIEW_MARGIN, lng: lng + VIEW_MARGIN },
  ]);
}

/** Georreferenciação inicial de um ficheiro acabado de escolher. */
function defaultGeoreference(
  file: ContentFile | undefined,
  files: readonly ContentFile[],
): Georeference {
  if (file?.kind === 'kmz') return { type: 'kmz' };
  const worldFile = findWorldFile(file, files);
  if (worldFile !== undefined) return { type: 'world_file', file: worldFile };
  if (file?.kind === 'tiff') return { type: 'geotiff' };
  return { type: 'control_points', points: [] };
}

const stem = (name: string) => name.replace(/\.[^.]*$/, '');
const findWorldFile = (file: ContentFile | undefined, files: readonly ContentFile[]) =>
  files.find(
    ({ kind, name }) =>
      kind === 'world_file' && file !== undefined && stem(name) === stem(file.name),
  )?.name;

/** Primeiro passo: ficheiro, dados e posição do mapa. */
export function MapStep({
  draft,
  files,
  state,
  onChange,
}: {
  draft: MapDraft;
  files: readonly ContentFile[];
  state: MapState;
  onChange: (change: Partial<MapDraft>) => void;
}) {
  const text = useToolText();
  const mapFiles = files.filter(({ kind }) => kind !== 'world_file' && kind !== 'heic');
  if (mapFiles.length === 0) return <p>{text('no_map_files')}</p>;
  const file = files.find(({ name }) => name === draft.image);
  return (
    <div className={styles['stack']}>
      <div className={styles['form']}>
        <SelectField
          label={text('map_file')}
          value={draft.image ?? ''}
          onChange={(name) => {
            const chosen = files.find((item) => item.name === name);
            onChange(
              chosen === undefined
                ? { image: undefined, georeference: undefined }
                : { image: name, georeference: defaultGeoreference(chosen, files) },
            );
          }}
        >
          <option value="">{text('choose')}</option>
          {mapFiles.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </SelectField>
        <TextField
          label={text('map_name')}
          value={draft.name}
          onChange={(name) => {
            onChange({ name });
          }}
        />
        <NumberField
          label={text('map_scale')}
          hint={text('map_scale_hint')}
          value={draft.scale}
          onChange={(scale) => {
            onChange({ scale });
          }}
        />
        <SelectField
          label={text('map_standard')}
          value={draft.standard ?? 'issprom'}
          onChange={(standard) => {
            onChange({ standard: MAP_STANDARDS.find((item) => item === standard) });
          }}
        >
          {MAP_STANDARDS.map((standard) => (
            <option key={standard} value={standard}>
              {text(`standard_${standard}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          label={text('map_attribution')}
          hint={text('map_attribution_hint')}
          value={draft.attribution}
          onChange={(attribution) => {
            onChange({ attribution });
          }}
        />
      </div>
      {file !== undefined && draft.georeference !== undefined && (
        <section className={styles['stack']} aria-labelledby="placement">
          <h2 id="placement">{text('placement')}</h2>
          <GeoreferenceFields
            file={file}
            files={files}
            value={draft.georeference}
            onChange={(georeference) => {
              onChange({ georeference });
            }}
          />
          <MapResult
            key={draft.image}
            state={state}
            files={files}
            georeference={draft.georeference}
            onChange={(georeference) => {
              onChange({ georeference });
            }}
          />
        </section>
      )}
    </div>
  );
}

function GeoreferenceFields({
  file,
  files,
  value,
  onChange,
}: {
  file: ContentFile;
  files: readonly ContentFile[];
  value: Georeference;
  onChange: (value: Georeference) => void;
}) {
  const text = useToolText();
  if (file.kind === 'kmz') return <p>{text('placement_kmz')}</p>;
  const worldFiles = files.filter(({ kind }) => kind === 'world_file');
  const options: { type: Georeference['type']; label: string }[] = [
    ...(worldFiles.length > 0
      ? [{ type: 'world_file' as const, label: text('placement_world_file') }]
      : []),
    ...(file.kind === 'tiff'
      ? [{ type: 'geotiff' as const, label: text('placement_geotiff') }]
      : []),
    { type: 'control_points', label: text('placement_points') },
  ];
  const choose = (type: Georeference['type']) => {
    if (type === value.type) return;
    if (type === 'control_points') onChange({ type, points: [] });
    else if (type === 'world_file') {
      const name = findWorldFile(file, files);
      onChange({ type, ...(name === undefined ? {} : { file: name }) });
    } else onChange({ type });
  };
  return (
    <>
      {options.length > 1 && (
        <fieldset className={styles['choices']}>
          <legend className={styles['srOnly']}>{text('placement')}</legend>
          {options.map(({ type, label }) => (
            <label key={type}>
              <input
                type="radio"
                name="georeference"
                checked={value.type === type}
                onChange={() => {
                  choose(type);
                }}
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
      {value.type === 'world_file' && (
        <div className={styles['form']}>
          <SelectField
            label={text('world_file')}
            value={value.file ?? ''}
            onChange={(name) => {
              onChange({ ...value, file: name === '' ? undefined : name });
            }}
          >
            <option value="">{text('choose')}</option>
            {worldFiles.map(({ name }) => (
              <option key={name}>{name}</option>
            ))}
          </SelectField>
          <NumberField
            label={text('epsg')}
            hint={text('epsg_hint')}
            value={value.epsg}
            onChange={(epsg) => {
              onChange({ ...value, epsg });
            }}
          />
        </div>
      )}
      {value.type === 'geotiff' && (
        <div className={styles['form']}>
          <NumberField
            label={text('epsg')}
            hint={text('epsg_optional_hint')}
            optional
            value={value.epsg}
            onChange={(epsg) => {
              onChange({ ...value, epsg });
            }}
          />
        </div>
      )}
    </>
  );
}

function MapResult({
  state,
  files,
  georeference,
  onChange,
}: {
  state: MapState;
  files: readonly ContentFile[];
  georeference: Georeference;
  onChange: (value: Georeference) => void;
}) {
  const text = useToolText();
  const map = state.status === 'loaded' ? state.map : undefined;
  const points = georeference.type === 'control_points' ? georeference.points : map?.points;
  const placement = useMemo(
    () => (map === undefined || points === undefined ? undefined : placeMap(map, points)),
    [map, points],
  );
  const streetsView = useMemo(() => viewAround(files), [files]);
  if (state.status === 'loading') return <p role="status">{text('map_reading')}</p>;
  if (state.status === 'failed') {
    return (
      <p role="alert" className={styles['error']}>
        {text('map_read_error', { message: state.message })}
      </p>
    );
  }
  if (map === undefined || placement === undefined) return null;
  if (georeference.type === 'control_points') {
    return (
      <AlignEditor
        map={map}
        points={georeference.points}
        placement={placement}
        streetsView={streetsView}
        onChange={(changed) => {
          onChange({ type: 'control_points', points: changed });
        }}
      />
    );
  }
  return typeof placement === 'string' ? (
    <p role="alert" className={styles['error']}>
      {text('align_line')}
    </p>
  ) : (
    <PlacedMapView map={map} placement={placement} />
  );
}

/** Mapa já georreferenciado, sobre as ruas, para confirmar a posição. */
function PlacedMapView({ map, placement }: { map: LoadedMap; placement: Placement }) {
  const text = useToolText();
  const [opacity, setOpacity] = useState(70);
  const image = useMemo(() => ({ url: map.url, corners: placement.corners }), [map, placement]);
  const error = placement.transform.residualErrorMeters.toFixed(1);
  return (
    <>
      <p>
        {text('map_placed', { error })} {text('check_overlay')}
      </p>
      <section className={styles['mapFrame']} aria-label={text('align_streets')}>
        <PointMap
          label={text('align_streets')}
          streets
          image={image}
          imageOpacity={opacity / 100}
          points={[]}
          initialView={placement.corners}
          onPick={() => undefined}
        />
      </section>
      <OpacityField value={opacity} onChange={setOpacity} />
    </>
  );
}
