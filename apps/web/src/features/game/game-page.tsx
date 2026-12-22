import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Button, ButtonLink } from '../../components/button';
import { Icon } from '../../components/icon';
import pageStyles from '../../components/page.module.css';
import { formatDistance, formatDuration, formatNumber } from '../../lib/format';
import { useTranslation } from '../../lib/i18n';
import { usePageTitle } from '../../lib/use-page-title';
import { OrienteeringMapView } from '../map';
import { GuessMark, TargetMark } from '../map/marks';
import { createDemoGameClient } from './demo-game-client';
import type { GameClient, RoundResult } from './game-client';
import styles from './game-page.module.css';
import { GameSummary } from './game-summary';
import { RoundPhoto } from './round-photo';
import { useGame } from './use-game';

/** Distâncias, em metros, até às quais o resultado é «muito perto» e «perto». */
const VERY_CLOSE_METERS = 50;
const CLOSE_METERS = 100;

function verdictKey(meters: number) {
  if (meters <= VERY_CLOSE_METERS) return 'game.very_close';
  return meters <= CLOSE_METERS ? 'game.close' : 'game.far';
}

/** Tempo decorrido desde que o componente apareceu. É só informativo: o tempo que conta é o do resultado. */
function RunningClock() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => {
      setSeconds((performance.now() - start) / 1000);
    }, 250);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return <>{formatDuration(seconds)}</>;
}

/** Página de uma partida. */
export function GamePage({ client: injected }: { client?: GameClient }) {
  const { t } = useTranslation();
  const { challengeId = '' } = useParams();
  const [client] = useState(() => injected ?? createDemoGameClient());
  const { state, choose, confirm, next, restart } = useGame(client, challengeId);
  usePageTitle(t('challenges.demo_title'));

  const heading = useRef<HTMLHeadingElement>(null);
  const round = state.phase === 'guessing' || state.phase === 'result' ? state.round.number : 0;
  // Em cada ecrã novo, o foco vai para o título, para ser anunciado.
  useEffect(() => {
    heading.current?.focus();
  }, [state.phase, round]);

  if (state.phase === 'loading') {
    return (
      <p className={styles['status']} role="status">
        {t('game.loading')}
      </p>
    );
  }
  if (state.phase === 'load_failed') {
    return (
      <div className={pageStyles['page']}>
        <h1 ref={heading} tabIndex={-1} className={pageStyles['title']}>
          {t('game.load_error')}
        </h1>
        <div className={styles['actions']}>
          <Button onClick={() => void restart()}>{t('game.retry')}</Button>
          <ButtonLink variant="secondary" to="/desafios">
            {t('challenges.title')}
          </ButtonLink>
        </div>
      </div>
    );
  }
  if (state.phase === 'summary') {
    return (
      <GameSummary results={state.results} headingRef={heading} onRestart={() => void restart()} />
    );
  }

  const { game } = state;
  const result: RoundResult | undefined = state.phase === 'result' ? state.result : undefined;
  const guess = state.phase === 'guessing' ? state.guess : state.result.guess;
  const distance = result === undefined ? '' : formatDistance(result.distanceMeters);

  return (
    <div className={styles['game']} data-phase={state.phase}>
      <div className={styles['bar']}>
        <h1 ref={heading} tabIndex={-1} className={styles['round']}>
          <span aria-hidden="true" className={styles['label']}>
            {t('game.round')}
          </span>
          <span aria-hidden="true" className={styles['number']}>
            {round}/{game.roundCount}
          </span>
          <span className={styles['srOnly']}>
            {t('game.round_of', { round, count: game.roundCount })}
          </span>
        </h1>
        <div className={styles['progress']} aria-hidden="true">
          {Array.from({ length: game.roundCount }, (_, index) => (
            <span key={index} data-done={index < round || undefined} />
          ))}
        </div>
        <p className={styles['clock']}>
          <Icon name="clock" size={20} />
          <span className={styles['srOnly']}>{t('game.time')}</span>
          <span>
            {result === undefined ? (
              <RunningClock key={round} />
            ) : (
              formatDuration(result.elapsedSeconds)
            )}
          </span>
        </p>
        <ButtonLink
          variant="icon"
          className={styles['leave']}
          to="/desafios"
          aria-label={t('game.leave')}
        >
          <Icon name="close" />
        </ButtonLink>
      </div>

      {result === undefined && <RoundPhoto url={state.round.photoUrl} round={round} />}

      <section className={styles['map']} aria-label={t('game.map')}>
        <OrienteeringMapView
          key={round}
          image={game.map}
          guess={guess}
          target={result?.target}
          onGuess={result === undefined ? choose : undefined}
          onConfirm={() => void confirm()}
        />
        {result === undefined ? (
          <p className={styles['hint']}>{t(guess === undefined ? 'game.tap' : 'game.move')}</p>
        ) : (
          <p className={styles['legend']}>
            <span>
              <GuessMark height={26} />
              {t('game.guess')}
            </span>
            <span>
              <TargetMark size={22} />
              {t('game.target')}
            </span>
          </p>
        )}
      </section>

      {state.phase === 'guessing' ? (
        <div className={styles['footer']}>
          <p className={styles['instruction']}>{t('game.instruction')}</p>
          {state.sendFailed && (
            <p className={styles['error']} role="alert">
              {t('game.send_error')}
            </p>
          )}
          <Button
            className={styles['wide']}
            disabled={guess === undefined}
            aria-busy={state.sending || undefined}
            onClick={() => void confirm()}
          >
            {t(state.sending ? 'game.sending' : 'game.confirm')}
          </Button>
        </div>
      ) : (
        <section className={styles['result']} aria-label={t('game.points')}>
          <p
            role="status"
            className={styles['verdict']}
            data-close={state.result.distanceMeters <= VERY_CLOSE_METERS || undefined}
          >
            {t(verdictKey(state.result.distanceMeters), { distance })}
          </p>
          <dl className={styles['stats']}>
            <div>
              <dt>{t('game.distance')}</dt>
              <dd>{distance}</dd>
            </div>
            <div data-main>
              <dt>{t('game.points')}</dt>
              <dd>{formatNumber(state.result.points)}</dd>
            </div>
          </dl>
          <div className={styles['meter']} aria-hidden="true">
            <span
              style={{ width: `${String((100 * state.result.points) / state.result.maxPoints)}%` }}
            />
          </div>
          <p className={styles['muted']}>
            {t('game.of_points', { max: formatNumber(state.result.maxPoints) })}
          </p>
          <Button
            className={styles['wide']}
            aria-busy={state.loadingNext || undefined}
            onClick={() => void next()}
          >
            {t(round < game.roundCount ? 'game.next' : 'game.finish')}
          </Button>
        </section>
      )}
    </div>
  );
}
