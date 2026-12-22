# OriGuesser: Quadro de Estado

**Atualizado em:** 22 de dezembro de 2026 · **Fase atual:** F1 (dados e autenticação), com o site (P41) e o motor de jogo (P43) e o tratamento de imagens (P45) antecipados · **Último marco:** M0 (fundações), 2026-12-16

## Sumário

Quadro de trabalho da sessão principal (Opus 5.6). Regista o estado de cada tarefa, as reservas de ficheiros, os bloqueios e a passagem de testemunho entre sessões. Os estados estão definidos em `ORCHESTRATOR_GUIDE.md`, ponto 3.

## 1. Marcos

| Marco | Descrição | Estado | Data |
|---|---|---|---|
| M0 | Fundações | atingido | 2026-12-16 (CI verde com PostGIS; `check.sh` do Docker verde) |
| M1 | Contas e papéis | por atingir | |
| M2 | Mapas e fotografias | por atingir | |
| M3 | Partida jogável (sem design) | por atingir | |
| MD | Design aprovado pelo utilizador | atingido | 2026-12-16 (P30) |
| M4 | Administração e moderação | por atingir | |
| M5 | Rankings, perfis e estatísticas | por atingir | |
| M6 | Clubes | por atingir | |
| M7 | Interface final aprovada | por atingir | |
| M8 | Versão 1.0 em produção | por atingir | |

## 2. Reservas de ficheiros ativas

| Tarefa | Agente (modelo) | Ramo | Ficheiros e diretórios reservados | Desde |
|---|---|---|---|---|
| (nenhuma) | | | | |

## 3. Decisões pendentes que bloqueiam trabalho

| Decisão | Bloqueia | Prazo (fase) |
|---|---|---|
| (nenhuma) | | |

As decisões DS-01 a DS-11 foram aprovadas na P30. Todas as outras decisões que bloqueavam tarefas (P2, P14 a P22, P24 a P26) já estão aprovadas. A P23 não bloqueia nenhuma tarefa da versão 1.0.

## 4. Tarefas

