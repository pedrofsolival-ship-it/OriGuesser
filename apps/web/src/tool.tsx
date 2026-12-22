import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'virtual:og-theme.css';
import './styles/fonts';
import './styles/base.css';
import { ContentTool, createToolClient } from './features/content-tool';
import { I18nProvider } from './lib/i18n';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found.');

createRoot(container).render(
  <StrictMode>
    <I18nProvider>
      <ContentTool client={createToolClient()} />
    </I18nProvider>
  </StrictMode>,
);
