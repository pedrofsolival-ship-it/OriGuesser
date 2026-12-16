# OriGuesser: Especificação de Design (direção B, «Baliza»)

**Versão:** 1.0 (proposta para aprovação) · **Data:** 2026-12-16 · **Tarefa:** UI-10 (porta G-Design, marco MD)

## Sumário

Este documento consolida, para a equipa de desenvolvimento, a identidade visual criada pelo utilizador na sessão «Claude Design to code» (PR pedrofsolival-ship-it/OriGuesser#2). Não acrescenta decisões visuais: cada valor tem origem identificada nos ficheiros dessa sessão ou nas respostas registadas em `design/DECISOES.md`. As adaptações técnicas propostas pelo arquiteto estão separadas e marcadas como [SUGESTÃO].

Quando o utilizador aprovar este documento, as decisões DS-01 a DS-11 passam a [APROVADA] em `docs/planning/USER_DECISIONS.md`, o marco MD é atingido e as tarefas `[VISUAL]` (UI-11 a UI-14, TST-04) ficam desbloqueadas.

## 1. Fontes (fonte de verdade)

| Fonte | Conteúdo | Estatuto |
|---|---|---|
| `design/DECISOES.md` | Decisões D1 a D6 e propostas P-1 a P-6 aprovadas pelo utilizador | Registo de aprovação |
| `design/BRIEFING.md` | Resumo da direção B, verificação de qualidade, limitações | Contexto |
| `design/entregaveis/tokens/origuesser-tokens.json` | Tokens no formato W3C (fonte de verdade dos valores) | Valores |
| `design/entregaveis/tokens/origuesser-tokens.css` | Variáveis CSS derivadas do JSON | Referência |
| `design/entregaveis/logo/*.svg` | Logótipo principal (claro e escuro), monocromático e símbolo | Ativos |
| `design/entregaveis/icons/*` | Favicon, apple-touch-icon, ícones PWA 192, 512 e *maskable* | Ativos |
| Quadro de design (artefacto ligado em `design/BRIEFING.md`) | Ecrãs de referência (360 px e 1440 px, claro e escuro), componentes com estados, painel de administração, regras de uso | Referência visual de layouts e componentes |
| `design/scripts/` | Geradores usados na sessão de design | Ferramentas; não entram na aplicação |

Em caso de divergência entre o CSS e o JSON, prevalece o JSON. Em caso de divergência entre este documento e as fontes, prevalecem as fontes e este documento corrige-se.

## 2. Decisões DS-01 a DS-11

| ID | Elemento | Decisão | Origem |
|---|---|---|---|
| DS-01 | Identidade gráfica | Marca própria, direção B «Baliza»: símbolo de baliza de controlo (quadrado partido na diagonal, branco e laranja), contraste máximo, cantos retos | D1, D2; `logo/` |
| DS-02 | Paleta | Ver ponto 3; dois laranjas (P-4): `#FF6A13` só gráfico, `#C2410C` para texto e botões em tema claro | D3 (P-4); tokens |
| DS-03 | Tipografia | Archivo (títulos, peso 800), Atkinson Hyperlegible (texto), JetBrains Mono (números); todas SIL OFL 1.1 | `BRIEFING.md`; tokens |
| DS-04 | Temas | Claro e escuro, mudança automática pela preferência do sistema e escolha manual guardada na conta | D6 |
| DS-05 | Estilo geral | Inspirado na baliza de orientação: cantos retos (`radius.none`), números em monoespaçado, sombra dura (`shadow.hard`) só em cartões de destaque (P-6) | D3 (P-6); `BRIEFING.md` |
| DS-06 | Layouts | Conforme os ecrãs de referência do quadro de design (telemóvel primeiro, 360 px; computador 1440 px). Administração: versão compacta no telemóvel, edição completa só no computador | D5; quadro, lotes 3 a 6 |
| DS-07 | Componentes | Conforme o quadro de design (componentes com estados); anel de foco de 2 px afastado 2 px (P-2) | D3 (P-2); quadro |
| DS-08 | Animações | Tokens `motion.*` (ponto 3.5); tudo desativado com `prefers-reduced-motion` | tokens |
| DS-09 | Iconografia | Ícones da aplicação e favicon com moldura reforçada 6/48 (P-5) e moldura clara `#F5F4F0` em fundo escuro (P-3). Ícones de interface: ver ponto 6, nota N4 | D3 (P-3, P-5); `icons/` |
| DS-10 | Marcas no mapa | Palpite: mini-baliza `#FF6A13`; local correto: anel `#111111`, raio 14 px; linha: pontilhado `#111111`; contorno duplo obrigatório (aresta `#111111` e halo `#FFFFFF`, P-1). Iguais nos dois temas | D3 (P-1); `BRIEFING.md`; tokens |
| DS-11 | Referências externas | Nenhum tema ou template externo adotado; os campos REFERÊNCIAS, TEMA EXTERNO e NOTAS ficaram por preencher | `BRIEFING.md`, «Limitações» |

## 3. Tokens

Os nomes seguem o esquema previsto em `docs/design/CLAUDE_DESIGN_PROMPT.md` e na tarefa ARQ-06, com quatro acrescentos aprovados (P-1, P-2): `color.mapEdge`, `color.mapHalo`, `color.onDanger`, `color.focusRing`. A sessão de design acrescentou ainda `font.lineHeight.*` e os tamanhos numéricos `font.size.num*`.

### 3.1 Cores

| Token | Claro | Escuro |
|---|---|---|
| `color.surface` | `#FFFFFF` | `#0F0F0E` |
| `color.surfaceRaised` | `#F3F2EF` | `#1C1B19` |
| `color.text` | `#111111` | `#F5F4F0` |
| `color.textMuted` | `#575550` | `#ABA89F` |
| `color.primary` | `#C2410C` | `#FF7A3D` |
| `color.onPrimary` | `#FFFFFF` | `#111111` |
| `color.accent` | `#FF6A13` | `#FF6A13` |
| `color.border` | `#8A8780` | `#6B6862` |
| `color.success` | `#1A7F37` | `#4ADE80` |
| `color.warning` | `#8A5A00` | `#FBBF24` |
| `color.danger` | `#B91C1C` | `#F87171` |
| `color.onDanger` | `#FFFFFF` | `#111111` |
| `color.info` | `#1D4ED8` | `#7AA7FF` |
| `color.focusRing` | `#111111` | `#F5F4F0` |
| `color.mapGuess` | `#FF6A13` | `#FF6A13` |
| `color.mapTarget` | `#111111` | `#111111` |
| `color.mapLine` | `#111111` | `#111111` |
| `color.mapEdge` | `#111111` | `#111111` |
| `color.mapHalo` | `#FFFFFF` | `#FFFFFF` |

### 3.2 Contraste (verificação independente, WCAG 2.1)

Calculado nesta sessão sobre os valores acima (fórmula de luminância relativa da WCAG 2.1). Mínimos: 4,5:1 para texto normal; 3:1 para componentes e elementos gráficos.

| Par | Claro | Escuro |
|---|---|---|
| `text` sobre `surface` | 18,88 | 17,43 |
| `textMuted` sobre `surface` | 7,45 | 8,07 |
| `textMuted` sobre `surfaceRaised` | 6,65 | 7,24 |
| `onPrimary` sobre `primary` | 5,18 | 7,29 |
| `border` sobre `surface` | 3,58 | 3,45 |
| `success` sobre `surface` | 5,08 | 11,01 |
| `warning` sobre `surface` | 5,93 | 11,49 |
| `danger` sobre `surface` | 6,47 | 6,93 |
| `info` sobre `surface` | 6,70 | 8,04 |
| `accent` sobre `surface` (só gráfico) | 2,87 | (não medido) |

Todos os pares de texto e de componentes cumprem AA. O `accent` em fundo claro (2,87) fica abaixo de 3:1, o que confirma a regra P-4: `#FF6A13` nunca é texto nem o único indicador de estado de um componente em tema claro. No mapa, a marca do palpite tem contorno duplo (aresta e halo), que garante a visibilidade.

### 3.3 Tipografia

| Token | Valor |
|---|---|
| `font.heading` | `'Archivo', system-ui, sans-serif` (pesos 600 e 800) |
| `font.body` | `'Atkinson Hyperlegible', system-ui, sans-serif` (400 e 700) |
| `font.numeric` | `'JetBrains Mono', ui-monospace, monospace` (500 e 700) |
| `font.size.*` | xs 0,8125 · sm 0,9375 · md 1,0625 · lg 1,125 · xl 1,5 · 2xl 2 · 3xl 2,75 (rem) |
| `font.size.num*` | numSm 1,125 · numMd 1,75 · numLg 2,25 · numXl 3,25 (rem) |
| `font.weight.*` | regular 400 · medium 500 · semibold 600 · bold 700 · extrabold 800 |

As alturas de linha correspondentes estão no JSON (`font.lineHeight.*`).

### 3.4 Espaçamento, raios e sombras

| Token | Valor |
|---|---|
| `space.*` | 0, 1 (0,25 rem), 2 (0,5), 3 (0,75), 4 (1), 5 (1,25), 6 (1,5), 8 (2), 10 (2,5), 12 (3), 16 (4) |
| `radius.*` | none 0 px · xs 2 px · full 9999 px |
| `shadow.sm` | claro `0 1px 2px rgba(17,17,17,0.12)` · escuro `0 1px 2px rgba(0,0,0,0.5)` |
| `shadow.md` | claro `0 8px 24px rgba(17,17,17,0.16)` · escuro `0 8px 24px rgba(0,0,0,0.6)` |
| `shadow.hard` | claro `4px 4px 0 #111111` · escuro `4px 4px 0 #FF6A13` (só cartões de destaque) |

### 3.5 Movimento

| Token | Valor |
|---|---|
| `motion.duration.*` | instant 0 ms · fast 120 ms · base 200 ms · slow 320 ms |
| `motion.easing.standard` | `cubic-bezier(0.2, 0, 0, 1)` |
| `motion.easing.enter` | `cubic-bezier(0, 0, 0, 1)` |
| `motion.easing.exit` | `cubic-bezier(0.3, 0, 1, 1)` |

Com `prefers-reduced-motion: reduce`, todas as durações passam a 0.

## 4. Ativos

| Ativo | Ficheiros | Uso previsto |
|---|---|---|
| Logótipo | `logo/` (principal claro e escuro, mono preto e branco, símbolo, símbolo mono) | Cabeçalho, ecrã de entrada, documentação |
| Favicon | `icons/favicon.svg`, PNG 16 e 32 | `index.html` |
| Ícones PWA | `icons/icon-192`, `icon-512`, `icon-maskable-512` (SVG e PNG), `apple-touch-icon-180` | Manifesto da PWA (DEP-03 ou tarefa equivalente) |

## 5. Conformidade com o plano

| Verificação | Resultado |
|---|---|
| Nomes dos tokens (prompt e ARQ-06) | Conforme, com os acrescentos aprovados (ponto 3) |
| Contraste WCAG 2.1 AA | Conforme (ponto 3.2) |
| Legibilidade das marcas sobre o mapa | Testada pela sessão de design sobre castanho, verde, amarelo, azul, preto e branco; falta o teste em mapas ISSprOM reais (nota N3) |
| Licenças dos tipos de letra | SIL OFL 1.1 (confirmado pela sessão de design nos ficheiros OFL.txt do repositório google/fonts); compatível com a licença MIT do projeto |
| Estrutura do monorepo | Sem conflito: a sessão criou só `design/` na raiz, sem `apps/` nem `packages/` |
| Código de aplicação gerado | Nenhum; os scripts de `design/scripts/` são geradores de ativos (Python e Node) |

## 6. Notas e adaptações técnicas

- **N1 [SUGESTÃO] Prefixo das variáveis.** O CSS da sessão usa `--color-*`; a ARQ-06 prevê `--og-*`. Proposta: `packages/theme` lê os valores do JSON e gera `--og-color-*`, `--og-space-*`, etc. O ficheiro `origuesser-tokens.css` fica só como referência. Os valores não mudam.
- **N2 [SUGESTÃO] Tipos de letra alojados localmente.** O CSS da sessão importa os tipos de letra do Google Fonts. Proposta: servi-los a partir da própria aplicação (pacotes `@fontsource`, mesmas famílias e pesos), para evitar pedidos a terceiros sem consentimento (RGPD), permitir uma política CSP restrita e funcionar sem rede na PWA. A licença OFL permite-o.
- **N3 Teste em mapas reais.** As marcas DS-10 foram testadas sobre cores aproximadas, não sobre mapas ISSprOM reais nem com utilizadores com daltonismo (`BRIEFING.md`, «Próximos passos»). Proposta: incluir esse teste na demonstração do fim da F3 (mapas) e na TST-04.
- **N4 Ícones de interface.** A sessão definiu os ícones da aplicação, não um conjunto de ícones de interface (setas, menu, fechar, etc.). Até haver decisão, as tarefas usam só os ícones desenhados no quadro de design; qualquer biblioteca de ícones exige uma pergunta ao utilizador.
- **N5 Mapa nos ecrãs.** O mapa dos ecrãs de referência é ilustrativo e não serve como fonte de cores ISSprOM.

## 7. Impacto no planeamento

- UI-10: concluída quando o utilizador aprovar este documento (marco MD).
- UI-11: usa o JSON como fonte de valores e aplica N1 e N2.
- UI-14: deixa de estar bloqueada pela DS-04 (claro e escuro, automático e manual, D6). O mapa e as suas marcas mantêm as mesmas cores nos dois temas.
- DEP (PWA): usar os ícones de `design/entregaveis/icons/`.
