import { ButtonLink } from '../../components/button';
import symbol from '../../assets/origuesser-simbolo.svg';
import { demoAsset } from '../../lib/demo-asset';
import { useTranslation } from '../../lib/i18n';
import { usePageTitle } from '../../lib/use-page-title';
import styles from './home-page.module.css';

const STEPS = ['home.step1', 'home.step2', 'home.step3'] as const;

/** Página inicial: a pergunta do jogo, uma imagem de uma ronda e a explicação em três passos. */
export function HomePage() {
  const { t } = useTranslation();
  usePageTitle();
  return (
    <>
      <section className={styles['hero']}>
        <div className={styles['intro']}>
          <img className={styles['symbol']} src={symbol} alt="" />
          <h1>{t('home.title')}</h1>
          <p>{t('home.lead')}</p>
          <ButtonLink className={styles['play']} to="/desafios/demo/jogar">
            {t('home.play')}
          </ButtonLink>
        </div>
        <img
          className={styles['photo']}
          src={demoAsset('photo-3.jpg')}
          alt={t('home.photo_alt')}
          width="960"
          height="540"
        />
      </section>
      <section className={styles['how']} aria-labelledby="how">
        <h2 id="how">{t('home.how')}</h2>
        <ol>
          {STEPS.map((step) => (
            <li key={step}>
              <h3>{t(`${step}_title`)}</h3>
              <p>{t(`${step}_text`)}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
