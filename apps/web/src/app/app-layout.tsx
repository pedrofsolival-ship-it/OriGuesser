import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatches } from 'react-router';
import { ButtonLink } from '../components/button';
import { Logo } from '../components/logo';
import { useTranslation } from '../lib/i18n';
import styles from './app-layout.module.css';

/** Opções que uma rota pode declarar em `handle`. */
export interface RouteHandle {
  /** Ecrã inteiro no telemóvel: sem cabeçalho nem navegação (ecrãs de jogo). */
  readonly immersive?: boolean;
}

/** Estrutura comum das páginas: cabeçalho no computador e navegação inferior no telemóvel. */
export function AppLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const immersive = useMatches().some(
    (match) => (match.handle as RouteHandle | undefined)?.immersive === true,
  );
  const main = useRef<HTMLElement>(null);
  const previous = useRef(pathname);

  // Ao mudar de página, o foco passa para o conteúdo, para ser anunciado e o Tab recomeçar aí.
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={styles['shell']} data-immersive={immersive || undefined}>
      <a className={styles['skip']} href="#main">
        {t('nav.skip')}
      </a>
      <header className={styles['header']}>
        <Link className={styles['logo']} to="/" aria-label={t('app.name')}>
          <Logo />
        </Link>
        <nav className={styles['topNav']} aria-label={t('nav.main')}>
          <NavLink to="/desafios">{t('nav.challenges')}</NavLink>
        </nav>
        {!immersive && (
          <ButtonLink className={styles['play']} to="/desafios">
            {t('nav.home')}
          </ButtonLink>
        )}
      </header>
      <main id="main" ref={main} tabIndex={-1} className={styles['main']}>
        <Outlet />
      </main>
      <nav className={styles['bottomNav']} aria-label={t('nav.main')}>
        <NavLink to="/" end>
          {t('nav.home')}
        </NavLink>
        <NavLink to="/desafios">{t('nav.challenges')}</NavLink>
      </nav>
    </div>
  );
}
