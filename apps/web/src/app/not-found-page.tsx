import { useTranslation } from '../lib/i18n';

/** Página apresentada para rotas desconhecidas. */
export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main>
      <h1>{t('app.not_found')}</h1>
    </main>
  );
}
