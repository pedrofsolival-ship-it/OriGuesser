# OriGuesser: Registo de Decisões do Utilizador

**Atualizado em:** 16 de dezembro de 2026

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
| P8 | Esforço dos modelos | Esforço de raciocínio **no máximo `high`** em todos os modelos; nunca `xhigh` nem `max` | 2026-12-16 | P10 |
| P10 | Pilha técnica | **React + Vite**, **MapLibre GL JS**, **Drizzle ORM**, **monorepo pnpm** | 2026-12-16 | P10 |
| P11 | Âmbito da versão 1.0 | **Todo o âmbito pedido**: jogo, administração, moderação, clubes, rankings, perfis, estatísticas e histórico | 2026-12-16 | P11 |
| P12 | Autenticação | **E-mail e palavra-passe**, **ligação mágica por e-mail** e **modo convidado** (sem rankings nem histórico) | 2026-12-16 | P12 |
| P13 | Dados pessoais nas fotografias | **Desfocagem manual** de rostos e matrículas, desenhada no carregamento ou na moderação e aplicada no servidor antes da publicação | 2026-12-16 | P13 |
| D-DESIGN | Controlo do design | **Todo o design e toda a identidade visual são decididos exclusivamente pelo utilizador** | 2026-12-16 | Pedido inicial |
| D-PAPEIS | Papéis dos modelos | Opus 5.5 como arquiteto e planeador; Sonnet 5.5 como orquestrador; restantes modelos como especialistas | 2026-12-16 | Pedido inicial |
| D-LINGUA | Língua | Documentação e comunicação em português europeu; identificadores de código em inglês | 2026-12-16 | Pedido inicial |

Nota: a MapLibre GL JS (P10) foi aprovada com uma ressalva. Se a P2 vier a definir mapas em GeoTIFF com a projeção PT-TM06, o orquestrador deve apresentar ao utilizador a alternativa OpenLayers antes de avançar com `MAP-04`.

## 2. Decisões pendentes

Cada entrada indica as tarefas que bloqueia e a fase em que tem de estar decidida.

### P2. Formato dos mapas de orientação
- **Contexto:** os mapas podem vir de OCAD, do OpenOrienteering Mapper ou do MapCompouser, em vários formatos.
- **Opções:** (a) imagem raster com georreferenciação (world file, KMZ, GeoTIFF); (b) imagem sem georreferenciação, alinhada manualmente por pontos de controlo; (c) ficheiros vetoriais nativos (OCAD/OOM), com risco técnico elevado.
- **Já garantido sem decisão:** o alinhamento manual (b) é implementado de qualquer forma, em `MAP-02` e `MAP-05`.
- **Bloqueia:** `MAP-06`. **Prazo:** antes do fim de F2.

### P14. Variante da licença
- **Opções:** MIT (mais curta e simples) ou Apache-2.0 (inclui proteção explícita de patentes e exige avisos de alteração).
- **Bloqueia:** `ARQ-01` (ficheiro `LICENSE`). **Prazo:** início de F0.

### P15. Fornecedor de e-mail (SMTP)
- **Contexto:** a ligação mágica e a confirmação de conta exigem envio de e-mail fiável.
- **Opções:** serviço europeu de envio transacional, servidor SMTP do clube ou da organização LidOri, ou outro.
- **Bloqueia:** `DEP-02` (só produção; em desenvolvimento usa-se o Mailpit). **Prazo:** F8.

### P16. Retenção de dados e política de privacidade
- **Contexto:** RGPD (Regulamento (UE) 2016/679). Prazos de conservação de contas inativas, originais das fotografias, registos e sessões de convidado.
- **Bloqueia:** `SEG-04`, `AUT-06`. **Prazo:** F8 (os valores são configuráveis até lá).
- **Nota:** a redação jurídica da política de privacidade deve ser validada por uma pessoa com competência jurídica.

### P17. Parâmetros de pontuação por omissão
- **Contexto:** a pontuação é configurável (P6), mas os desafios novos precisam de valores iniciais: pontuação máxima por ronda, raio de tolerância, escala de decaimento em metros e peso do tempo.
- **Bloqueia:** `JOG-02` (valores por omissão). **Prazo:** fim de F3. Até lá, os valores são provisórios e marcados como tal.

### P18. Regras dos rankings
- **Opções a decidir:** rankings por desafio, por clube, global, por época (temporada); critério de desempate; participação de partidas repetidas (só a primeira, a melhor ou a média).
- **Bloqueia:** `RNK-01`. **Prazo:** início de F5.

