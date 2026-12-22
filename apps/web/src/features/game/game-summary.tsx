import type { RoundResult } from '@origuesser/shared';
import type { RefObject } from 'react';
import { Button, ButtonLink } from '../../components/button';
import pageStyles from '../../components/page.module.css';
import { formatDistance, formatDuration, formatNumber } from '../../lib/format';
import { useTranslation } from '../../lib/i18n';
import styles from './game-summary.module.css';

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** Resumo final: total, médias e resultado de cada ronda. */
export function GameSummary({
  results,
  attribution,
  headingRef,
  onRestart,
}: {
  results: readonly RoundResult[];
  /** Autoria do mapa. */
  attribution: string | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onRestart: () => void;
}) {
  const { t } = useTranslation();
  const distanceText = (meters: number | null) =>
    meters === null ? t('game.no_guess') : formatDistance(meters);
  // A média só conta as rondas com palpite.
  const distances = results.flatMap(({ distanceMeters }) => distanceMeters ?? []);
  const average = distances.length === 0 ? null : sum(distances) / distances.length;
  const max = sum(results.map((result) => result.maxPoints));
  return (
    <div className={`${pageStyles['page'] ?? ''} ${styles['summary'] ?? ''}`}>
      <h1 ref={headingRef} tabIndex={-1} className={pageStyles['title']}>
        {t('summary.title')}
      </h1>
      <div className={styles['columns']}>
        <div className={styles['side']}>
          <p className={styles['total']}>
            <span className={styles['label']}>{t('summary.total')}</span>
            <strong>{formatNumber(sum(results.map((result) => result.points)))}</strong>
            <span className={styles['muted']}>
              {t('game.of_points', { max: formatNumber(max) })}
            </span>
          </p>
          <dl className={styles['figures']}>
            <div>
              <dt className={styles['label']}>{t('summary.average')}</dt>
              <dd>{distanceText(average)}</dd>
            </div>
            <div>
              <dt className={styles['label']}>{t('summary.time')}</dt>
              <dd>{formatDuration(sum(results.map((r) => Math.floor(r.elapsedSeconds))))}</dd>
            </div>
          </dl>
          <Button onClick={onRestart}>{t('summary.again')}</Button>
          <ButtonLink variant="secondary" to="/desafios">
            {t('challenges.title')}
          </ButtonLink>
          <p className={styles['muted']}>{t('summary.guest')}</p>
          {attribution !== null && <p className={styles['muted']}>{attribution}</p>}
        </div>
        <table className={styles['table']} aria-label={t('summary.rounds')}>
          <thead>
            <tr>
              <th scope="col">{t('game.round')}</th>
              <th scope="col">{t('game.distance')}</th>
              <th scope="col">{t('game.points')}</th>
              <th scope="col">{t('game.time')}</th>
            </tr>
          </thead>
          <tbody>
            {results.map((result) => (
              <tr key={result.round}>
                <th scope="row">{result.round}</th>
                <td>{distanceText(result.distanceMeters)}</td>
                <td>{formatNumber(result.points)}</td>
                <td>{formatDuration(result.elapsedSeconds)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
