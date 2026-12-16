import type * as ThemePackage from '@origuesser/theme';
import { runnerImport } from 'vite';
import type { Plugin } from 'vite';

/** Especificador da folha de estilos virtual que transporta o CSS do tema (variáveis `--og-*`). */
export const THEME_CSS_MODULE_ID = 'virtual:og-theme.css';

/** Chave de `localStorage` com o nome do tema escolhido pelo utilizador. */
export const THEME_STORAGE_KEY = 'og-theme';

const RESOLVED_ID = `\0${THEME_CSS_MODULE_ID}`;

/**
 * Carrega `@origuesser/theme` através do executor de módulos do Vite. O pacote exporta a fonte
 * TypeScript com importações sem extensão (P32), que o Node não resolve sozinho no carregamento
 * da configuração. `runnerImport` é experimental na API do Vite; se mudar, esta é a única
 * ligação a ajustar. No topo do ficheiro só há `import type`, para que nada seja carregado
 * pelo Node.
 */
async function loadTheme(): Promise<typeof ThemePackage> {
  const { module } = await runnerImport<typeof ThemePackage>('@origuesser/theme');
  return module;
}

/** Serializa JSON para embeber num `<script>`, escapando `<` para que `</script>` não termine o bloco. */
function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/**
 * Script em linha, executado antes da primeira pintura: copia o tema guardado, se for um nome
 * conhecido, para o atributo de tema do elemento `<html>`. Não tem lógica de
 * `prefers-color-scheme` (é da UI-14) e ignora erros de armazenamento (modo privado, bloqueio).
 */
export function createThemeBootScript(
  themeNames: readonly string[],
  themeAttribute: string,
): string {
  const names = jsonForScript(themeNames);
  const key = jsonForScript(THEME_STORAGE_KEY);
  const attribute = jsonForScript(themeAttribute);
  return `try{var t=localStorage.getItem(${key});if(${names}.indexOf(t)!==-1)document.documentElement.setAttribute(${attribute},t)}catch(e){}`;
}

/**
 * Serve o CSS gerado por `@origuesser/theme` como módulo `.css` virtual (em produção o Vite
 * extrai-o para um `<link>`) e injeta no `<head>` o script de arranque do tema guardado.
 */
export function ogTheme(): Plugin {
  return {
    name: 'og-theme',
    resolveId(id) {
      return id === THEME_CSS_MODULE_ID ? RESOLVED_ID : undefined;
    },
    async load(id) {
      if (id !== RESOLVED_ID) return undefined;
      return (await loadTheme()).devNeutralCss;
    },
    async transformIndexHtml() {
      const { THEME_NAMES, THEME_ATTRIBUTE } = await loadTheme();
      return [
        {
          tag: 'script',
          children: createThemeBootScript(THEME_NAMES, THEME_ATTRIBUTE),
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}
