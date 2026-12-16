# OriGuesser · Briefing de continuidade (identidade visual)

Data: 2026-12-16 · Estado: fase 2 concluída (direção B, "Baliza")

## Sumário
Criámos a marca própria do OriGuesser, uma PWA de treino de orientação (fotografia + mapa ISSprOM 2019-2). Na fase 1 apresentei três direções; na fase 2 foi escolhida e especificada a direção B ("Baliza"): tokens, logótipo e ícones, componentes com estados, ecrãs de referência (telemóvel 360 px e computador 1440 px, temas claro e escuro), painel de administração e regras de uso.

## Onde está tudo
- Quadro de design (fonte visual principal): https://claude.ai/artifact/86TgdavQAiwCsTsqic7DkA
  - Página "Fase 1 · Três direções": direções A, B e C.
  - Página "Fase 2 · Baliza": lotes 1 a 6 e registo de decisões.
- `entregaveis/`: tokens (JSON W3C e CSS), logótipos e ícones (SVG e PNG).
- `scripts/`: geradores Python e Node que produziram os quadros, os SVG e os tokens (ver "Ferramentas").
- `DECISOES.md`: registo de decisões em texto.

## Direção B em resumo
- Conceito: baliza de controlo (quadrado partido na diagonal, branco e laranja), contraste máximo, cantos retos, números em monoespaçado.
- Cores (claro / escuro): superfície #FFFFFF / #0F0F0E; texto #111111 / #F5F4F0; primária #C2410C / #FF7A3D; destaque gráfico #FF6A13 (nunca texto em fundo claro).
- Marcas no mapa: palpite = mini-baliza #FF6A13; local correto = anel #111 (raio 14 px); linha = pontilhado #111. Contorno duplo obrigatório: aresta #111 + halo #FFF.
- Tipografia (SIL OFL 1.1, latin-ext): Archivo 800 (títulos), Atkinson Hyperlegible (texto), JetBrains Mono (números).
- Licenças confirmadas em: https://raw.githubusercontent.com/google/fonts/main/ofl/archivo/OFL.txt · https://raw.githubusercontent.com/google/fonts/main/ofl/atkinsonhyperlegible/OFL.txt · https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/OFL.txt

## Verificação de qualidade (último estado)
- Contraste WCAG 2.1 AA cumprido em texto e componentes (rácios no quadro de tokens).
- Marcas visíveis sobre castanho, verde, amarelo, azul, preto e branco (teste na identidade B).
- Logótipo legível a 16 px (favicon com moldura reforçada).
- Por confirmar visualmente: quadro "Regras de uso" e últimos ajustes dos quadros dos lotes 3 a 5.

## Limitações e avisos
- O mapa nos ecrãs é ilustrativo, com cores aproximadas da ISSprOM 2019-2; não é um mapa real nem usa os valores oficiais.
- Nomes, clubes e pontuações são dados de exemplo.
- Os campos REFERÊNCIAS, TEMA EXTERNO e NOTAS do pedido inicial ficaram por preencher.

## Ferramentas (scripts/)
- `c.py`: cálculo de contraste WCAG.
- `tokens.py`: gera `origuesser-tokens.json` e `.css`.
- `logo.py`: gera os SVG do logótipo (requer `fonttools`, `uharfbuzz` e o ficheiro Archivo[wdth,wght].ttf do repositório google/fonts).
- `render.js`: gera os PNG dos ícones (Playwright + Chromium).
- `gen.py` (fase 1), `gen2.py` a `gen6.py` (fase 2): geram os ficheiros .dc.html do quadro. Os caminhos são relativos: executar a partir de uma pasta de trabalho com `export/`, `root/project/` e `fontsrc/`. Os URL /_blob/ referem-se a ficheiros carregados no quadro.

## Próximos passos possíveis
1. Integrar `origuesser-tokens.css` e os ícones na PWA (manifest: icon-192, icon-512, icon-maskable-512).
2. Testar as marcas sobre mapas ISSprOM reais e com utilizadores (incluindo daltonismo).
3. Usar o símbolo-mãe (baliza) como base para outros programas do mesmo autor.