### P19. Línguas da interface
- **Contexto:** o português europeu é obrigatório. Inglês (eventos internacionais)?
- **Bloqueia:** `UI-04` (apenas a lista de línguas; a infraestrutura de i18n avança). **Prazo:** F3.

### P20. Utilização no telemóvel
- **Opções:** site responsivo apenas; aplicação web progressiva (PWA, instalável); funcionamento sem rede.
- **Bloqueia:** `DEP-01` (configuração PWA). **Prazo:** G-Design.

### P21. Multijogador
- **Opções:** sem multijogador na versão 1.0; desafios síncronos (todos jogam ao mesmo tempo num treino); tempo real com salas.
- **Bloqueia:** nenhuma tarefa da versão 1.0; se aprovado, gera tarefas novas.

### P22. Alojamento de produção
- **Contexto:** recomenda-se alojamento na União Europeia, por causa do RGPD.
- **Opções:** VPS com Docker; plataforma gerida de contentores; infraestrutura do clube ou da LidOri.
- **Bloqueia:** `DEP-02`, `DEP-03`. **Prazo:** início de F8.

### P23. Articulação com o LidOri e o MapCompouser
- **Contexto:** o README prevê uma eventual articulação.
- **Bloqueia:** nenhuma tarefa da versão 1.0. Pode influenciar a P2 e a autenticação partilhada.

### P24. Modelo de organização dos clubes
- **Opções:** os clubes são criados pelo administrador da plataforma; qualquer utilizador pode pedir a criação (com aprovação); clubes com hierarquia (federação, clube, grupo de treino).
- **Bloqueia:** `ADM-07`, `AUT-07`. **Prazo:** início de F6.

## 3. Decisões de design (todas pendentes)

**Nenhum agente pode decidir nem implementar nenhum destes elementos.** A porta **G-Design** (ver `DEVELOPMENT_ROADMAP.md`) é uma sessão com o utilizador para recolher estas decisões. O utilizador pode fornecer referências, imagens, templates ou temas de plataformas externas.

| ID | Elemento | Estado |
|---|---|---|
| DS-01 | Nome visual, logótipo e identidade gráfica (marca OriGuesser e relação com a LidOri) | [PENDENTE] |
| DS-02 | Paleta de cores | [PENDENTE] |
| DS-03 | Tipografia | [PENDENTE] |
| DS-04 | Temas claro e escuro (existência, alternância, preferência do sistema) | [PENDENTE] |
| DS-05 | Estilo visual geral (por exemplo, inspirado na cartografia de orientação ou outro) | [PENDENTE] |
| DS-06 | Layout das páginas e composição do ecrã de jogo (fotografia e mapa) | [PENDENTE] |
| DS-07 | Componentes visuais (botões, cartões, formulários, tabelas, navegação) | [PENDENTE] |
| DS-08 | Animações e transições | [PENDENTE] |
| DS-09 | Iconografia | [PENDENTE] |
| DS-10 | Estilo do marcador do palpite, da linha até ao local correto e do resultado da ronda | [PENDENTE] |
| DS-11 | Referências externas a adotar (temas, templates, plataformas) | [PENDENTE] |

Até haver decisão, a interface usa apenas o tema neutro de desenvolvimento, explicitamente provisório (ver `MASTER_PLAN.md`, ponto 4.9).

## 4. Sugestões do arquiteto (não aprovadas)

| ID | Sugestão | Razão |
|---|---|---|
| S1 | Entregar os três modelos de carregamento de fotografias por etapas dentro da versão 1.0: primeiro administradores (F2), depois moderação (F4), por fim clubes (F6) | Reduz o risco e permite testar o fluxo mais simples primeiro |
| S2 | Alojar a produção na União Europeia | RGPD e proximidade dos utilizadores |
| S3 | Aprovar automaticamente as fotografias de `organizer` e `platform_admin`, mantendo sempre a desfocagem | Menos carga de moderação |
| S4 | Demonstração ao utilizador no fim de cada fase (marco interno), já que a versão 1.0 só é lançada no fim de F8 | Validação precoce com um âmbito extenso |

## 5. Histórico de alterações

| Data | Alteração | Autorizada por |
|---|---|---|
| 2026-12-16 | Criação do registo com as decisões P1 a P13 | Utilizador |
