import { Link } from 'react-router';
import type { ChallengeInfo } from '../../lib/game-client';
import { useTranslation } from '../../lib/i18n';
import styles from './challenge-card.module.css';

/** Cartão de um desafio, que inicia uma partida. */
export function ChallengeCard({ challenge }: { challenge: ChallengeInfo }) {
  const { t } = useTranslation();
  const { id, title, description, roundCount } = challenge;
  return (
    <Link
      className={styles['card']}
      to={`/desafios/${id}/jogar`}
      aria-label={t('challenges.play', { title })}
    >
      <span className={styles['status']}>{t('challenges.open')}</span>
      <span className={styles['title']}>{title}</span>
      <span className={styles['details']}>{t('challenges.rounds', { count: roundCount })}</span>
      {description !== null && <span className={styles['details']}>{description}</span>}
    </Link>
  );
}
