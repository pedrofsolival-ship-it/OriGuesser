import { Link } from 'react-router';
import { useTranslation } from '../../lib/i18n';
import styles from './challenge-card.module.css';

/** Cartão do desafio de demonstração. Os desafios reais vêm da API (JOG-02). */
export function ChallengeCard() {
  const { t } = useTranslation();
  const title = t('challenges.demo_title');
  return (
    <Link
      className={styles['card']}
      to="/desafios/demo/jogar"
      aria-label={t('challenges.play', { title })}
    >
      <span className={styles['status']}>{t('challenges.open')}</span>
      <span className={styles['title']}>{title}</span>
      <span className={styles['details']}>{t('challenges.rounds', { count: 5 })}</span>
      <span className={styles['details']}>{t('challenges.demo_note')}</span>
    </Link>
  );
}
