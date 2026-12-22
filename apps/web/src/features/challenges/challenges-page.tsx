import pageStyles from '../../components/page.module.css';
import { useTranslation } from '../../lib/i18n';
import { usePageTitle } from '../../lib/use-page-title';
import { ChallengeCard } from './challenge-card';
import styles from './challenges-page.module.css';

/** Lista de desafios. */
export function ChallengesPage() {
  const { t } = useTranslation();
  usePageTitle(t('challenges.title'));
  return (
    <div className={pageStyles['page']}>
      <h1 className={pageStyles['title']}>{t('challenges.title')}</h1>
      <ul className={styles['list']}>
        <li>
          <ChallengeCard />
        </li>
      </ul>
    </div>
  );
}
