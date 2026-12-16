import { useTranslation } from '../lib/i18n';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main>
      <p>{t('app.not_found')}</p>
    </main>
  );
}
