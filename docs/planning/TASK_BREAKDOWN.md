# OriGuesser: Decomposição de Tarefas

**Versão:** 1.2 (22 de dezembro de 2026)

## Sumário

Este documento descreve as 80 tarefas da versão 1.0, distribuídas pelas 13 áreas pedidas. Para cada tarefa indica o identificador, a descrição, o objetivo, a prioridade, a complexidade, o modelo recomendado, as dependências, os ficheiros envolvidos, o resultado esperado, os critérios de aceitação e os testes necessários. A justificação de cada modelo está em `MODEL_ASSIGNMENTS.md` e os prompts prontos a usar em `AGENT_PROMPTS.md`.

## Legenda

| Campo | Valores |
|---|---|
| Prioridade (MoSCoW) | **M** (*must*, obrigatória), **S** (*should*, importante), **C** (*could*, desejável) |
| Complexidade | **S** (até meio dia), **M** (1 a 2 dias), **L** (3 a 5 dias), **XL** (mais de 5 dias; deve ser subdividida pelo orquestrador) |
| Modelo | **Opus** (Opus 5.6) e **Haiku** (Haiku 5.5); esforço entre parêntesis, no máximo `high` (P8 e P39). As tarefas concluídas em F0 conservam o modelo que as executou |
| Selos | `[VISUAL]` só depois do marco MD (G-Design); `[BLOQ: Pxx]` bloqueada até à decisão Pxx |

## Critérios comuns a todas as tarefas (Definição de Concluído)

Aplicam-se a todas as tarefas, além dos critérios específicos:

1. `pnpm lint`, `pnpm typecheck` e `pnpm test` passam sem erros.
2. Há testes novos para o comportamento novo, que falhariam sem a alteração.
3. Não há código copiado do Openguess.
4. Não há valores visuais (cores, tipos de letra, espaçamentos de identidade, animações) fora do tema neutro, salvo nas tarefas `[VISUAL]`.
5. O texto da interface passa pelo i18n, em português europeu.
6. As entradas da API são validadas com zod e os erros seguem o formato `{ error: { code, message, details? } }`.
7. Não há dependências novas sem justificação no relatório da tarefa.
8. A revisão foi feita pelo Opus 5.6 numa sessão nova, sem o contexto de quem escreveu o código (P39), e aprovada.
9. Os documentos afetados (ADR, OpenAPI, `STATUS.md`) estão atualizados.

## Resumo por área

| Área | Tarefas | Quantidade |
|---|---|---|
| 1. Arquitetura e configuração inicial | ARQ-01 a ARQ-08 | 8 |
| 2. Base de dados e backend | BD-01 a BD-06 | 6 |
| 3. Autenticação e gestão de utilizadores | AUT-01 a AUT-07 | 7 |
| 4. Mapas interativos e geolocalização | MAP-01 a MAP-06 | 6 |
| 5. Fotografias e metadados GPS | FOT-01 a FOT-07 | 7 |
| 6. Sistema de jogo e pontuação | JOG-01 a JOG-05 | 5 |
| 7. Interface e experiência de utilização | UI-01 a UI-05, UI-10 a UI-14 | 10 |
| 8. Painel de administração | ADM-01 a ADM-07 | 7 |
| 9. Rankings e perfis | RNK-01 a RNK-04 | 4 |
| 10. Estatísticas e histórico | EST-01 a EST-04 | 4 |
| 11. Testes e controlo de qualidade | TST-01 a TST-05 | 5 |
| 12. Segurança e otimização | SEG-01 a SEG-05 | 5 |
| 13. Deploy e documentação | DEP-01 a DEP-06 | 6 |
| **Total** | | **80** |

---

## 1. Arquitetura e configuração inicial

