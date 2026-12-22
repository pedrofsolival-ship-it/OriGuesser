import { ButtonLink } from '../components/button';
import pageStyles from '../components/page.module.css';
import { usePageTitle } from '../lib/use-page-title';
import { useTranslation } from '../lib/i18n';

/** Página apresentada para rotas desconhecidas. */
export function NotFoundPage() {
  const { t } = useTranslation();
  usePageTitle(t('app.not_found'));
  return (
    <div className={pageStyles['page']}>
      <h1 className={pageStyles['title']}>{t('app.not_found')}</h1>
      <div>
        <ButtonLink to="/">{t('app.go_home')}</ButtonLink>
      </div>
    </div>
  );
}
