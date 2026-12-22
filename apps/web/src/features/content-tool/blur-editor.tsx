import type { BlurRegion } from '@origuesser/shared';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button } from '../../components/button';
import { Icon } from '../../components/icon';
import styles from './content-tool.module.css';
import { useToolText } from './messages';
import type { ToolClient } from './tool-client';

/** Lado mínimo de uma zona, em fração da imagem. */
const MIN_SIDE = 0.01;
/** Passo das setas do teclado, em fração da imagem. */
const KEY_STEP = 0.01;
const NEW_REGION: BlurRegion = { x: 0.4, y: 0.4, width: 0.2, height: 0.2 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Desloca uma zona sem a deixar sair da imagem. */
export function moveRegion(region: BlurRegion, dx: number, dy: number): BlurRegion {
  return {
    ...region,
    x: clamp(region.x + dx, 0, 1 - region.width),
    y: clamp(region.y + dy, 0, 1 - region.height),
  };
}

/** Muda o tamanho de uma zona pelo canto inferior direito. */
export function resizeRegion(region: BlurRegion, dx: number, dy: number): BlurRegion {
  return {
    ...region,
    width: clamp(region.width + dx, MIN_SIDE, 1 - region.x),
    height: clamp(region.height + dy, MIN_SIDE, 1 - region.y),
  };
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Zona entre dois pontos opostos. */
function between(a: Point, b: Point): BlurRegion {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.max(MIN_SIDE, Math.abs(a.x - b.x)),
    height: Math.max(MIN_SIDE, Math.abs(a.y - b.y)),
  };
}

type Gesture =
  | { readonly type: 'draw'; readonly from: Point; readonly to: Point }
  | {
      readonly type: 'move' | 'resize';
      readonly index: number;
      readonly from: Point;
      readonly original: BlurRegion;
      readonly current: BlurRegion;
    };

/** Desenha, move e apaga as zonas a desfocar numa fotografia (FOT-05). */
export function BlurEditor({
  name,
  client,
  regions,
  onChange,
}: {
  name: string;
  client: ToolClient;
  /** `undefined` enquanto ninguém verificou a fotografia. */
  regions: readonly BlurRegion[] | undefined;
  onChange: (regions: BlurRegion[] | undefined) => void;
}) {
  const text = useToolText();
  const frame = useRef<HTMLDivElement>(null);
  const [gesture, setGesture] = useState<Gesture>();
  const [preview, setPreview] = useState<{ url?: string; failed?: boolean }>();
  const list = regions ?? [];

  const previewUrl = preview?.url;
  useEffect(
    () => () => {
      if (previewUrl !== undefined) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const pointAt = (event: PointerEvent): Point => {
    const box = frame.current?.getBoundingClientRect();
    if (box === undefined || box.width === 0 || box.height === 0) return { x: 0, y: 0 };
    return {
      x: clamp((event.clientX - box.left) / box.width, 0, 1),
      y: clamp((event.clientY - box.top) / box.height, 0, 1),
    };
  };
  const replace = (index: number, region: BlurRegion) => {
    onChange(list.map((item, other) => (other === index ? region : item)));
  };
  const remove = (index: number) => {
    onChange(list.filter((_, other) => other !== index));
  };

  const begin = (event: PointerEvent, next: Gesture) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    // Continua a receber o movimento mesmo que o ponteiro saia da imagem.
    frame.current?.setPointerCapture(event.pointerId);
    setGesture(next);
  };
  const move = (event: PointerEvent) => {
    if (gesture === undefined) return;
    const to = pointAt(event);
    if (gesture.type === 'draw') {
      setGesture({ ...gesture, to });
      return;
    }
    const change = gesture.type === 'move' ? moveRegion : resizeRegion;
    const { from, original } = gesture;
    setGesture({ ...gesture, current: change(original, to.x - from.x, to.y - from.y) });
  };
  const end = () => {
    if (gesture === undefined) return;
    if (gesture.type !== 'draw') {
      replace(gesture.index, gesture.current);
    } else if (
      // Um simples toque não cria uma zona.
      Math.abs(gesture.from.x - gesture.to.x) >= MIN_SIDE ||
      Math.abs(gesture.from.y - gesture.to.y) >= MIN_SIDE
    ) {
      onChange([...list, moveRegion(between(gesture.from, gesture.to), 0, 0)]);
    }
    setGesture(undefined);
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const region = list[index];
    if (region === undefined) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      remove(index);
      return;
    }
    const steps: Partial<Record<string, readonly [number, number]>> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    replace(index, (event.shiftKey ? resizeRegion : moveRegion)(region, ...step));
  };

  const showPreview = async () => {
    setPreview({});
    try {
      setPreview({ url: URL.createObjectURL(await client.previewPhoto(name, list)) });
    } catch {
      setPreview({ failed: true });
    }
  };

  const shown = list.map((region, index) =>
    gesture !== undefined && gesture.type !== 'draw' && gesture.index === index
      ? gesture.current
      : region,
  );
  const style = ({ x, y, width, height }: BlurRegion) => ({
    left: `${String(x * 100)}%`,
    top: `${String(y * 100)}%`,
    width: `${String(width * 100)}%`,
    height: `${String(height * 100)}%`,
  });

  return (
    <section className={styles['stack']} aria-labelledby="blur">
      <h3 id="blur">{text('blur')}</h3>
      <p>{text('blur_help')}</p>
      <div
        ref={frame}
        className={styles['photo']}
        data-editing={preview === undefined || undefined}
        onPointerDown={(event) => {
          if (preview !== undefined) return;
          const from = pointAt(event);
          begin(event, { type: 'draw', from, to: from });
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={() => {
          setGesture(undefined);
        }}
      >
        <img
          src={previewUrl ?? client.photoUrl(name)}
          alt={text('photo', { name })}
          draggable={false}
        />
        {preview === undefined &&
          shown.map((region, index) => (
            <div
              key={index}
              className={styles['region']}
              style={style(region)}
              role="group"
              tabIndex={0}
              aria-label={text('blur_region', { number: index + 1 })}
              aria-describedby="blur-keys"
              onKeyDown={(event) => {
                if (event.target === event.currentTarget) onKeyDown(event, index);
              }}
              onPointerDown={(event) => {
                const from = pointAt(event);
                begin(event, { type: 'move', index, from, original: region, current: region });
              }}
            >
              <button
                type="button"
                className={styles['regionRemove']}
                aria-label={text('blur_remove', { number: index + 1 })}
                onPointerDown={(event) => {
                  event.stopPropagation();
                }}
                onClick={() => {
                  remove(index);
                }}
              >
                <Icon name="close" size={20} />
              </button>
              <span
                className={styles['regionHandle']}
                onPointerDown={(event) => {
                  const from = pointAt(event);
                  begin(event, { type: 'resize', index, from, original: region, current: region });
                }}
              />
            </div>
          ))}
        {gesture?.type === 'draw' && (
          <div className={styles['region']} style={style(between(gesture.from, gesture.to))} />
        )}
      </div>
      <p id="blur-keys" className={styles['muted']}>
        {text('blur_keys')}
      </p>
      {preview?.failed === true && (
        <p role="alert" className={styles['error']}>
          {text('blur_preview_error')}
        </p>
      )}
      <div className={styles['actions']}>
        {preview === undefined ? (
          <>
            <Button
              variant="secondary"
              onClick={() => {
                onChange([...list, NEW_REGION]);
              }}
            >
              {text('blur_add')}
            </Button>
            {list.length > 0 && (
              <Button variant="secondary" onClick={() => void showPreview()}>
                {text('blur_preview')}
              </Button>
            )}
          </>
        ) : (
          <Button
            variant="secondary"
            onClick={() => {
              setPreview(undefined);
            }}
          >
            {text('blur_edit')}
          </Button>
        )}
      </div>
      <label className={styles['check']}>
        <input
          type="checkbox"
          checked={regions !== undefined}
          // Com zonas desenhadas, a fotografia já foi verificada.
          disabled={list.length > 0}
          onChange={(event) => {
            onChange(event.target.checked ? [] : undefined);
          }}
        />
        {text('blur_checked')}
      </label>
    </section>
  );
}
