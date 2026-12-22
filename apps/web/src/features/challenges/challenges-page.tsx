import { useQuery } from '@tanstack/react-query';
import { Button } from '../../components/button';
import pageStyles from '../../components/page.module.css';
import { useGameClient } from '../../lib/game-client';
import { useTranslation } from '../../lib/i18n';
import { usePageTitle } from '../../lib/use-page-title';
import { ChallengeCard } from './challenge-card';
import styles from './challenges-page.module.css';

function ChallengeList() {
  const { t } = useTranslation();
  const client = useGameClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['challenges'],
    queryFn: () => client.listChallenges(),
  });
  if (isPending) return <p role="status">{t('game.loading')}</p>;
  if (isError) {
    return (
      <div className={styles['failure']}>
        <p role="alert">{t('challenges.load_error')}</p>
        <Button onClick={() => void refetch()}>{t('game.retry')}</Button>
      </div>
    );
  }
  if (data.length === 0) return <p>{t('challenges.empty')}</p>;
  return (
    <ul className={styles['list']}>
      {data.map((challenge) => (
        <li key={challenge.id}>
          <ChallengeCard challenge={challenge} />
        </li>
      ))}
    </ul>
  );
}

/** Lista de desafios. */
export function ChallengesPage() {
  const { t } = useTranslation();
  usePageTitle(t('challenges.title'));
  return (
    <div className={pageStyles['page']}>
      <h1 className={pageStyles['title']}>{t('challenges.title')}</h1>
      <ChallengeList />
    </div>
  );
}
