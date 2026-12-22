import { useRef } from 'react';
import { Button } from '../../components/button';
import { Icon } from '../../components/icon';
import { useTranslation } from '../../lib/i18n';
import styles from './round-photo.module.css';

/** Fotografia da ronda, que se pode ampliar para o ecrã inteiro. */
export function RoundPhoto({ url, round }: { url: string; round: number }) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const label = t('game.photo', { round });
  return (
    <div className={styles['frame']}>
      <img src={url} alt={label} />
      <Button
        variant="icon"
        className={styles['expand']}
        aria-label={t('game.expand')}
        onClick={() => {
          dialog.current?.showModal();
          const element = scroll.current;
          element?.scrollTo({ left: (element.scrollWidth - element.clientWidth) / 2 });
        }}
      >
        <Icon name="expand" size={20} />
      </Button>
      <dialog ref={dialog} className={styles['dialog']} aria-label={label}>
        {/* Percorre-se para os lados quando não cabe no ecrã. */}
        <div ref={scroll} className={styles['scroll']}>
          <img src={url} alt={label} />
        </div>
        <Button
          variant="icon"
          className={styles['close']}
          aria-label={t('game.close_photo')}
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
        </Button>
      </dialog>
    </div>
  );
}