### ARQ-01. Monorepo e configuração base
- **Descrição:** criar o monorepo pnpm com `apps/web`, `apps/api`, `packages/shared` e `packages/theme` vazios, TypeScript em modo estrito, ESLint, Prettier, EditorConfig, `.gitignore`, `.nvmrc` (Node LTS) e ficheiro `LICENSE`.
- **Objetivo:** dar uma base comum, para que os agentes trabalhem com as mesmas regras.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Sonnet (medium)
- **Dependências:** nenhuma
- **Ficheiros:** `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `eslint.config.js`, `.prettierrc`, `.editorconfig`, `.nvmrc`, `LICENSE`, `*/package.json`, `*/tsconfig.json`
- **Resultado esperado:** `pnpm install` funciona; os scripts `lint`, `typecheck`, `test`, `build` e `format` existem na raiz e em cada pacote.
- **Critérios de aceitação:** modo `strict` ativo em todos os pacotes; importação de `@origuesser/shared` funciona a partir de `apps/web` e de `apps/api`; ficheiro `LICENSE` com a licença MIT (P14) e campo `license: "MIT"` em todos os `package.json`.
- **Testes:** um teste mínimo (*smoke test*) por pacote em Vitest; `pnpm lint` falha num ficheiro de teste com um erro intencional (verificado e depois removido).

### ARQ-02. Pacote partilhado (contratos e utilitários)
- **Descrição:** estruturar `packages/shared` com `contracts/` (esquemas zod), `geo/`, `georef/`, `scoring/`, `errors/` e `i18n-keys/`; definir o formato de erro da API e os tipos base (`LatLng`, `PixelPoint`, `UserRole`, identificadores).
- **Objetivo:** ter uma fonte única de verdade para os tipos e regras usados pela web e pela API.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** ARQ-01
- **Ficheiros:** `packages/shared/src/**`
- **Resultado esperado:** pacote compilável, com exportações públicas documentadas e `haversineMeters` implementada.
- **Critérios de aceitação:** `haversineMeters` com erro inferior a 0,5 % face a valores de referência; tipos exportados sem `any`; ADR-0002 descreve as convenções dos contratos.
- **Testes:** unitários de `haversineMeters` (casos conhecidos, antípodas, distância zero); testes dos esquemas base.

### ARQ-03. Docker para desenvolvimento
- **Descrição:** `docker-compose.dev.yml` com PostgreSQL 16 e PostGIS, MinIO (com *bucket* criado ao arrancar) e Mailpit; `.env.example`.
- **Objetivo:** ambiente local reproduzível para todos os agentes.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Haiku (medium)
- **Dependências:** ARQ-01
- **Ficheiros:** `infra/docker/docker-compose.dev.yml`, `.env.example`, `infra/docker/README.md`
- **Resultado esperado:** `docker compose up` arranca os três serviços com *health checks*.
- **Critérios de aceitação:** a extensão PostGIS está ativa; o MinIO aceita escrita com as credenciais de exemplo; o Mailpit está acessível; não há segredos reais versionados.
- **Testes:** script `infra/docker/check.sh` que verifica os três serviços (executado em CI na ARQ-04).

### ARQ-04. Integração contínua
- **Descrição:** fluxo de trabalho do GitHub Actions com instalação em cache, lint, typecheck, testes unitários, testes de integração com serviços Docker e build.
- **Objetivo:** impedir integrações que partam o projeto.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Haiku (medium)
- **Dependências:** ARQ-01, ARQ-03
- **Ficheiros:** `.github/workflows/ci.yml`
- **Resultado esperado:** CI corre em cada push e em cada PR.
- **Critérios de aceitação:** CI a verde no ramo principal; falha quando um teste falha (verificado com um PR de teste).
- **Testes:** execução real do fluxo no PR.

### ARQ-05. Convenções e registos de decisão
- **Descrição:** `CONTRIBUTING.md` (convenções da secção 4.11 do `MASTER_PLAN.md`, Conventional Commits, nomes de ramos por tarefa), modelo de ADR e ADR-0001 (arquitetura).
- **Objetivo:** regras escritas que os agentes consultam antes de programar.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Sonnet (medium)
- **Dependências:** ARQ-01
- **Ficheiros:** `CONTRIBUTING.md`, `docs/adr/0000-template.md`, `docs/adr/0001-architecture.md`
- **Resultado esperado:** documentação de convenções completa.
- **Critérios de aceitação:** coerente com o `MASTER_PLAN.md`; em português europeu; sem decisões novas não aprovadas.
- **Testes:** verificação de ligações internas (script de *link check* em CI).

### ARQ-06. Estrutura do tema (sem design)
- **Descrição:** criar `packages/theme` com o esquema de tokens (nomes semânticos: `color.surface`, `color.text`, `space.*`, `radius.*`, `font.*`, `motion.*`), a geração de variáveis CSS `--og-*` e **um único tema neutro de desenvolvimento**, marcado como provisório.
- **Objetivo:** permitir aplicar mais tarde o design do utilizador só pela troca de valores.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Sonnet (medium)
- **Dependências:** ARQ-01
- **Ficheiros:** `packages/theme/src/tokens.ts`, `packages/theme/src/themes/dev-neutral.ts`, `packages/theme/src/css.ts`
- **Resultado esperado:** CSS gerado com as variáveis; mecanismo de troca de tema (`data-theme`).
- **Critérios de aceitação:** o tema neutro usa apenas escala de cinzentos e tipografia do sistema; o ficheiro tem o comentário `PROVISIONAL: not an approved design`; não existe nenhuma escolha de identidade visual.
- **Testes:** unitário: todos os tokens do esquema têm valor no tema; a troca de tema altera as variáveis.

### ARQ-07. Esqueleto da aplicação web
- **Descrição:** Vite, React e TypeScript, React Router, TanStack Query, cliente HTTP tipado com os contratos de `shared`, biblioteca de componentes *headless* (provisória: Radix Primitives), estrutura `features/`.
- **Objetivo:** base funcional da interface sem decisões visuais.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Sonnet (medium)
- **Dependências:** ARQ-02, ARQ-06
- **Ficheiros:** `apps/web/**`
- **Resultado esperado:** aplicação arranca com uma página inicial vazia e o tema neutro.
- **Critérios de aceitação:** o cliente de API trata erros no formato comum; `pnpm --filter web build` produz o bundle.
- **Testes:** Vitest e Testing Library: renderização da raiz; teste do cliente de API com respostas simuladas.

### ARQ-08. Esqueleto da API
- **Descrição:** Fastify com configuração validada (zod sobre `process.env`), logging estruturado (pino), tratamento de erros comum, *health check* `/health`, registo de módulos, ligação ao Drizzle, geração de OpenAPI a partir dos esquemas.
- **Objetivo:** base da API onde os módulos se registam.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Sonnet (high)
- **Dependências:** ARQ-02, ARQ-03
- **Ficheiros:** `apps/api/src/app.ts`, `apps/api/src/config.ts`, `apps/api/src/plugins/**`, `apps/api/src/db/**`
- **Resultado esperado:** `GET /health` responde com o estado da base de dados.
- **Critérios de aceitação:** a configuração inválida impede o arranque com uma mensagem clara; os erros nunca expõem *stack traces* em produção; o OpenAPI é servido em `/docs` apenas em desenvolvimento.
- **Testes:** `fastify.inject` para `/health` e para o tratamento de erros.

## 2. Base de dados e backend

### BD-01. Esquema do núcleo
- **Descrição:** tabelas `users`, `sessions`, `auth_tokens` (ligação mágica, confirmação, recuperação), `organizations`, `memberships` (papel por organização), `platform_roles`; migração inicial.
- **Objetivo:** suportar contas, sessões, papéis e clubes.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** ARQ-08
- **Ficheiros:** `apps/api/src/db/schema/core.ts`, `infra/db/migrations/0000_citext.sql` e `0001_core.sql` (com reversão em `down/`), `apps/api/scripts/*rollback*`, `infra/db/README.md`
- **Resultado esperado:** migração aplicável e reversível.
- **Critérios de aceitação:** e-mail único sem distinção de maiúsculas (`citext`); os tokens só guardam o hash; chaves estrangeiras com `ON DELETE` coerente com o apagamento de conta (RGPD); índices nas colunas de pesquisa.
- **Testes:** integração com Testcontainers: aplicar e reverter a migração; restrições de unicidade.

### BD-02. Esquema de mapas
- **Descrição:** tabelas `orienteering_maps` (nome, escala, norma ISSprOM/ISOM, organização, ficheiro, dimensões em píxeis, extensão `geometry(Polygon, 4326)`) e `map_control_points` (píxel e ponto WGS84).
- **Objetivo:** guardar mapas e a sua georreferenciação.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (high)
- **Dependências:** BD-01
- **Ficheiros:** `apps/api/src/db/schema/maps.ts`, migração seguinte
- **Resultado esperado:** tabelas com índices espaciais GiST.
- **Critérios de aceitação:** a extensão do mapa é recalculada quando os pontos de controlo mudam; a norma é um `enum` que admite ISOM, para a futura floresta.
- **Testes:** integração: inserir um mapa e consultar se um ponto está dentro (`ST_Contains`).

### BD-03. Esquema de fotografias e moderação
- **Descrição:** tabelas `photos` (autor, mapa, ponto `geometry(Point, 4326)`, direção, data, origem da posição `exif` ou `manual`, estado `pending`, `approved` ou `rejected`, chaves de armazenamento do original e dos derivados), `photo_blur_regions` e `moderation_events`.
- **Objetivo:** suportar o fluxo de fotografias com desfocagem e moderação.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** BD-02
- **Ficheiros:** `apps/api/src/db/schema/photos.ts`, migração seguinte
- **Resultado esperado:** tabelas e estados coerentes.
- **Critérios de aceitação:** uma fotografia `approved` tem obrigatoriamente derivados gerados; o histórico de moderação é só de acrescento (*append-only*).
- **Testes:** integração: restrições de estado; consulta por mapa e estado.

### BD-04. Esquema de jogo
- **Descrição:** tabelas `scoring_configs` (estratégia, versão, parâmetros JSON, imutáveis depois de usadas), `challenges`, `challenge_photos`, `games`, `game_rounds` (início e fim no servidor), `guesses` (ponto, distância, pontos).
- **Objetivo:** suportar desafios, partidas e pontuação auditável.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** BD-03
- **Ficheiros:** `apps/api/src/db/schema/game.ts`, migração seguinte
- **Resultado esperado:** modelo de dados que permite recalcular qualquer pontuação.
- **Critérios de aceitação:** uma `scoring_config` usada numa partida não pode ser alterada (*trigger* ou regra de serviço testada); uma partida de convidado não aparece em rankings.
- **Testes:** integração: tentar alterar uma configuração usada falha; integridade referencial.

### BD-05. Dados de demonstração e fábricas
- **Descrição:** script de *seed* com utilizadores de cada papel, dois clubes, um mapa de exemplo **com licença livre ou criado para o efeito**, fotografias de teste sem dados pessoais e desafios; fábricas para testes.
- **Objetivo:** ambiente de demonstração e testes reprodutíveis.
- **Prioridade:** S · **Complexidade:** S · **Modelo:** Haiku (medium)
- **Dependências:** BD-04, MAP-02, FOT-03
- **Ficheiros:** `infra/db/seed/**`, `apps/api/test/factories/**`
- **Resultado esperado:** `pnpm db:seed` cria um ambiente jogável.
- **Critérios de aceitação:** nenhum dado pessoal real; a licença dos recursos fica documentada; o *seed* pode correr duas vezes sem duplicar dados.
- **Testes:** o *seed* corre em CI contra uma base vazia.

### BD-06. Índices e vistas para rankings e estatísticas
- **Descrição:** índices compostos e vistas materializadas (ou tabelas agregadas) para rankings e estatísticas, com estratégia de atualização.
- **Objetivo:** consultas de rankings rápidas.
- **Prioridade:** S · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** BD-04, RNK-01 (coordenação)
- **Ficheiros:** `apps/api/src/db/schema/views.ts`, migração seguinte
- **Resultado esperado:** consultas de ranking abaixo de 100 ms com 100 000 palpites.
- **Critérios de aceitação:** plano de execução (`EXPLAIN`) documentado; atualização sem bloquear leituras.
- **Testes:** teste de desempenho com dados gerados (tempo medido e registado).

## 3. Autenticação e gestão de utilizadores

### AUT-01. Registo e login com e-mail e palavra-passe
- **Descrição:** registo, login, logout; hash argon2id; sessões em cookie `HttpOnly`, `Secure`, `SameSite=Lax` guardadas em PostgreSQL; proteção CSRF; limite de pedidos.
- **Objetivo:** autenticação segura de base.
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (high)
- **Dependências:** BD-01
- **Ficheiros:** `apps/api/src/modules/auth/**`, `apps/api/src/plugins/csrf.ts`, `packages/shared/src/contracts/auth.ts`
- **Resultado esperado:** rotas `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me`.
- **Critérios de aceitação:** mensagens de erro que não revelam se o e-mail existe; política mínima de palavra-passe; rotação do identificador de sessão no login; limite de tentativas.
- **Testes:** integração: fluxo completo; palavra-passe errada; limite de pedidos; CSRF rejeitado; sessão expirada.

### AUT-02. Confirmação de e-mail e recuperação de palavra-passe
- **Descrição:** envio de e-mails por `Mailer` (SMTP; Mailpit em desenvolvimento); confirmação de conta; pedido e redefinição de palavra-passe.
- **Objetivo:** contas verificadas e recuperáveis.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** AUT-01
- **Ficheiros:** `apps/api/src/infra/mail/**`, `apps/api/src/modules/auth/recovery.ts`, modelos de e-mail em texto simples
- **Resultado esperado:** fluxos completos testados com o Mailpit.
- **Critérios de aceitação:** tokens de uso único com validade curta; todas as sessões terminam após redefinir a palavra-passe; e-mails em português europeu, sem design (texto simples até G-Design).
- **Testes:** integração com `Mailer` simulado; token expirado; token reutilizado.

### AUT-03. Ligação mágica por e-mail
- **Descrição:** pedido de ligação, envio, consumo do token, criação de sessão; cria a conta se não existir (com confirmação implícita).
- **Objetivo:** entrada sem palavra-passe (P12).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** AUT-02
- **Ficheiros:** `apps/api/src/modules/auth/magic-link.ts`
- **Resultado esperado:** rotas `/auth/magic-link/request` e `/auth/magic-link/consume`.
- **Critérios de aceitação:** token de 256 bits guardado só como hash; validade de 15 minutos; uso único; resposta igual exista ou não o e-mail; limite por e-mail e por IP.
- **Testes:** integração: sucesso, expiração, reutilização, limite de pedidos.

### AUT-04. Modo convidado
- **Descrição:** sessão efémera de convidado, sem e-mail; acesso só a desafios públicos; limpeza automática.
- **Objetivo:** jogar sem conta (P12).
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (medium)
- **Dependências:** AUT-01
- **Ficheiros:** `apps/api/src/modules/auth/guest.ts`, tarefa de limpeza
- **Resultado esperado:** rota `/auth/guest`.
- **Critérios de aceitação:** os convidados nunca aparecem em rankings nem guardam histórico; sessões apagadas após 24 horas (P16; valor configurável).
- **Testes:** integração: convidado não acede a desafios privados; limpeza remove os dados.

### AUT-05. Autorização por papéis
- **Descrição:** política central `can(actor, action, resource)` com papéis de plataforma e de organização; *hooks* Fastify `requireAuth` e `requireRole`.
- **Objetivo:** controlo de acesso único e testável.
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (high)
- **Dependências:** AUT-01
- **Ficheiros:** `apps/api/src/modules/auth/policy.ts`, `packages/shared/src/auth/roles.ts`
- **Resultado esperado:** todas as rotas protegidas declaram a ação exigida.
- **Critérios de aceitação:** negação por omissão; nenhum papel de organização dá acesso a outra organização; ADR-0003 documenta o modelo.
- **Testes:** unitários da política (tabela papel por ação); base para a TST-03.

### AUT-06. Gestão de conta e direitos RGPD
- **Descrição:** alterar nome e e-mail (com nova confirmação), alterar palavra-passe, exportar dados pessoais (JSON), apagar conta (anonimização das partidas para manter rankings coerentes).
- **Objetivo:** controlo do utilizador sobre a conta (Regulamento (UE) 2016/679).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** AUT-02, AUT-05
- **Ficheiros:** `apps/api/src/modules/account/**`
- **Resultado esperado:** rotas `/account/*`.
- **Critérios de aceitação:** o apagamento remove os dados pessoais e os originais das fotografias do autor que já não estejam em uso (os que estejam em desafios ficam associados a um autor anonimizado e seguem os prazos da P16); a exportação inclui todos os dados pessoais.
- **Testes:** integração: exportação completa; apagamento e verificação na base de dados e no armazenamento.

### AUT-07. Convites e adesão a clubes
- **Descrição:** convite por e-mail ou ligação para um clube com um papel; aceitação; saída do clube. (O pedido de criação do clube é tratado na ADM-07.)
- **Objetivo:** gerir membros de clubes (P4).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** ADM-07
- **Ficheiros:** `apps/api/src/modules/orgs/invitations.ts`
- **Resultado esperado:** fluxo de convite completo.
- **Critérios de aceitação:** só `org_admin` convida; um convite não pode dar um papel superior ao de quem convida; os convites expiram.
- **Testes:** integração: convite aceite, expirado, papel indevido.

## 4. Mapas interativos e geolocalização

### MAP-01. Módulo de georreferenciação
- **Descrição:** `fitAffine(controlPoints)` por mínimos quadrados (3 ou mais pontos), `GeoTransform` com `toLatLng`, `toPixel` e erro residual em metros; cálculo dos 4 cantos da imagem. Projeção local plana adequada à escala urbana.
- **Objetivo:** converter cliques no mapa de orientação em coordenadas GPS com precisão.
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (high)
- **Dependências:** ARQ-02
- **Ficheiros:** `packages/shared/src/georef/**`
- **Resultado esperado:** biblioteca pura, sem dependências de interface.
- **Critérios de aceitação:** ida e volta (`toPixel(toLatLng(p))`) com erro inferior a 0,01 px; erro inferior a 0,5 m num mapa sintético de 1:4000 com rotação de 7 graus; rejeição de pontos colineares com erro claro.
- **Testes:** unitários com mapas sintéticos (rotação, escala, translação), pontos colineares, ruído; testes de propriedades (*property-based*, fast-check).

### MAP-02. Importação de mapas e alinhamento por pontos de controlo (API)
- **Descrição:** upload da imagem do mapa; definição dos metadados (nome, escala, norma); gravação e edição de pontos de controlo; interface `MapImporter` com o importador `manual` (sem ficheiro de georreferenciação).
- **Objetivo:** pôr mapas no sistema mesmo sem ficheiro de georreferenciação (formato `manual` da P2).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** BD-02, MAP-01, FOT-01 (abstração de armazenamento)
- **Ficheiros:** `apps/api/src/modules/maps/**`, `packages/shared/src/contracts/maps.ts`
- **Resultado esperado:** rotas CRUD de mapas e pontos de controlo.
- **Critérios de aceitação:** o mapa só fica `ready` com 3 ou mais pontos e erro residual abaixo de um limiar configurável (provisório: 5 m); só papéis autorizados.
- **Testes:** integração: criar, alinhar, rejeitar alinhamento fraco; autorização.

### MAP-03. Derivados da imagem do mapa
- **Descrição:** gerar com `sharp` versões em vários tamanhos (e avaliar mosaicos para mapas grandes), servidas por URL assinado ou público em cache.
- **Objetivo:** carregamento rápido no telemóvel.
- **Prioridade:** S · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** MAP-02
- **Ficheiros:** `apps/api/src/modules/maps/derivatives.ts`
- **Resultado esperado:** derivados gerados no upload.
- **Critérios de aceitação:** derivado principal abaixo de 2 MB para um mapa A4 a 300 ppp; proporções preservadas (os cantos georreferenciados continuam válidos).
- **Testes:** integração com uma imagem de teste; verificação das dimensões.

### MAP-04. Componente de vista do mapa de orientação
- **Descrição:** `<OrienteeringMapView>` com MapLibre GL JS, fonte `image` posicionada pelos 4 cantos, sem mapa de fundo por omissão, zoom e deslocação, marcador do palpite, linha e ponto correto após o palpite, conversão do clique em `LatLng`.
- **Objetivo:** interação principal do jogo (P1).
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (high)
- **Dependências:** MAP-01, MAP-03, ARQ-07
- **Ficheiros:** `apps/web/src/features/map/**`
- **Resultado esperado:** componente reutilizável no jogo e na administração.
- **Critérios de aceitação:** funciona com toque e rato; o clique converte para o mesmo `LatLng` que o `GeoTransform` (diferença inferior a 0,5 m); o estilo do marcador vem de tokens (sem design próprio); o MapLibre fica isolado atrás da interface do componente.
- **Testes:** unitários da conversão; Playwright: clicar num ponto conhecido de um mapa de teste e verificar as coordenadas.

### MAP-05. Ferramenta de alinhamento manual (interface funcional)
- **Descrição:** ecrã de administração para marcar pares de pontos (no mapa de orientação e num mapa de fundo OpenStreetMap), ver o erro residual por ponto e uma pré-visualização sobreposta.
- **Objetivo:** georreferenciar mapas sem ficheiro de georreferenciação.
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (medium)
- **Dependências:** MAP-02, MAP-04
- **Ficheiros:** `apps/web/src/features/admin/maps/align/**`
- **Resultado esperado:** um administrador alinha um mapa em poucos minutos.
- **Critérios de aceitação:** permite remover e editar pontos; mostra o erro em metros; a pré-visualização sobreposta tem opacidade ajustável; usa os mosaicos OSM respeitando a política de utilização e a atribuição obrigatória.
- **Testes:** Playwright: alinhar o mapa de teste com 4 pontos e gravar.

### MAP-06. Adaptadores de formatos de georreferenciação
- **Descrição:** importadores aprovados na P2: `kmz` (KMZ/KML com `GroundOverlay`, por cantos ou caixa e rotação), `worldfile` (`.pgw`, `.jgw`, `.tfw` com código EPSG escolhido pelo utilizador, por omissão EPSG:3763) e `geotiff` (georreferenciação interna); reprojeção para WGS84 com `proj4` no servidor. Sem ficheiros nativos OCAD/OOM (P2a).
- **Objetivo:** importar mapas já georreferenciados sem trabalho manual.
- **Prioridade:** S · **Complexidade:** L · **Modelo:** Opus (high)
- **Dependências:** MAP-02
- **Ficheiros:** `apps/api/src/modules/maps/importers/**`
- **Resultado esperado:** três importadores (`kmz`, `worldfile`, `geotiff`) registados na interface `MapImporter`.
- **Critérios de aceitação:** os pontos de controlo gerados coincidem com o ficheiro de origem (erro inferior a 1 m); formatos não suportados dão erro claro.
- **Testes:** unitários com ficheiros de exemplo por formato, incluindo exportações reais do OCAD e do OpenOrienteering Mapper, e um world file em PT-TM06 com pontos de referência conhecidos.

## 5. Fotografias e metadados GPS

### FOT-01. Upload de fotografias e abstração de armazenamento
- **Descrição:** `ObjectStorage` (S3/MinIO); upload multipart com limite de tamanho e verificação do tipo real (JPEG, HEIC, PNG); original guardado em *bucket* privado.
- **Objetivo:** receber fotografias de forma segura.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** BD-03, AUT-05
- **Ficheiros:** `apps/api/src/infra/storage/**`, `apps/api/src/modules/photos/upload.ts`
- **Resultado esperado:** rota `POST /photos`.
- **Critérios de aceitação:** rejeita ficheiros disfarçados (extensão falsa); o nome do ficheiro original não é usado como chave; só papéis autorizados; as fotografias de `organizer` e `platform_admin` ficam `approved` automaticamente depois da desfocagem (S3), as de `player` ficam `pending`.
- **Testes:** integração com MinIO: upload válido, tipo inválido, excesso de tamanho.

### FOT-02. Extração de metadados EXIF
- **Descrição:** extrair com `exifr` a latitude, a longitude, a direção e a data; validar que o ponto está dentro da área do mapa escolhido (`ST_Contains`); marcar a origem como `exif`.
- **Objetivo:** posicionar automaticamente as fotografias.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** FOT-01, MAP-01, BD-02
- **Ficheiros:** `apps/api/src/modules/photos/exif.ts`
- **Resultado esperado:** fotografia com posição ou com o estado "posição em falta".
- **Critérios de aceitação:** trata referências N/S/E/W; fotografias sem GPS seguem para posicionamento manual (FOT-06); fora do mapa dá erro explícito.
- **Testes:** unitários com imagens de teste (com GPS, sem GPS, hemisfério sul e oeste); integração da validação espacial.

### FOT-03. Derivados sem EXIF
- **Descrição:** gerar com `sharp` derivados em vários tamanhos (WebP/AVIF e JPEG de recurso) com orientação corrigida e **todos os metadados removidos**.
- **Objetivo:** não expor a localização nem dados pessoais na imagem servida ao jogador.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (high)
- **Dependências:** FOT-01
- **Ficheiros:** `apps/api/src/modules/photos/derivatives.ts`
- **Resultado esperado:** derivados guardados e referenciados na base de dados.
- **Critérios de aceitação:** nenhum derivado contém EXIF, XMP nem IPTC (verificado com `exifr`); a orientação visual é a correta.
- **Testes:** unitários: ler os derivados e confirmar a ausência de metadados.

### FOT-04. Desfocagem de regiões (API)
- **Descrição:** guardar regiões (retângulos ou polígonos, em coordenadas relativas) e aplicar uma desfocagem forte e irreversível nos derivados; regenerar quando as regiões mudam.
- **Objetivo:** proteger rostos e matrículas (P13).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** FOT-03
- **Ficheiros:** `apps/api/src/modules/photos/blur.ts`
- **Resultado esperado:** rotas para ler e gravar regiões.
- **Critérios de aceitação:** a desfocagem é aplicada antes de qualquer publicação; os derivados antigos são apagados; a zona desfocada não é recuperável (raio mínimo ou pixelização definida no ADR).
- **Testes:** unitários: comparar píxeis antes e depois; integração: regenerar ao alterar as regiões.

### FOT-05. Editor de desfocagem (interface funcional)
- **Descrição:** desenhar, mover e apagar regiões sobre a fotografia; pré-visualização.
- **Objetivo:** permitir aplicar a P13 no carregamento e na moderação.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** FOT-04, ARQ-07
- **Ficheiros:** `apps/web/src/features/photos/blur-editor/**`
- **Resultado esperado:** componente reutilizado no carregamento e na moderação.
- **Critérios de aceitação:** funciona com toque; acessível por teclado (adicionar e remover região); sem design próprio.
- **Testes:** Testing Library e Playwright: desenhar uma região e gravar.

### FOT-06. Posicionamento manual da fotografia
- **Descrição:** quando não há GPS, ou para corrigir o GPS impreciso, o autor ou o moderador marca a posição no mapa de orientação (`MAP-04`); origem `manual`.
- **Objetivo:** mitigar o risco R2 (precisão do GPS).
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (medium)
- **Dependências:** FOT-02, MAP-04
- **Ficheiros:** `apps/web/src/features/photos/position/**`, `apps/api/src/modules/photos/position.ts`
- **Resultado esperado:** posição gravada e auditada.
- **Critérios de aceitação:** fica registado quem alterou a posição, a posição anterior e a nova; mostra a distância entre o GPS e a correção.
- **Testes:** integração e Playwright.

### FOT-07. Submissão de fotografias por jogadores
- **Descrição:** jogadores registados propõem fotografias para um mapa; estado `pending`; desfocagem obrigatória antes da submissão (o editor é aberto por omissão); aviso de regras de uso.
- **Objetivo:** contribuição comunitária com moderação (P4).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** FOT-05, FOT-06, AUT-05
- **Ficheiros:** `apps/web/src/features/photos/submit/**`, `apps/api/src/modules/photos/submit.ts`
- **Resultado esperado:** submissões chegam à fila de moderação.
- **Critérios de aceitação:** um `player` nunca publica diretamente; limite diário de submissões configurável.
- **Testes:** integração: estado `pending`; autorização; limite.

## 6. Sistema de jogo e pontuação

### JOG-01. Estratégias de pontuação
- **Descrição:** interface `ScoringStrategy` e as estratégias `distance_exponential` e `distance_time`, com esquemas zod de parâmetros e versão.
- **Objetivo:** pontuação configurável por desafio (P6).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** ARQ-02
- **Ficheiros:** `packages/shared/src/scoring/**`
- **Resultado esperado:** funções puras e deterministas.
- **Critérios de aceitação:** pontuação monotonamente não crescente com a distância; máximo dentro do raio de tolerância; nunca negativa; parâmetros por omissão da P17 (`maxPoints = 5000`, `toleranceMeters = 5`, `halfPointsDistanceMeters = 50`, `timeWeight = 0`).
- **Testes:** unitários e de propriedades (monotonia, limites, determinismo); valores de referência com os parâmetros por omissão: 5000 pontos a 0 m e a 5 m, 2500 a 50 m, 53 a 300 m (com arredondamento ao inteiro).

### JOG-02. Gestão de desafios (API)
- **Descrição:** CRUD de desafios: mapa, fotografias (só `approved`), número de rondas, tempo limite, visibilidade (pública, clube, privada), configuração de pontuação (cria uma nova versão quando é alterada).
- **Objetivo:** organizadores criam treinos.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** BD-04, JOG-01, AUT-05
- **Ficheiros:** `apps/api/src/modules/challenges/**`, `packages/shared/src/contracts/challenges.ts`
- **Resultado esperado:** rotas `/challenges`.
- **Critérios de aceitação:** um desafio exige pelo menos N fotografias aprovadas (N igual ao número de rondas); alterar a pontuação de um desafio já jogado cria uma nova versão.
- **Testes:** integração: CRUD, autorização, versionamento.

### JOG-03. Motor de partida
- **Descrição:** criar a partida; sortear as fotografias; iniciar as rondas com hora do servidor; receber o palpite; calcular a distância e os pontos no servidor; devolver o resultado da ronda e o resumo final.
- **Objetivo:** núcleo do jogo.
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (high)
- **Dependências:** JOG-02
- **Ficheiros:** `apps/api/src/modules/game/**`, `packages/shared/src/contracts/game.ts`
- **Resultado esperado:** rotas `/games`, `/games/:id/rounds/:n/guess`, `/games/:id/summary`.
- **Critérios de aceitação:** palpites fora do tempo são rejeitados (com tolerância de rede configurável); ronda só aceita um palpite; ordem das rondas respeitada; transações sem condições de corrida.
- **Testes:** integração: partida completa, palpite duplicado, tempo esgotado, pedidos concorrentes.

### JOG-04. Proteções contra batota
- **Descrição:** a localização real e o identificador da fotografia original nunca são enviados antes do palpite; URLs dos derivados opacos e de curta duração; limite de partidas por minuto.
- **Objetivo:** rankings justos (risco R5).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** JOG-03
- **Ficheiros:** `apps/api/src/modules/game/**`
- **Resultado esperado:** revisão das respostas da API e das URLs.
- **Critérios de aceitação:** nenhuma resposta anterior ao palpite contém coordenadas, nome de ficheiro ou metadados; o derivado servido não tem EXIF (confirmação da FOT-03).
- **Testes:** integração que inspeciona todas as respostas da ronda à procura de coordenadas.

### JOG-05. Jogo como convidado
- **Descrição:** convidados jogam desafios públicos; o resultado é mostrado mas não guardado em histórico nem rankings.
- **Objetivo:** experimentar sem conta (P12).
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (medium)
- **Dependências:** JOG-03, AUT-04
- **Ficheiros:** `apps/api/src/modules/game/guest.ts`
- **Resultado esperado:** partidas de convidado marcadas e excluídas das agregações.
- **Critérios de aceitação:** um convidado não acede a desafios de clube nem privados.
- **Testes:** integração.

## 7. Interface e experiência de utilização

### UI-01. Fluxo de jogo funcional (sem design)
- **Descrição:** escolher um desafio, ecrã da ronda (fotografia e mapa de orientação), confirmar o palpite, resultado da ronda (distância, pontos, linha até ao local correto), resumo final.
- **Objetivo:** jogo completo utilizável com o tema neutro.
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (medium)
- **Dependências:** MAP-04, JOG-03, UI-03
- **Ficheiros:** `apps/web/src/features/game/**`
- **Resultado esperado:** marco M3.
- **Critérios de aceitação:** funciona no telemóvel e no computador; mostra o cronómetro do servidor; estados de carregamento e de erro tratados; sem decisões de layout definitivas (estrutura simples e marcada como provisória).
- **Testes:** Testing Library por ecrã; E2E na TST-02.

### UI-02. Páginas de autenticação (funcionais)
- **Descrição:** registo, login, ligação mágica, recuperação, confirmação, entrada como convidado, gestão de conta.
- **Objetivo:** expor a autenticação na interface.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** AUT-01 a AUT-04, AUT-06, ARQ-07
- **Ficheiros:** `apps/web/src/features/auth/**`, `apps/web/src/features/account/**`
- **Resultado esperado:** todos os fluxos de conta acessíveis.
- **Critérios de aceitação:** formulários validados com os esquemas de `shared`; mensagens de erro em português europeu; acessíveis por teclado.
- **Testes:** Testing Library; Playwright: registo e login.

### UI-03. Navegação e estrutura de páginas
- **Descrição:** rotas, cabeçalho e menu **estruturais** (sem estilo), rotas protegidas por papel, páginas 404 e de erro.
- **Objetivo:** esqueleto navegável.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (medium)
- **Dependências:** ARQ-07
- **Ficheiros:** `apps/web/src/app/**`
- **Resultado esperado:** navegação entre todas as áreas.
- **Critérios de aceitação:** rotas de administração inacessíveis sem papel; foco gerido nas mudanças de página.
- **Testes:** Testing Library: proteção de rotas.

### UI-04. Infraestrutura de internacionalização
- **Descrição:** i18n (provisório: i18next) com o português europeu como língua de referência e o inglês como segunda língua (P19); escolha de língua pelo navegador e manual; chaves tipadas; verificação de chaves em falta.
- **Objetivo:** todo o texto da interface passa por traduções.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Haiku (medium)
- **Dependências:** ARQ-07
- **Ficheiros:** `apps/web/src/i18n/**`, `packages/shared/src/i18n-keys/**`
- **Resultado esperado:** ficheiros `pt-PT.json` e `en.json` e verificação em CI.
- **Critérios de aceitação:** CI falha se houver texto da interface sem tradução ou se as duas línguas não tiverem as mesmas chaves; grafia de Portugal no português.
- **Testes:** script de verificação de chaves.

### UI-05. Acessibilidade base
- **Descrição:** auditoria e correções: semântica, rótulos, foco, navegação por teclado, alternativas textuais; o ecrã de jogo tem uma alternativa por teclado para colocar o palpite (cursor movível).
- **Objetivo:** utilizável sem rato e com leitor de ecrã, na medida do possível num jogo de mapa.
- **Prioridade:** S · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** UI-01, UI-02 (inicia em F3; revisão final em F7 com os contrastes do design aprovado)
- **Ficheiros:** `apps/web/src/**`
- **Resultado esperado:** relatório e correções.
- **Critérios de aceitação:** sem violações críticas no axe-core nas páginas principais.
- **Testes:** `@axe-core/playwright` nas páginas principais.

### UI-10. Recolha das decisões de design (porta G-Design)
- **Descrição:** sessão com o utilizador, conduzida pelo orquestrador: inventário de ecrãs e componentes; perguntas DS-01 a DS-11, uma de cada vez; recolha de referências, imagens, templates ou temas externos; redação de `docs/design/DESIGN_SPEC.md` para aprovação.
- **Objetivo:** obter as decisões visuais **do utilizador**, sem as inventar.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Sonnet (high), em interação com o utilizador
- **Dependências:** M1 (pode começar a qualquer momento a partir daí)
- **Ficheiros:** `docs/design/DESIGN_SPEC.md`, `docs/design/references/**`, `docs/planning/USER_DECISIONS.md`
- **Resultado esperado:** marco MD.
- **Critérios de aceitação:** cada valor de `DESIGN_SPEC.md` tem origem numa resposta ou referência do utilizador; o utilizador aprova explicitamente o documento.
- **Testes:** não aplicável (verificação: aprovação registada em `USER_DECISIONS.md`).

### UI-11. Aplicação dos tokens aprovados `[VISUAL]`
- **Descrição:** criar o tema (ou temas) aprovado em `packages/theme`, a partir de `DESIGN_SPEC.md`; remover o tema neutro do uso por omissão.
- **Objetivo:** primeira materialização do design.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** MD, ARQ-06
- **Ficheiros:** `packages/theme/src/themes/**`
- **Resultado esperado:** tema aprovado ativo.
- **Critérios de aceitação:** todos os valores coincidem com `DESIGN_SPEC.md`; contraste WCAG 2.1 AA verificado; o utilizador valida as capturas de ecrã.
- **Testes:** unitário de cobertura de tokens; verificação automática de contraste.

### UI-12. Layouts e componentes aprovados `[VISUAL]`
- **Descrição:** aplicar os layouts e componentes de `DESIGN_SPEC.md` por área: jogo, conta, administração, rankings e estatísticas. O orquestrador divide a tarefa em subtarefas `UI-12a` a `UI-12d`.
- **Objetivo:** interface final.
- **Prioridade:** M · **Complexidade:** XL · **Modelo:** Opus (medium)
- **Dependências:** UI-11, F4 a F6 estáveis
- **Ficheiros:** `apps/web/src/**` (reservas por área)
- **Resultado esperado:** marco M7, depois da validação do utilizador.
- **Critérios de aceitação:** nenhum valor visual fora dos tokens; o utilizador valida cada área; a funcionalidade não regride.
- **Testes:** os testes E2E existentes continuam a verde; regressão visual (TST-04).

### UI-13. Animações e transições aprovadas `[VISUAL]`
- **Descrição:** implementar apenas as animações definidas em `DESIGN_SPEC.md`, respeitando `prefers-reduced-motion`.
- **Objetivo:** completar a experiência visual aprovada.
- **Prioridade:** C · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** UI-12
- **Ficheiros:** `packages/theme/src/motion.ts`, componentes afetados
- **Resultado esperado:** animações conforme a especificação.
- **Critérios de aceitação:** desativadas com `prefers-reduced-motion`; sem impacto mensurável no tempo de resposta do jogo.
- **Testes:** Playwright com e sem movimento reduzido.

### UI-14. Temas claro e escuro `[VISUAL]`
- **Descrição:** se aprovado em DS-04, alternância de tema com preferência do sistema e escolha manual guardada.
- **Objetivo:** suportar os temas definidos pelo utilizador.
- **Prioridade:** C · **Complexidade:** S · **Modelo:** Haiku (medium)
- **Dependências:** UI-11
- **Ficheiros:** `packages/theme/**`, `apps/web/src/app/theme/**`
- **Resultado esperado:** alternância funcional.
- **Critérios de aceitação:** sem cintilação no carregamento; o mapa de orientação continua legível em ambos os temas (ou fica sempre com fundo claro, se o utilizador o decidir).
- **Testes:** Playwright: alternância e persistência.

## 8. Painel de administração

### ADM-01. Gestão de mapas
- **Descrição:** listar, criar, editar e arquivar mapas; integrar a ferramenta de alinhamento (MAP-05); criar o layout base do painel.
- **Objetivo:** gerir mapas sem scripts.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** MAP-05, ADM-06
- **Ficheiros:** `apps/web/src/features/admin/AdminLayout.tsx`, `apps/web/src/features/admin/maps/**`
- **Resultado esperado:** área de mapas do painel.
- **Critérios de aceitação:** um mapa arquivado não aparece em desafios novos mas mantém as partidas antigas.
- **Testes:** Playwright: criar e arquivar.

### ADM-02. Gestão de fotografias
- **Descrição:** carregamento em lote por administradores e organizadores, com desfocagem e posicionamento e aprovação automática (S3); listagem com filtros por mapa e estado; pré-visualização no mapa.
- **Objetivo:** produção de conteúdo eficiente.
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (medium)
- **Dependências:** FOT-05, FOT-06, ADM-01
- **Ficheiros:** `apps/web/src/features/admin/photos/**`
- **Resultado esperado:** área de fotografias do painel.
- **Critérios de aceitação:** carregamento em lote com progresso e erros por ficheiro; nenhuma fotografia publicada sem passar pela desfocagem.
- **Testes:** Playwright: carregar 3 fotografias, uma sem GPS.

### ADM-03. Fila de moderação
- **Descrição:** fila de submissões `pending`; aprovar ou rejeitar com motivo; editar a desfocagem e a posição antes de aprovar; notificação ao autor.
- **Objetivo:** moderar contribuições (P4, P13).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** FOT-07
- **Ficheiros:** `apps/web/src/features/admin/moderation/**`, `apps/api/src/modules/moderation/**`
- **Resultado esperado:** fluxo de moderação completo.
- **Critérios de aceitação:** cada decisão fica registada (ADM-06); um moderador de clube só vê as submissões do seu clube.
- **Testes:** integração e Playwright.

### ADM-04. Gestão de desafios e pontuação
- **Descrição:** criar e editar desafios; escolher fotografias; configurar a pontuação com pré-visualização da curva (pontos em função da distância).
- **Objetivo:** dar aos organizadores o controlo da P6.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** JOG-02, ADM-01
- **Ficheiros:** `apps/web/src/features/admin/challenges/**`
- **Resultado esperado:** área de desafios do painel.
- **Critérios de aceitação:** a pré-visualização usa a mesma `ScoringStrategy` do servidor; aviso quando uma alteração cria uma nova versão.
- **Testes:** Playwright: criar desafio e jogá-lo.

### ADM-05. Gestão de utilizadores e papéis
- **Descrição:** pesquisa de utilizadores, atribuição de papéis de plataforma, suspensão de contas.
- **Objetivo:** administração da plataforma.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** AUT-05, ADM-06
- **Ficheiros:** `apps/web/src/features/admin/users/**`, `apps/api/src/modules/admin/users.ts`
- **Resultado esperado:** área de utilizadores do painel.
- **Critérios de aceitação:** só `platform_admin`; um administrador não remove o seu próprio papel se for o último.
- **Testes:** integração e autorização.

### ADM-06. Registo de auditoria
- **Descrição:** tabela e serviço `audit_log` (quem, o quê, quando, antes e depois) para as ações administrativas, de moderação e de papéis; consulta no painel.
- **Objetivo:** rastreabilidade.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (medium)
- **Dependências:** BD-01, AUT-05
- **Ficheiros:** `apps/api/src/modules/audit/**`, `apps/web/src/features/admin/audit/**`
- **Resultado esperado:** registos só de acrescento.
- **Critérios de aceitação:** sem dados sensíveis (palavras-passe, tokens) no registo.
- **Testes:** integração: cada ação administrativa gera um registo.

### ADM-07. Gestão de clubes e membros
- **Descrição:** pedido de criação de clube por qualquer utilizador registado; aprovação ou rejeição pelo `platform_admin`, com motivo; quem pediu passa a primeiro `org_admin` (P24); editar, gerir membros e papéis; isolamento de dados por clube (mapas, fotografias, desafios).
- **Objetivo:** multi-organização (P4).
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (high)
- **Dependências:** AUT-05, ADM-05
- **Ficheiros:** `apps/api/src/modules/orgs/**`, `apps/web/src/features/admin/orgs/**`
- **Resultado esperado:** clubes funcionais e isolados.
- **Critérios de aceitação:** nenhum endpoint devolve recursos de outro clube sem permissão (verificado por testes); o último `org_admin` não pode sair; um clube só fica ativo depois da aprovação; cada pedido e decisão fica na auditoria.
- **Testes:** matriz de isolamento entre dois clubes (alargamento da TST-03).

## 9. Rankings e perfis

### RNK-01. Cálculo de rankings
- **Descrição:** rankings por desafio, por clube e global. Em cada desafio conta a melhor tentativa (P18). Os rankings de clube e global somam as melhores pontuações por desafio (P26). Há sempre dois períodos, a época anual (1 de janeiro a 31 de dezembro, fuso Europe/Lisbon) e o histórico acumulado (P18a). Só comparam partidas com a mesma versão de pontuação.
- **Objetivo:** componente competitivo.
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (high)
- **Dependências:** JOG-03
- **Ficheiros:** `apps/api/src/modules/stats/rankings.ts`
- **Resultado esperado:** serviço de rankings testado.
- **Critérios de aceitação:** resultados deterministas; desempate documentado num ADR (provisório: menor distância total e, depois, tentativa mais antiga); convidados excluídos; contas apagadas anonimizadas; mudança de época correta à meia-noite de Lisboa.
- **Testes:** unitários e integração com cenários de desempate, várias tentativas no mesmo desafio e partidas em épocas diferentes (incluindo a passagem de ano).

### RNK-02. API de rankings
- **Descrição:** rotas paginadas de rankings com filtros (desafio, clube, época).
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (medium)
- **Objetivo:** expor os rankings.
- **Dependências:** RNK-01, BD-06
- **Ficheiros:** `apps/api/src/modules/stats/routes.ts`, `packages/shared/src/contracts/stats.ts`
- **Resultado esperado:** rotas `/rankings`.
- **Critérios de aceitação:** rankings de clube só para membros; paginação estável.
- **Testes:** integração.

### RNK-03. Perfis públicos
- **Descrição:** perfil com nome de exibição, clube, estatísticas resumidas e opção de perfil privado.
- **Objetivo:** identidade do jogador na comunidade.
- **Prioridade:** S · **Complexidade:** S · **Modelo:** Opus (medium)
- **Dependências:** AUT-06, EST-02
- **Ficheiros:** `apps/api/src/modules/profiles/**`
- **Resultado esperado:** rota `/profiles/:handle`.
- **Critérios de aceitação:** o e-mail nunca é exposto; perfil privado só visível ao próprio.
- **Testes:** integração.

### RNK-04. Interface de rankings e perfis
- **Descrição:** páginas funcionais de rankings (com filtros) e de perfil, sem design.
- **Objetivo:** mostrar o componente competitivo.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** RNK-02, RNK-03
- **Ficheiros:** `apps/web/src/features/rankings/**`, `apps/web/src/features/profiles/**`
- **Resultado esperado:** páginas acessíveis.
- **Critérios de aceitação:** tabelas acessíveis; estados vazios tratados.
- **Testes:** Testing Library e Playwright.

## 10. Estatísticas e histórico

### EST-01. Histórico de partidas
- **Descrição:** lista das partidas do jogador com detalhe por ronda (fotografia, palpite, distância, pontos).
- **Objetivo:** permitir rever o treino.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (medium)
- **Dependências:** JOG-03
- **Ficheiros:** `apps/api/src/modules/stats/history.ts`
- **Resultado esperado:** rotas `/me/games`.
- **Critérios de aceitação:** só o próprio vê o seu histórico; paginação.
- **Testes:** integração.

### EST-02. Estatísticas pessoais
- **Descrição:** distância média, mediana, melhor ronda, evolução no tempo e por mapa.
- **Objetivo:** medir a progressão do atleta.
- **Prioridade:** S · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** EST-01, BD-06
- **Ficheiros:** `apps/api/src/modules/stats/personal.ts`
- **Resultado esperado:** rota `/me/stats`.
- **Critérios de aceitação:** unidades SI (metros); cálculos verificados contra dados de teste.
- **Testes:** unitários com conjuntos conhecidos.

### EST-03. Estatísticas por desafio
- **Descrição:** para organizadores: dificuldade por fotografia (distância média), distribuição de pontuações, participação.
- **Objetivo:** ajudar a melhorar os treinos.
- **Prioridade:** S · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** EST-01, AUT-05
- **Ficheiros:** `apps/api/src/modules/stats/challenge.ts`
- **Resultado esperado:** rota `/challenges/:id/stats`.
- **Critérios de aceitação:** só o organizador ou um administrador; dados agregados sem identificar convidados.
- **Testes:** integração.

### EST-04. Interface de histórico e estatísticas
- **Descrição:** páginas funcionais do histórico, das estatísticas pessoais e das estatísticas por desafio; gráficos com uma biblioteca *headless* ou simples, sem estilo definitivo.
- **Prioridade:** S · **Complexidade:** M · **Modelo:** Opus (medium)
- **Objetivo:** visualizar o progresso.
- **Dependências:** EST-02, EST-03
- **Ficheiros:** `apps/web/src/features/stats/**`
- **Resultado esperado:** páginas acessíveis.
- **Critérios de aceitação:** gráficos com alternativa em tabela; estados vazios.
- **Testes:** Testing Library.

## 11. Testes e controlo de qualidade

### TST-01. Infraestrutura de testes
- **Descrição:** Vitest em todos os pacotes; Testcontainers (PostgreSQL/PostGIS e MinIO) para a API; utilitários e fábricas; cobertura.
- **Objetivo:** testes fiáveis e rápidos para todos os agentes.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Sonnet (high)
- **Dependências:** ARQ-08, ARQ-03
- **Ficheiros:** `vitest.workspace.ts`, `apps/api/test/setup/**`
- **Resultado esperado:** `pnpm test` e `pnpm test:integration`.
- **Critérios de aceitação:** cada teste de integração corre isolado (base limpa ou transação); tempo total razoável em CI.
- **Testes:** os próprios testes de exemplo.

### TST-02. Testes ponta a ponta
- **Descrição:** Playwright com a aplicação completa em Docker; cenários: registo, login, convidado, partida completa.
- **Objetivo:** garantir que os fluxos críticos funcionam.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Dependências:** UI-01, BD-05
- **Ficheiros:** `e2e/**`, `playwright.config.ts`
- **Resultado esperado:** E2E em CI.
- **Critérios de aceitação:** sem esperas fixas (`waitForTimeout`); `--trace off` por omissão.
- **Testes:** os próprios cenários.

### TST-03. Matriz de autorização
- **Descrição:** testes gerados a partir de uma tabela papel por ação por recurso, para todas as rotas; inclui o isolamento entre clubes.
- **Objetivo:** evitar falhas de controlo de acesso.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Dependências:** AUT-05 (alargada sempre que há rotas novas)
- **Ficheiros:** `apps/api/test/authz/**`
- **Resultado esperado:** CI falha se uma rota nova não estiver na matriz.
- **Critérios de aceitação:** todas as rotas registadas cobertas.
- **Testes:** a própria matriz.

### TST-04. Regressão visual `[VISUAL]`
- **Descrição:** capturas de ecrã Playwright das páginas principais, comparadas com referências aprovadas pelo utilizador.
- **Objetivo:** impedir alterações visuais não aprovadas.
- **Prioridade:** S · **Complexidade:** S · **Modelo:** Haiku (medium)
- **Dependências:** UI-12
- **Ficheiros:** `e2e/visual/**`
- **Resultado esperado:** referências versionadas.
- **Critérios de aceitação:** as referências só são atualizadas com aprovação registada do utilizador.
- **Testes:** a própria comparação.

### TST-05. Testes de carga leves
- **Descrição:** cenário com k6 ou autocannon: 200 jogadores simultâneos num treino de clube.
- **Objetivo:** confirmar que um treino real não sobrecarrega o servidor.
- **Prioridade:** C · **Complexidade:** S · **Modelo:** Haiku (medium)
- **Dependências:** JOG-03, DEP-01
- **Ficheiros:** `load/**`
- **Resultado esperado:** relatório com latências p50, p95 e p99.
- **Critérios de aceitação:** p95 do palpite abaixo de 300 ms no ambiente de teste (valor provisório).
- **Testes:** o próprio cenário.

## 12. Segurança e otimização

### SEG-01. Cabeçalhos, CSP, CORS e CSRF
- **Descrição:** `@fastify/helmet` com CSP compatível com o MapLibre (*workers* e *blobs*), CORS restrito, revisão do CSRF, HSTS.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Objetivo:** proteção de base do navegador.
- **Dependências:** UI-01
- **Ficheiros:** `apps/api/src/plugins/security.ts`
- **Resultado esperado:** cabeçalhos aplicados.
- **Critérios de aceitação:** sem `unsafe-inline` nos scripts; a aplicação funciona com a CSP ativa.
- **Testes:** integração dos cabeçalhos; E2E com a CSP ativa.

### SEG-02. Limites de pedidos e uploads seguros
- **Descrição:** limites por rota e por utilizador; proteção contra bombas de descompressão e imagens gigantes (limite de píxeis no `sharp`); verificação de tipos; quotas de armazenamento.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Objetivo:** resistir a abusos.
- **Dependências:** FOT-01, MAP-02
- **Ficheiros:** `apps/api/src/plugins/rate-limit.ts`, `apps/api/src/modules/photos/**`
- **Resultado esperado:** limites configurados e documentados.
- **Critérios de aceitação:** uma imagem de 100 000 × 100 000 px é rejeitada sem esgotar a memória.
- **Testes:** integração com ficheiros maliciosos de teste.

### SEG-03. Auditoria de segurança
- **Descrição:** revisão completa (autenticação, sessões, autorização, uploads, injeções, fuga de dados, dependências com `pnpm audit`), com relatório e correções priorizadas.
- **Prioridade:** M · **Complexidade:** L · **Modelo:** Opus (high)
- **Objetivo:** detetar falhas antes do lançamento.
- **Dependências:** F4 a F6 concluídas, SEG-01, SEG-02
- **Ficheiros:** `docs/security/AUDIT-v1.md`
- **Resultado esperado:** relatório e tarefas de correção criadas pelo orquestrador.
- **Critérios de aceitação:** nenhuma vulnerabilidade crítica ou alta por resolver no lançamento.
- **Testes:** testes de regressão para cada falha corrigida.

### SEG-04. Proteção de dados (RGPD)
- **Descrição:** aplicar os prazos de retenção da P16 com tarefas de limpeza (convidados 24 h; aviso por e-mail às contas inativas aos 24 meses e apagamento aos 36; originais das fotografias 30 dias após rejeição ou remoção; registos técnicos 90 dias; auditoria 2 anos), registo das atividades de tratamento, página de privacidade (o texto jurídico é fornecido ou validado por uma pessoa com competência jurídica).
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Objetivo:** conformidade com o Regulamento (UE) 2016/679.
- **Dependências:** AUT-06
- **Ficheiros:** `apps/api/src/jobs/retention.ts`, `docs/privacy/**`
- **Resultado esperado:** limpezas automáticas e documentação.
- **Critérios de aceitação:** os prazos são configuráveis e coincidem com a P16; os originais das fotografias são apagados no prazo definido.
- **Testes:** integração das tarefas de limpeza com relógio simulado.

### SEG-05. Otimização de desempenho
- **Descrição:** orçamento de desempenho (LCP, tamanho do bundle), divisão de código (MapLibre só na rota do jogo e da administração), cache HTTP de derivados, revisão das consultas lentas.
- **Prioridade:** S · **Complexidade:** M · **Modelo:** Opus (high)
- **Objetivo:** jogo fluido no telemóvel em rede móvel.
- **Dependências:** UI-12, BD-06
- **Ficheiros:** `apps/web/vite.config.ts`, `apps/api/src/**`
- **Resultado esperado:** relatório antes e depois.
- **Critérios de aceitação:** LCP abaixo de 2,5 s em perfil móvel simulado (Lighthouse) nas páginas principais (valor provisório).
- **Testes:** Lighthouse em CI nas páginas principais.

## 13. Deploy e documentação

### DEP-01. Imagens Docker de produção
- **Descrição:** Dockerfiles multi-etapa da API e da web (servida por um servidor estático ou pela API), utilizador não privilegiado, *health checks*; PWA instalável (P20): manifesto e *service worker* só para os recursos estáticos, sem jogo sem rede.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (medium)
- **Objetivo:** artefactos de produção reprodutíveis.
- **Dependências:** F3 concluída
- **Ficheiros:** `infra/docker/api.Dockerfile`, `infra/docker/web.Dockerfile`, `infra/docker/docker-compose.prod.yml`
- **Resultado esperado:** imagens construídas em CI.
- **Critérios de aceitação:** imagens sem ferramentas de desenvolvimento; arranque com migrações controladas; a aplicação é instalável (verificação da PWA no Lighthouse); as respostas da API nunca ficam em cache no *service worker*.
- **Testes:** construção e arranque em CI com *smoke test*.

### DEP-02. Pipeline de deploy
- **Descrição:** deploy num VPS na União Europeia com Docker Compose (P22): segredos geridos, migrações, *rollback* documentado, HTTPS automático, *firewall*; e-mail por um serviço transacional com servidores na UE (P15), com SPF, DKIM e DMARC.
- **Prioridade:** M · **Complexidade:** M · **Modelo:** Opus (high)
- **Objetivo:** pôr a versão 1.0 em produção.
- **Dependências:** DEP-01, DEP-04
- **Ficheiros:** `.github/workflows/deploy.yml`, `docs/ops/DEPLOY.md`
- **Resultado esperado:** deploy reprodutível.
- **Critérios de aceitação:** deploy só com aprovação manual do utilizador; *rollback* testado em ambiente de pré-produção; os fornecedores concretos (VPS e e-mail) são aprovados pelo utilizador antes da contratação.
- **Testes:** deploy de ensaio em pré-produção.

### DEP-03. Backups e restauro
- **Descrição:** backups automáticos da base de dados e do armazenamento de objetos, com retenção e encriptação; procedimento de restauro.
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Opus (medium)
- **Objetivo:** não perder mapas, fotografias nem resultados.
- **Dependências:** DEP-02
- **Ficheiros:** `infra/backup/**`, `docs/ops/BACKUP.md`
- **Resultado esperado:** backups diários verificados.
- **Critérios de aceitação:** restauro completo testado e cronometrado.
- **Testes:** ensaio de restauro documentado.

### DEP-04. Observabilidade
- **Descrição:** logs estruturados, métricas básicas (pedidos, erros, latência), alertas mínimos, *health checks*.
- **Prioridade:** S · **Complexidade:** S · **Modelo:** Haiku (medium)
- **Objetivo:** detetar problemas em produção.
- **Dependências:** DEP-01
- **Ficheiros:** `apps/api/src/plugins/metrics.ts`, `docs/ops/OBSERVABILITY.md`
- **Resultado esperado:** painel ou endpoint de métricas.
- **Critérios de aceitação:** sem dados pessoais nos logs.
- **Testes:** integração do endpoint de métricas.

### DEP-05. Manuais de utilizador e de administração
- **Descrição:** guia do jogador, guia do organizador (exportação de mapas do OCAD e do OpenOrienteering Mapper para KMZ, world file ou GeoTIFF; alinhamento; fotografias; desfocagem; desafios) e guia do administrador, em português europeu e inglês.
- **Prioridade:** S · **Complexidade:** M · **Modelo:** Opus (medium)
- **Objetivo:** autonomia dos utilizadores.
- **Dependências:** F7 concluída
- **Ficheiros:** `docs/user/**`
- **Resultado esperado:** guias com capturas de ecrã da interface aprovada.
- **Critérios de aceitação:** revistos pelo Opus numa sessão nova e validados pelo utilizador; terminologia coerente com o glossário.
- **Testes:** verificação de ligações.

### DEP-06. Documentação técnica
- **Descrição:** README atualizado, guia de instalação, referência OpenAPI, atualização dos ADR, glossário (termos de orientação e técnicos).
- **Prioridade:** M · **Complexidade:** S · **Modelo:** Haiku (medium)
- **Objetivo:** permitir continuar o projeto.
- **Dependências:** F8 concluída
- **Ficheiros:** `README.md`, `docs/**`
- **Resultado esperado:** documentação técnica completa.
- **Critérios de aceitação:** um programador novo põe o projeto a correr só com o README.
- **Testes:** verificação de ligações; teste de instalação limpa em CI.
