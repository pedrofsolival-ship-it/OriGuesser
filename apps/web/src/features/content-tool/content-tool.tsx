import type { ContentDraft, ContentFolder } from '@origuesser/shared';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/button';
import pageStyles from '../../components/page.module.css';
import { isApiClientError } from '../../lib/api';
import { ChallengeStep } from './challenge-step';
import styles from './content-tool.module.css';
import { findMissing, toPlacedMap } from './draft';
import { MapStep, type MapState } from './map-step';
import { useToolText } from './messages';
import { PhotosStep } from './photos-step';
import type { ToolClient } from './tool-client';

const STEPS = ['map', 'photos', 'challenge'] as const;
type Step = (typeof STEPS)[number];

/** Ferramenta local para preparar um mapa, as suas fotografias e um desafio (MAP-05, FOT-05 e FOT-06). */
export function ContentTool({ client }: { client: ToolClient }) {
  const text = useToolText();
  const [folder, setFolder] = useState<ContentFolder | 'failed'>();
  useEffect(() => {
    let active = true;
    client.readFolder().then(
      (value) => {
        if (active) setFolder(value);
      },
      () => {
        if (active) setFolder('failed');
      },
    );
    return () => {
      active = false;
    };
  }, [client]);

  return (
    <main className={pageStyles['page']}>
      <h1 className={pageStyles['title']}>{text('title')}</h1>
      {folder === undefined && <p role="status">{text('loading')}</p>}
      {folder === 'failed' && (
        <p role="alert" className={styles['error']}>
          {text('load_error')}
        </p>
      )}
      {typeof folder === 'object' && <Editor client={client} folder={folder} />}
    </main>
  );
}

/** Lê o mapa escolhido, de novo sempre que muda a forma de o posicionar. */
function useMapFile(client: ToolClient, { image, georeference }: ContentDraft['map']): MapState {
  // Os pontos marcados à mão não obrigam a ler o ficheiro outra vez.
  const request = useMemo(() => {
    if (image === undefined || georeference === undefined) return undefined;
    if (georeference.type === 'world_file' && !(georeference.file && georeference.epsg)) {
      return undefined;
    }
    const readable =
      georeference.type === 'control_points' ? { ...georeference, points: [] } : georeference;
    return JSON.stringify({ image, georeference: readable });
  }, [image, georeference]);
  const [result, setResult] = useState<{ request: string; state: MapState }>();

  useEffect(() => {
    if (request === undefined) return;
    let active = true;
    // Espera que se acabe de escrever o código do sistema de coordenadas.
    const timer = setTimeout(() => {
      client.readMap(JSON.parse(request) as Parameters<ToolClient['readMap']>[0]).then(
        (map) => {
          if (active) setResult({ request, state: { status: 'loaded', map } });
        },
        (error: unknown) => {
          const message = isApiClientError(error) ? error.message : '';
          if (active) setResult({ request, state: { status: 'failed', message } });
        },
      );
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [client, request]);

  if (request === undefined) return { status: 'none' };
  return result?.request === request ? result.state : { status: 'loading' };
}

function Editor({ client, folder }: { client: ToolClient; folder: ContentFolder }) {
  const text = useToolText();
  const { files } = folder;
  const [draft, setDraft] = useState(folder.draft);
  const [saved, setSaved] = useState(folder.draft);
  const [saving, setSaving] = useState<'saving' | 'failed'>();
  const [step, setStep] = useState<Step>('map');
  const mapState = useMapFile(client, draft.map);
  const loaded = mapState.status === 'loaded' ? mapState.map : undefined;
  const placed = useMemo(() => toPlacedMap(loaded, draft), [loaded, draft]);
  const unsaved = draft !== saved;

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
    };
  }, [unsaved]);

  const save = async () => {
    setSaving('saving');
    try {
      await client.save(draft);
      setSaved(draft);
      setSaving(undefined);
    } catch {
      setSaving('failed');
    }
  };

  return (
    <>
      <div className={styles['toolbar']}>
        <nav aria-label={text('steps')}>
          <ul className={styles['steps']}>
            {STEPS.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  aria-current={item === step ? 'step' : undefined}
                  onClick={() => {
                    setStep(item);
                  }}
                >
                  {text(`step_${item}`)}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <p role="status" className={styles['muted']}>
          {saving === undefined && unsaved && text('unsaved')}
          {saving === undefined && !unsaved && saved !== folder.draft && text('saved')}
        </p>
        <Button
          disabled={!unsaved}
          aria-busy={saving === 'saving' || undefined}
          onClick={() => {
            if (saving !== 'saving') void save();
          }}
        >
          {text(saving === 'saving' ? 'saving' : 'save')}
        </Button>
      </div>
      {saving === 'failed' && (
        <p role="alert" className={styles['error']}>
          {text('save_error')}
        </p>
      )}
      <p className={styles['muted']}>{text('folder', { path: folder.path })}</p>
      {step === 'map' && (
        <MapStep
          draft={draft.map}
          files={files}
          state={mapState}
          onChange={(change) => {
            setDraft((current) => ({ ...current, map: { ...current.map, ...change } }));
          }}
        />
      )}
      {step === 'photos' && (
        <PhotosStep
          draft={draft}
          files={files}
          placed={placed}
          client={client}
          onChange={(photos) => {
            setDraft((current) => ({ ...current, photos }));
          }}
        />
      )}
      {step === 'challenge' && (
        <ChallengeStep
          draft={draft.challenge}
          missing={findMissing(draft, files, placed)}
          path={folder.path}
          onChange={(change) => {
            setDraft((current) => ({
              ...current,
              challenge: { ...current.challenge, ...change },
            }));
          }}
        />
      )}
    </>
  );
}
