import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { useTranslation } from '../../lib/i18n';

/** Empty home page: only an accessible heading until the design gate (G-Design). */
export function HomePage() {
  const { t } = useTranslation();
  return (
    <main>
      <VisuallyHidden>
        <h1>{t('app.name')}</h1>
      </VisuallyHidden>
    </main>
  );
}
