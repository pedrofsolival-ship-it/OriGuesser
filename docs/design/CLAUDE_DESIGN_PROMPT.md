# Prompt para o Claude Design: marca e identidade visual do OriGuesser

**Criado em:** 16 de dezembro de 2026
**Origem:** decisões P27 a P29 (`docs/planning/USER_DECISIONS.md`)

## Como usar

1. Abrir o Claude Design (o Claude Design autónomo fechou a 14 de dezembro de 2026; agora está integrado no Claude).
2. Substituir os três marcadores entre parênteses retos (`[REFERÊNCIAS]`, `[TEMA EXTERNO]`, `[NOTAS]`) e anexar as imagens de referência.
3. Colar o prompt.
4. Escolher uma direção (ou combinar elementos) e pedir o aprofundamento (fase 2 do prompt).
5. Exportar o resultado aprovado. O orquestrador converte-o em `docs/design/DESIGN_SPEC.md` na porta G-Design (tarefa UI-10).

## Prompt

```text
<papel>
És um designer de marca e de interfaces especializado em produtos desportivos e em cartografia. O teu
trabalho é propor opções visuais para eu escolher. Não tomas a decisão final: apresentas alternativas
claramente distintas, explicas o raciocínio de cada uma e aplicas apenas o que eu aprovar.
</papel>

<contexto>
OriGuesser é uma aplicação web (PWA instalável no telemóvel) para treino de orientação (desporto).
Em cada ronda o jogador vê uma fotografia de um local urbano e marca, num mapa de orientação
(norma ISSprOM 2019-2), o ponto onde julga que a fotografia foi tirada; recebe pontos conforme a distância.
Público: atletas de orientação de todas as idades, treinadores e clubes, sobretudo em Portugal.
Interface em português europeu e inglês.
O OriGuesser terá MARCA PRÓPRIA (nome OriGuesser), criada de raiz: não existe logótipo, paleta nem tipografia.

Ecrãs a cobrir:
- Ecrã de ronda: fotografia + mapa de orientação interativo (zoom, marcador do palpite, botão confirmar,
  cronómetro opcional, número da ronda). É o ecrã mais importante.
- Resultado da ronda (distância em metros, pontos, linha entre o palpite e o local correto) e resumo final.
- Entrada (convidado, e-mail com palavra-passe, ligação mágica), conta e perfil público.
- Lista de desafios, rankings (época e histórico), histórico e estatísticas pessoais.
- Painel de administração (mapas, alinhamento de mapas, fotografias com desfocagem, moderação, desafios,
  clubes, utilizadores): denso e funcional.
</contexto>

<fontes_de_inspiracao>
Combina estas quatro fontes, por esta ordem de peso, e indica em cada proposta o que tiraste de cada uma:
1. As minhas referências: [REFERÊNCIAS: ligações ou descrição das imagens anexadas]
2. Tema ou template externo de partida: [TEMA EXTERNO: nome e ligação, ou "nenhum por agora"]
3. A cartografia de orientação: a linguagem visual dos mapas ISSprOM/ISOM (símbolos, rigor, legibilidade),
   como inspiração e não como cópia.
4. A marca deve poder servir, no futuro, de ponto de partida para outros programas de orientação do mesmo
   autor, mas o OriGuesser é a prioridade.
Notas adicionais: [NOTAS: gostos, coisas a evitar, cores ou tipos de letra que detesto]
</fontes_de_inspiracao>

<restricoes>
- O mapa de orientação é uma imagem com a paleta normalizada da ISSprOM. Nenhuma cor da interface pode
  competir com ela ou confundir-se com símbolos do mapa sobre o mapa. O marcador do palpite, a linha e o
  ponto correto MUST ser visíveis sobre qualquer zona do mapa; indica como o garantes (contorno, halo, etc.).
- Contraste WCAG 2.1 AA em todo o texto e nos componentes interativos; indica os rácios principais.
- Telemóvel primeiro (360 px de largura), também computador (1440 px); alvos de toque com pelo menos 44 px.
- Tipos de letra com licença livre para web (por exemplo Google Fonts ou SIL OFL) e com suporte completo
  de acentos portugueses; indica a licença.
- Logótipo legível em 16 px (favicon) e em ícone de aplicação PWA quadrado (máscara circular incluída).
- Mostra cada proposta em tema claro e em tema escuro; eu decido depois se ambos existem.
- Animações discretas, com alternativa para quem prefere movimento reduzido.
- Não inventes funcionalidades nem ecrãs além dos listados.
</restricoes>

<tarefa>
Fase 1 (agora): cria TRÊS direções de marca claramente diferentes entre si. Para cada uma:
1. Nome curto da direção e conceito em 2 ou 3 frases.
2. Logótipo (símbolo e logótipo com o nome), em versão principal, monocromática e ícone de aplicação.
3. Paleta: cores primária, secundária, de destaque, neutras, de estado (sucesso, aviso, erro, informação),
   com valores hexadecimais, para tema claro e escuro.
4. Tipografia: títulos, texto corrido e números (pontuações, distâncias, cronómetro), com escala de tamanhos.
5. Três ecrãs de amostra: ecrã de ronda no telemóvel, resultado da ronda no telemóvel, ranking no computador.
6. Componentes base: botões (primário, secundário, perigo), campo de texto, cartão, tabela, separadores, aviso.
7. O que tiraste de cada fonte de inspiração e riscos da direção (por exemplo, legibilidade sobre o mapa).

Depois das três direções, para e espera pela minha escolha. Não avances para a fase 2 sem a minha resposta.

Fase 2 (só depois de eu escolher): desenvolve a direção escolhida, com as alterações que eu pedir, até ao
nível de especificação descrito em <formato_final>.
</tarefa>

<formato_final>
Na fase 2, entrega uma especificação exportável com:
- Tokens de design com estes nomes semânticos (valores para claro e escuro):
  color.surface, color.surfaceRaised, color.text, color.textMuted, color.primary, color.onPrimary,
  color.accent, color.border, color.success, color.warning, color.danger, color.info,
  color.mapGuess, color.mapTarget, color.mapLine,
  font.heading, font.body, font.numeric, font.size.* (escala), font.weight.*,
  space.* (escala), radius.*, shadow.*, motion.duration.*, motion.easing.*.
- Logótipo e ícones em SVG (principal, monocromático, favicon, ícone PWA 512 px e máscara).
- Ecrãs de referência para cada ecrã listado em <contexto>, em telemóvel e computador.
- Biblioteca de componentes com estados (normal, foco, ativo, desativado, erro, carregamento).
- Regras de uso: espaçamentos, grelha, iconografia, ilustração e fotografia, tom de voz breve (pt-PT e en).
- Lista de decisões que eu tomei, para registo.
</formato_final>

<qualidade>
Antes de entregar cada fase, verifica e diz-me o resultado: contraste AA cumprido; marcador e linha visíveis
sobre fundos castanhos, verdes, amarelos, azuis, pretos e brancos; tipos de letra com licença livre;
logótipo legível em 16 px. Se algo não cumprir, diz o quê e propõe uma correção.
</qualidade>
```

🎯 Alvo: Claude Design (integrado no Claude). O prompt fixa o contexto, as restrições técnicas do jogo (legibilidade sobre o mapa, AA, PWA, tokens já previstos em `packages/theme`) e obriga a apresentar 3 opções e a parar antes de decidir.