| Tarefa | Título | Modelo | Estado | Ramo | Notas |
|---|---|---|---|---|---|
| ARQ-01 | Monorepo e configuração base | Sonnet (medium) | concluída | | PR #4 |
| ARQ-02 | Pacote partilhado (contratos e utilitários) | Opus (high) | concluída | | PR #5, integrada com o PR #4 |
| ARQ-03 | Docker para desenvolvimento | Haiku (medium) | concluída | | PR #9 |
| ARQ-04 | Integração contínua | Haiku (medium) | concluída | | PR #11 |
| ARQ-05 | Convenções e registos de decisão | Sonnet (medium) | concluída | | PR #6; falta o teste de ligações (ARQ-05a) |
| ARQ-06 | Estrutura do tema (sem design) | Sonnet (medium) | concluída | | PR #7 |
| ARQ-07 | Esqueleto da aplicação web | Sonnet (medium) | concluída | | PR #10; subtarefa Node 26 e ESLint: PR #13 |
| ARQ-08 | Esqueleto da API | Sonnet (high) | concluída | | PR #15 |
| BD-01 | Esquema do núcleo | Opus (high) | concluída |  | PR #19; revisão independente, com as correções incluídas |
| BD-02 | Esquema de mapas | Opus (high) | concluída | | PR #21 |
| BD-03 | Esquema de fotografias e moderação | Opus (high) | em curso | | tabelas de fotografias (PR #21) e de regiões de desfocagem (PR #22); falta o histórico de moderação |
| BD-04 | Esquema de jogo | Opus (high) | concluída | | PR #21 |
| BD-05 | Dados de demonstração e fábricas | Haiku (medium) | em curso | | PR #21; faltam as contas e os clubes de demonstração |
| BD-06 | Índices e vistas para rankings e estatísticas | Opus (high) | por iniciar | |  |
| AUT-01 | Registo e login com e-mail e palavra-passe | Opus (high) | concluída |  | PR #19; revisão independente, com as correções incluídas |
| AUT-02 | Confirmação de e-mail e recuperação de palavra-passe | Opus (high) | concluída |  | PR #19; revisão independente, com as correções incluídas |
| AUT-03 | Ligação mágica por e-mail | Opus (high) | por iniciar |  | em pausa por decisão do utilizador (P41) |
| AUT-04 | Modo convidado | Opus (medium) | em curso | | sessão de convidado no PR #21 (P43); a conversão em conta continua em pausa (P41) |
| AUT-05 | Autorização por papéis | Opus (high) | por iniciar |  | em pausa por decisão do utilizador (P41) |
| AUT-06 | Gestão de conta e direitos RGPD | Opus (high) | por iniciar |  | em pausa por decisão do utilizador (P41) |
| AUT-07 | Convites e adesão a clubes | Opus (high) | por iniciar | |  |
| MAP-01 | Módulo de georreferenciação | Opus (high) | concluída | | PR #21 |
| MAP-02 | Importação de mapas e alinhamento por pontos de controlo (API) | Opus (medium) | em curso | | carregamento por comando no PR #22 (`infra/content/README.md`); as rotas dependem dos papéis (AUT-05) |
| MAP-03 | Derivados da imagem do mapa | Opus (medium) | concluída | | PR #22; ver ADR-0003 |
| MAP-04 | Componente de vista do mapa de orientação | Opus (high) | em curso | claude/compassionate-galileo-3ddaym | antecipada (P41) com um mapa fictício; faltam a ligação ao `GeoTransform` (MAP-01), os derivados da imagem (MAP-03) e o teste Playwright |
| MAP-05 | Ferramenta de alinhamento manual (interface funcional) | Opus (medium) | em curso | | PR #24, como ferramenta local (`pnpm content:prepare`); na área de administração depende dos papéis (AUT-05); falta o teste Playwright |
| MAP-06 | Adaptadores de formatos de georreferenciação | Opus (high) | em revisão | | PR #23; KMZ e GeoTIFF verificados com o GDAL e com o formato do OpenOrienteering Mapper. **Falta ensaiar com exportações reais do OCAD e do Mapper** |
| FOT-01 | Upload de fotografias e abstração de armazenamento | Opus (high) | em curso | | armazenamento e verificação do tipo no PR #22; faltam a rota (AUT-05) e o HEIC |
| FOT-02 | Extração de metadados EXIF | Opus (medium) | concluída | | PR #22 |
| FOT-03 | Derivados sem EXIF | Opus (high) | concluída | | PR #22; um só tamanho, em WebP (ADR-0003) |
| FOT-04 | Desfocagem de regiões (API) | Opus (high) | em curso | | retângulos aplicados no servidor no PR #22; as rotas dependem dos papéis (AUT-05) |
| FOT-05 | Editor de desfocagem (interface funcional) | Opus (medium) | em curso | | PR #24, na ferramenta local; falta o teste Playwright e a utilização no carregamento e na moderação |
| FOT-06 | Posicionamento manual da fotografia | Opus (medium) | em curso | | PR #24, na ferramenta local; falta o registo de quem alterou a posição |
| FOT-07 | Submissão de fotografias por jogadores | Opus (medium) | por iniciar | |  |
| JOG-01 | Estratégias de pontuação | Opus (high) | concluída | | PR #20 |
| JOG-02 | Gestão de desafios (API) | Opus (medium) | em curso | | lista de desafios públicos no PR #21; a gestão depende dos papéis (AUT-05) |
| JOG-03 | Motor de partida | Opus (high) | concluída | | PR #21; o resumo é `GET /games/:id` |
| JOG-04 | Proteções contra batota | Opus (high) | concluída | | PR #21; imagens servidas pela API só a quem joga, em vez de endereços assinados |
| JOG-05 | Jogo como convidado | Opus (medium) | concluída | | PR #21 |
| UI-01 | Fluxo de jogo funcional (sem design) | Opus (medium) | em curso | | ligada à API no PR #21; falta o teste Playwright |
| UI-02 | Páginas de autenticação (funcionais) | Opus (medium) | por iniciar | |  |
| UI-03 | Navegação e estrutura de páginas | Opus (medium) | em curso | claude/compassionate-galileo-3ddaym | antecipada (P41); faltam as rotas protegidas por papel (AUT-05) e a página de erro |
| UI-04 | Infraestrutura de internacionalização | Haiku (medium) | por iniciar | |  |
| UI-05 | Acessibilidade base | Opus (medium) | por iniciar | |  |
| UI-10 | Recolha das decisões de design (porta G-Design) | Sonnet (high) | concluída | | `DESIGN_SPEC.md` aprovado (P30) |
| UI-11 | Aplicação dos tokens aprovados | Opus (medium) | concluída | | PR #20; inclui o tema escuro por preferência do sistema |
| UI-12 | Layouts e componentes aprovados | Opus (medium) | por iniciar | |  |
| UI-13 | Animações e transições aprovadas | Opus (medium) | por iniciar | |  |
| UI-14 | Temas claro e escuro | Haiku (medium) | por iniciar |  | o tema escuro já existe (UI-11); falta a escolha manual |
| ADM-01 | Gestão de mapas | Opus (medium) | por iniciar | |  |
| ADM-02 | Gestão de fotografias | Opus (medium) | por iniciar | |  |
| ADM-03 | Fila de moderação | Opus (medium) | por iniciar | |  |
| ADM-04 | Gestão de desafios e pontuação | Opus (medium) | por iniciar | |  |
| ADM-05 | Gestão de utilizadores e papéis | Opus (high) | por iniciar | |  |
| ADM-06 | Registo de auditoria | Opus (medium) | por iniciar | |  |
| ADM-07 | Gestão de clubes e membros | Opus (high) | por iniciar | |  |
| RNK-01 | Cálculo de rankings | Opus (high) | por iniciar | |  |
| RNK-02 | API de rankings | Opus (medium) | por iniciar | |  |
| RNK-03 | Perfis públicos | Opus (medium) | por iniciar | |  |
| RNK-04 | Interface de rankings e perfis | Opus (medium) | por iniciar | |  |
| EST-01 | Histórico de partidas | Opus (medium) | por iniciar | |  |
| EST-02 | Estatísticas pessoais | Opus (medium) | por iniciar | |  |
| EST-03 | Estatísticas por desafio | Opus (medium) | por iniciar | |  |
| EST-04 | Interface de histórico e estatísticas | Opus (medium) | por iniciar | |  |
| TST-01 | Infraestrutura de testes | Sonnet (high) | concluída |  | PR #17; falta a TST-01a (teste antigo) |
| TST-02 | Testes ponta a ponta | Opus (medium) | por iniciar | |  |
| TST-03 | Matriz de autorização | Opus (high) | por iniciar | |  |
| TST-04 | Regressão visual | Haiku (medium) | por iniciar | |  |
| TST-05 | Testes de carga leves | Haiku (medium) | por iniciar | |  |
| SEG-01 | Cabeçalhos, CSP, CORS e CSRF | Opus (high) | em curso | claude/compassionate-galileo-3ddaym | antecipada (P50): cabeçalhos e CSP no Caddy (ADR-0004); falta o teste E2E automático com a CSP ativa |
| SEG-02 | Limites de pedidos e uploads seguros | Opus (high) | por iniciar | |  |
| SEG-03 | Auditoria de segurança | Opus (high) | por iniciar | |  |
| SEG-04 | Proteção de dados (RGPD) | Opus (high) | por iniciar | |  |
| SEG-05 | Otimização de desempenho | Opus (high) | por iniciar | |  |
| DEP-01 | Imagens Docker de produção | Opus (medium) | em curso | claude/compassionate-galileo-3ddaym | antecipada (P50): imagens e ensaio na CI; falta a instalação como aplicação (PWA) |
| DEP-02 | Pipeline de deploy | Opus (high) | em curso | claude/compassionate-galileo-3ddaym | antecipada (P50): instalação, atualização e reposição de versão por comando (`docs/ops/DEPLOY.md`); **falta o servidor e o domínio, a escolher pelo utilizador** |
| DEP-03 | Backups e restauro | Opus (medium) | em revisão | claude/compassionate-galileo-3ddaym | antecipada (P50): cópias cifradas e reposição ensaiada (`docs/ops/BACKUP.md`) |
| DEP-04 | Observabilidade | Haiku (medium) | por iniciar | |  |
| DEP-05 | Manuais de utilizador e de administração | Opus (medium) | por iniciar | |  |
| DEP-06 | Documentação técnica | Haiku (medium) | por iniciar | |  |

Nota: o orquestrador muda o estado para `pronta` quando as dependências técnicas estiverem cumpridas.

## 5. Registo de integrações

| Data | Tarefa | Commit de integração | Testes completos | Observações |
|---|---|---|---|---|
| | | | | |

## 6. Passagem de testemunho

Atualizar no fim de cada sessão.

- **Onde parou:** BD-01 e AUT-01 revistas e corrigidas; AUT-02 implementada e testada. Todas no PR #19, por integrar. A pedido do utilizador (2026-12-22), o trabalho segue na mesma sessão e no mesmo PR, em vez de um PR por tarefa (P31).
- **Decisão da AUT-02:** confirmar o e-mail exige também a palavra-passe do registo, para que ninguém ganhe acesso a uma conta criada com o e-mail de outra pessoa. A recuperação da palavra-passe também confirma o e-mail. Ver `apps/api/src/modules/auth/recovery.ts`.
- **A ter em conta na UI-02:** os e-mails apontam para `/entrar`, `/confirmar-email`, `/recuperar-palavra-passe` e `/nova-palavra-passe` (`WEB_PATHS`), com o token no fragmento (`#token=`). A página lê-o e envia-o num `POST`.
- **A ter em conta na AUT-03:** pelo mesmo motivo, entrar por ligação mágica numa conta por confirmar deve apagar a palavra-passe registada.
- **A ter em conta na AUT-05:** recusar papéis de contas com `deleted_at`; a base de dados não o impede.
- **A ter em conta na AUT-06:** anonimizar uma conta não apaga em cascata; é preciso apagar as sessões, os papéis e os tokens (estes também pelo e-mail). Ver `apps/api/src/db/schema/core.ts`.
- **A ter em conta na DEP (produção):** definir `APP_ORIGIN` (https), `SMTP_URL`, `MAIL_FROM` e `TRUSTED_PROXIES` com o endereço do proxy inverso. Os limites de pedidos contam-se em memória, por processo.
- **A ter em conta na SEG:** a política de palavras-passe não recusa as mais comuns (por exemplo, `password1234`); falta escolher uma lista.
- **A decidir na ADM-07:** se o nome do clube tem de ser único. A BD-01 não o impõe.
- **Perguntas abertas ao utilizador:** nenhuma.
- **Próximas tarefas:** AUT-03 (Opus, `high`); ARQ-05a, verificação de ligações internas (Haiku); TST-01a (teste antigo).
