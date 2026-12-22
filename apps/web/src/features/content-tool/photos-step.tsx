import type { ContentDraft, ContentFile } from '@origuesser/shared';
import { useState } from 'react';
import { BlurEditor } from './blur-editor';
import styles from './content-tool.module.css';
import { photoStatus, type PhotoDraft, type PlacedMap } from './draft';
import { useToolText } from './messages';
import { PositionEditor } from './position-editor';
import type { ToolClient } from './tool-client';

/** Segundo passo: escolher, desfocar e posicionar as fotografias. */
export function PhotosStep({
  draft,
  files,
  placed,
  client,
  onChange,
}: {
  draft: ContentDraft;
  files: readonly ContentFile[];
  placed: PlacedMap | undefined;
  client: ToolClient;
  onChange: (photos: PhotoDraft[]) => void;
}) {
  const text = useToolText();
  const candidates = files.filter(({ kind, name }) => kind === 'photo' && name !== draft.map.image);
  const [selected, setSelected] = useState(candidates[0]?.name);
  const heic = files.filter(({ kind }) => kind === 'heic').map(({ name }) => name);
  const current = candidates.find(({ name }) => name === selected);
  const { photos } = draft;
  const photo = photos.find(({ file }) => file === selected);

  /** Altera a fotografia escolhida, incluindo-a se ainda não estiver no conteúdo. */
  const change = (values: Partial<PhotoDraft>) => {
    if (selected === undefined) return;
    onChange(
      photo === undefined
        ? [...photos, { file: selected, ...values }]
        : photos.map((item) => (item === photo ? { ...item, ...values } : item)),
    );
  };

  return (
    <div className={styles['stack']}>
      {heic.length > 0 && (
        <p className={styles['warning']}>{text('photos_heic', { names: heic.join(', ') })}</p>
      )}
      {candidates.length === 0 && <p>{text('photos_empty')}</p>}
      {candidates.length > 0 && (
        <div className={styles['photos']}>
          <nav aria-label={text('photos_list')}>
            <ul className={styles['photoList']}>
              {candidates.map(({ name }) => {
                const status = photoStatus(
                  photos.find(({ file }) => file === name),
                  files,
                  placed,
                );
                return (
                  <li key={name}>
                    <button
                      type="button"
                      aria-current={name === selected || undefined}
                      onClick={() => {
                        setSelected(name);
                      }}
                    >
                      <img src={client.photoUrl(name)} alt="" loading="lazy" />
                      <span>
                        {name}
                        <span className={styles['photoStatus']} data-status={status}>
                          {text(`status_${status}`)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          {current !== undefined && (
            <div className={styles['stack']} key={current.name}>
              <h2>{current.name}</h2>
              <label className={styles['check']}>
                <input
                  type="checkbox"
                  checked={photo !== undefined}
                  onChange={(event) => {
                    if (event.target.checked) change({});
                    else onChange(photos.filter((item) => item !== photo));
                  }}
                />
                {text('photo_use')}
              </label>
              {photo !== undefined && (
                <div className={styles['editors']}>
                  <BlurEditor
                    name={current.name}
                    client={client}
                    regions={photo.blur}
                    onChange={(blur) => {
                      change({ blur });
                    }}
                  />
                  <PositionEditor
                    placed={placed}
                    gps={current.position}
                    position={photo.position}
                    onChange={(position) => {
                      change({ position });
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
