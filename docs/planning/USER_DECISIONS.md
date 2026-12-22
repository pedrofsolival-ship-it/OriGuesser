# OriGuesser: Registo de Decisões do Utilizador

**Atualizado em:** 22 de dezembro de 2026

## Sumário

Este documento regista todas as decisões que pertencem ao utilizador. Nenhum modelo de IA (incluindo o orquestrador) pode tomar, alterar ou contornar estas decisões. Quando uma tarefa depende de uma decisão **[PENDENTE]**, essa tarefa fica bloqueada até o utilizador decidir.

## Regras de utilização

1. Só o utilizador altera o estado de uma decisão para **[APROVADA]**.
2. O orquestrador pode acrescentar decisões pendentes novas, com contexto, opções e impacto. Não pode escolher uma opção.
3. Cada decisão aprovada indica a data e a origem (pergunta, mensagem ou documento).
4. Uma decisão aprovada só é revista com autorização expressa do utilizador. A revisão fica registada no histórico, no fim deste documento.
5. As perguntas ao utilizador fazem-se **uma de cada vez**, numeradas com o prefixo P (continuando a numeração atual).

## 1. Decisões aprovadas

| ID | Tema | Decisão | Data | Origem |
|---|---|---|---|---|
| P1 | Mapa de resposta | O jogador marca o local num **mapa de orientação** (ISSprOM 2019-2), não num mapa genérico | 2026-12-16 | P1 |
| P3 | Licença | Licença **livre permissiva**; o código é reescrito de raiz; **proibido copiar código do Openguess** (GPL-3.0) | 2026-12-16 | P3 |
| P4 | Origem das fotografias | Podem carregar fotografias: **administradores**, **utilizadores registados (com moderação)** e **organizadores de clube** | 2026-12-16 | P4 |
| P5 | Servidor | **API própria em Node.js/TypeScript (Fastify) + PostgreSQL com PostGIS + armazenamento compatível S3, em Docker** | 2026-12-16 | P5 |
| P6 | Pontuação | **Configurável por desafio** (fórmula e parâmetros escolhidos pelo organizador) | 2026-12-16 | P6 |
| P7 | Modelos de IA | Só a família Claude, **sem o Fable 5.2**: Opus 5.5, Sonnet 5.5 e Haiku 5.5 | 2026-12-16 | P7 e P8 |
| P38 | Versões dos modelos | Utilizar o Opus 5.6 e o Sonnet 5.6 (substituem as versões 5.5 da P7); o Haiku mantém-se no 5.5; continuam excluídos o Fable e os esforços acima de `high` | 2026-12-21 | Pedido do utilizador |
| P39 | Distribuição dos modelos | O **Opus 5.6** faz o desenvolvimento e a revisão, sem multiagentes por omissão; o **Haiku 5.5** faz as tarefas pequenas; o Sonnet deixa de ser usado (altera a P38 e a D-PAPEIS). Esforço `high` nas tarefas críticas e `medium` nas restantes; ultracode só nos cinco momentos do ponto 4 de `MODEL_ASSIGNMENTS.md` | 2026-12-22 | P39 |
| P8 | Esforço dos modelos | Esforço de raciocínio **no máximo `high`** em todos os modelos; nunca `xhigh` nem `max` | 2026-12-16 | P10 |
| P10 | Pilha técnica | **React + Vite**, **MapLibre GL JS**, **Drizzle ORM**, **monorepo pnpm** | 2026-12-16 | P10 |
| P11 | Âmbito da versão 1.0 | **Todo o âmbito pedido**: jogo, administração, moderação, clubes, rankings, perfis, estatísticas e histórico | 2026-12-16 | P11 |
| P12 | Autenticação | **E-mail e palavra-passe**, **ligação mágica por e-mail** e **modo convidado** (sem rankings nem histórico) | 2026-12-16 | P12 |
| P13 | Dados pessoais nas fotografias | **Desfocagem manual** de rostos e matrículas, desenhada no carregamento ou na moderação e aplicada no servidor antes da publicação | 2026-12-16 | P13 |
| P2 | Formato dos mapas | Aceitam-se **imagem + KMZ/KML**, **imagem + world file** (com indicação da projeção, por exemplo PT-TM06/EPSG:3763), **GeoTIFF** e **imagem sem georreferenciação** (alinhamento manual por pontos de controlo) | 2026-12-16 | P2 |
| P2a | Ficheiros nativos | **Não** se importam ficheiros nativos do OCAD nem do OpenOrienteering Mapper (.ocd, .omap, .xmap); os organizadores usam as exportações acima. O guia do organizador descreve o procedimento de exportação | 2026-12-16 | P2a |
| P14 | Variante da licença | **MIT** | 2026-12-16 | P14 |
| P15 | Envio de e-mail | **Serviço transacional com servidores na UE**; o fornecedor concreto é escolhido em F8 | 2026-12-16 | P15 |
| P16 | Retenção de dados (RGPD) | Sessões de convidado: 24 h. Contas inativas: aviso aos 24 meses, apagamento aos 36. Originais das fotografias: enquanto estiverem em uso e até 30 dias após rejeição ou remoção. Registos técnicos: 90 dias. Auditoria: 2 anos. Valores configuráveis; a política de privacidade final é validada por uma pessoa com competência jurídica | 2026-12-16 | P16 |
| P17 | Pontuação por omissão | Perfil **equilibrado**: 5000 pontos por ronda; pontuação máxima até 5 m; acima disso `5000 × 2^(-(d - 5) / 45)`, ou seja, metade dos pontos a 50 m e cerca de 53 pontos a 300 m; sem bónus de tempo. Cada organizador pode alterar por desafio (P6) | 2026-12-16 | P17 |
| P18 | Tentativas nos rankings | Conta a **melhor tentativa** de cada jogador em cada desafio | 2026-12-16 | P18 |
| P18a | Períodos dos rankings | **Ambos**: ranking da **época anual** (reinicia a 1 de janeiro) e ranking **histórico acumulado**, lado a lado | 2026-12-16 | P18a |
| P19 | Línguas da interface | **Português europeu e inglês** | 2026-12-16 | P19 |
| P20 | Utilização no telemóvel | **PWA instalável**; jogar exige ligação à rede | 2026-12-16 | P20 |
| P21 | Multijogador | **Sem multijogador** na versão 1.0 | 2026-12-16 | P21 |
| P22 | Alojamento | **VPS na União Europeia com Docker Compose** | 2026-12-16 | P22 |
| P26 | Rankings de clube e global | **Soma das melhores pontuações** de cada jogador em cada desafio do período | 2026-12-16 | P26 |
| P27 | Fontes da identidade visual (DS-11) | Combinar **referências do utilizador**, **um tema ou template externo**, **a identidade LidOri** e **a cartografia de orientação** | 2026-12-16 | P27 |
| P28 | Identidade LidOri | **Ainda não existe** | 2026-12-16 | P28 |
| P29 | Marca (DS-01) | O OriGuesser terá **marca própria**, desenvolvida pelo utilizador com o **Claude Design**, a partir do prompt `docs/design/CLAUDE_DESIGN_PROMPT.md` | 2026-12-16 | P29 |
| P24 | Criação de clubes | **Qualquer utilizador pede a criação; um `platform_admin` aprova**; quem pede passa a primeiro `org_admin` | 2026-12-16 | P24 |
| P25 | Sugestões do arquiteto | Aprovadas **S1**, **S3** e **S4** (ver ponto 4) | 2026-12-16 | P25 |
| P31 | Organização do código | **Um ramo e um PR por tarefa**, a partir do `main` | 2026-12-16 | P31 |
| P32 | Execução do `shared` pela API | Ferramenta de execução (tsx) em desenvolvimento e empacotador (esbuild) em produção; o `shared` exporta a fonte TypeScript | 2026-12-16 | P32 (recomendação do arquiteto aceite) |
| P33 | Servidor S3 de desenvolvimento | **chainguard/minio** (imagens fixadas por digest, porque só há etiquetas `latest`); cliente `chainguard/minio-client`; o `minio/minio` oficial não está acessível no Docker Hub (consulta de 2026-12-16) | 2026-12-16 | P33 |
| P34 | Versão de Node alvo | **Node 26** (LTS ativa desde 2026-10-28, suporte até 2029-04-30, segundo o calendário oficial do Node.js) | 2026-12-16 | P34 |
| P35 | `engines.node` | Alvo **Node 26** (`.nvmrc` e CI); mínimo suportado `>=22.22.2` (exigido por `react-router` e `jsdom`) enquanto o `engine-strict` estiver ativo | 2026-12-16 | P35 (recomendação do arquiteto aceite ao integrar o PR #13) |
| D-DESIGN | Controlo do design | **Todo o design e toda a identidade visual são decididos exclusivamente pelo utilizador** | 2026-12-16 | Pedido inicial |
| D-PAPEIS | Papéis dos modelos | Opus como arquiteto, orquestrador, programador e revisor; Haiku para tarefas pequenas (revista pela P39; até 2026-12-21 o orquestrador era o Sonnet) | 2026-12-22 | Pedido inicial, revisto na P39 |
| D-LINGUA | Língua | Documentação e comunicação em português europeu; identificadores de código em inglês | 2026-12-16 | Pedido inicial |


Nota: o GeoTIFF e o world file são convertidos no servidor (biblioteca `proj4`) em pontos de controlo WGS84. Por isso a MapLibre GL JS (P10) mantém-se adequada e não é preciso reavaliar o OpenLayers.

## 2. Decisões pendentes

A próxima pergunta ao utilizador usa o número **P40**.

### P23. Articulação com o LidOri e o MapCompouser
- **Contexto:** o README prevê uma eventual articulação.
- **Bloqueia:** nenhuma tarefa da versão 1.0. Pode influenciar, no futuro, a importação de mapas e uma autenticação partilhada.

### P30. Aprovação da especificação de design (marco MD) [APROVADA em 2026-12-16, incluindo N1 e N2]
- **Contexto:** a sessão de design entregou a direção B, «Baliza» (`design/`). O `docs/design/DESIGN_SPEC.md` consolida-a, com origem de cada valor e duas adaptações técnicas propostas (N1: prefixo `--og-*`; N2: tipos de letra alojados localmente).
- **Resultado:** aprovada. Desbloqueia UI-11 a UI-14 e TST-04.

## 3. Decisões de design (aprovadas na P30)

**Nenhum agente pode decidir nem implementar nenhum destes elementos.** A porta **G-Design** (ver `DEVELOPMENT_ROADMAP.md`) é uma sessão com o utilizador para recolher estas decisões. O utilizador pode fornecer referências, imagens, templates ou temas de plataformas externas.

| ID | Elemento | Estado |
|---|---|---|
| DS-01 | Nome visual, logótipo e identidade gráfica | Direção B «Baliza» (sessão de design, D1 e D2); [APROVADA: P30] |
| DS-02 | Paleta de cores | Paleta da direção B (P-4); [APROVADA: P30] |
| DS-03 | Tipografia | Archivo, Atkinson Hyperlegible, JetBrains Mono; [APROVADA: P30] |
| DS-04 | Temas claro e escuro (existência, alternância, preferência do sistema) | Claro e escuro, automático e escolha manual (D6); [APROVADA: P30] |
| DS-05 | Estilo visual geral (por exemplo, inspirado na cartografia de orientação ou outro) | Estilo «baliza» (P-6); [APROVADA: P30] |
| DS-06 | Layout das páginas e composição do ecrã de jogo (fotografia e mapa) | Ecrãs do quadro de design; administração compacta no telemóvel (D5); [APROVADA: P30] |
| DS-07 | Componentes visuais (botões, cartões, formulários, tabelas, navegação) | Componentes do quadro de design; anel de foco (P-2); [APROVADA: P30] |
| DS-08 | Animações e transições | Tokens `motion.*`; [APROVADA: P30] |
| DS-09 | Iconografia | Ícones da aplicação (P-3, P-5); ícones de interface por definir; [APROVADA: P30] |
| DS-10 | Estilo do marcador do palpite, da linha até ao local correto e do resultado da ronda | Mini-baliza, anel, pontilhado, contorno duplo (P-1); [APROVADA: P30] |
| DS-11 | Referências externas a adotar (temas, templates, plataformas) | Nenhum tema externo adotado; [APROVADA: P30] |

Detalhe e origem de cada valor: `docs/design/DESIGN_SPEC.md`. A UI-11 aplica estes valores no tema «Baliza» (`packages/theme/src/themes/baliza.ts`).

## 4. Sugestões do arquiteto

| ID | Sugestão | Estado |
|---|---|---|
| S1 | Entregar os três modelos de carregamento de fotografias por etapas dentro da versão 1.0: primeiro administradores (F2), depois moderação (F4), por fim clubes (F6) | [APROVADA: P25] |
| S2 | Alojar a produção na União Europeia | Coberta pela P22 |
| S3 | Aprovar automaticamente as fotografias de `organizer` e `platform_admin`, mantendo sempre a desfocagem | [APROVADA: P25] |
| S4 | Demonstração ao utilizador no fim de cada fase (marco interno), antes de avançar para a seguinte | [APROVADA: P25] |

## 5. Histórico de alterações

| Data | Alteração | Autorizada por |
|---|---|---|
| 2026-12-16 | Criação do registo com as decisões P1 a P13 | Utilizador |
| 2026-12-16 | Registo das decisões P2, P2a, P14 a P22 e P24 a P26; restam pendentes a P23 e as DS-01 a DS-11 | Utilizador |
| 2026-12-16 | Registo das decisões P27 a P29 (fontes da identidade visual e marca própria) | Utilizador |
| 2026-12-16 | Integração da sessão de design (PR #2, direção B) e redação do `DESIGN_SPEC.md`; DS-01 a DS-11 com proposta, à espera de aprovação (P30) | Utilizador (decisões da sessão de design) |
| 2026-12-16 | Aprovação do `DESIGN_SPEC.md` (P30): DS-01 a DS-11 aprovadas, com N1 e N2; marco MD atingido | Utilizador |
| 2026-12-16 | P31 (ARQ-01 num ramo próprio, um PR por tarefa) e P32 (execução do `shared` pela API: ferramenta de execução e empacotador, tsx em desenvolvimento e esbuild na produção, mantendo as exportações do `shared` na fonte; registo em ADR na ARQ-05) | Utilizador |
| 2026-12-16 | P33 (chainguard/minio) e P34 (Node 26) | Utilizador |
| 2026-12-21 | Aprovação da demonstração da F0 (P36), arranque da BD-01 e passagem para o Opus 5.6 e o Sonnet 5.6 (P38) | Utilizador |
| 2026-12-22 | P39: Opus 5.6 em todo o desenvolvimento e Haiku 5.5 nas tarefas pequenas, sem multiagentes por omissão; revisão da P38 e da D-PAPEIS | Utilizador |
| 2026-12-22 | P41: autorizada a integração do PR #19; as contas (AUT-03 a AUT-06) ficam em pausa e o desenvolvimento passa para o site visível (UI-01, UI-03, MAP-04 e JOG-01 com dados de demonstração) | Utilizador |
| 2026-12-22 | P42: UI-11 antecipada, para que as primeiras páginas usem já o design aprovado (interpretação do pedido da P41) | Utilizador (por interpretação, a confirmar) |
| 2026-12-22 | P43: ainda não há um mapa de orientação real; avança-se com a parte do servidor (MAP-01, BD-02 a BD-05 e JOG-02 a JOG-05, no que não depende de contas) sobre o mapa fictício | Utilizador |
| 2026-12-22 | P44: autorizada a integração do PR #21 | Utilizador |
| 2026-12-22 | P45: avançar com os mapas e fotografias, na parte que não depende de contas (MAP-02, MAP-03, MAP-06 e FOT-01 a FOT-04) | Utilizador |
| 2026-12-22 | P46: autorizada a integração do PR #22 e o avanço para a segunda entrega (KMZ e GeoTIFF, MAP-06) | Utilizador |
| 2026-12-22 | P47: PR #23 integrado diretamente no GitHub | Utilizador |
| 2026-12-22 | P48: avançar para a terceira entrega (ecrãs para alinhar o mapa, desfocar e posicionar fotografias), como ferramenta local que prepara a pasta a carregar | Utilizador |
| 2026-12-22 | P49: autorizada a integração do PR #24 | Utilizador |
| 2026-12-22 | P50: preparar a publicação de teste (imagens de produção, HTTPS, segurança, cópias de segurança e instruções); o servidor e o domínio escolhem-se no fim | Utilizador |
