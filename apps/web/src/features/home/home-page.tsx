import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { useTranslation } from '../../lib/i18n';

/** Página inicial vazia: apenas um título acessível, até à porta de design (G-Design). */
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
