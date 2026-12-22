# OriGuesser: Prompts dos Agentes

**Versão:** 2.0 (22 de dezembro de 2026)
**Gerado por:** `docs/planning/tools/generate-prompts.mjs`, a partir de `TASK_BREAKDOWN.md` e `MODEL_ASSIGNMENTS.md`. Depois de alterar esses documentos, volta a gerar este ficheiro em vez de o editar à mão.

## Sumário

Este documento contém um prompt pronto a usar por cada uma das 80 tarefas. Cada prompt é composto por duas partes: o **bloco comum** (ponto 1), igual para todas as tarefas, e o **prompt da tarefa** (ponto 3). As duas partes usam-se por esta ordem, com os marcadores substituídos, quer a tarefa seja executada na sessão principal (Opus 5.6), quer numa sessão ou num subagente do Haiku 5.5. Os prompts das tarefas concluídas em F0 mantêm-se como registo.

| Marcador | Substituir por |
|---|---|
| `{{RAMO}}` | Nome do ramo da tarefa (por exemplo `task/aut-01-email-password`) |
| `{{RESERVAS}}` | Lista exata de ficheiros e diretórios reservados em `STATUS.md` |
| `{{CONTEXTO_ATUAL}}` | Factos verificados: interfaces já integradas, caminhos reais, decisões recentes relevantes |
| `{{NUMERO_MIGRACAO}}` | Número da migração atribuído pelo orquestrador (só nas tarefas de base de dados) |

## 1. Bloco comum (incluir no início de todos os prompts)

```text
Contexto do projeto
O OriGuesser é um jogo web de treino de orientação (desporto), ao estilo do GeoGuessr: em cada ronda o
jogador vê uma fotografia do terreno urbano e marca num mapa de orientação (norma ISSprOM 2019-2) o local
onde julga estar. A pontuação depende da distância e, se o desafio o definir, do tempo.
Arquitetura: monorepo pnpm (apps/web React + Vite + MapLibre GL JS; apps/api Fastify + Drizzle +
PostgreSQL/PostGIS; packages/shared com contratos zod, georreferenciação e pontuação; packages/theme com
tokens). Armazenamento compatível S3, e-mail por SMTP, tudo em Docker.

Antes de começar, lê:
- docs/planning/MASTER_PLAN.md (arquitetura e convenções, ponto 4)
- docs/planning/USER_DECISIONS.md (decisões aprovadas e pendentes)
- a entrada da tua tarefa em docs/planning/TASK_BREAKDOWN.md
- CONTRIBUTING.md e docs/adr/ (se já existirem)

Regras obrigatórias
1. Trabalha apenas no ramo {{RAMO}} e altera apenas estes ficheiros e diretórios: {{RESERVAS}}.
   Se precisares de alterar outro ficheiro, para e explica porquê no relatório.
2. Identificadores de código em inglês; documentação e texto da interface em português europeu (grafia de
   Portugal), através do i18n.
3. O design pertence exclusivamente ao utilizador. Não escolhas cores, tipos de letra, layouts definitivos,
   animações, iconografia nem marca. Usa apenas os tokens de packages/theme e componentes headless.
4. Não copies, traduzas nem parafraseies código do repositório Openguess (licença GPL-3.0).
5. Não tomes decisões reservadas ao utilizador (USER_DECISIONS.md). Perante uma decisão nova com impacto na
   arquitetura, no custo, na privacidade ou na experiência, para e regista-a no relatório.
6. Valida todas as entradas da API com zod; erros no formato { error: { code, message, details? } }.
7. Não acrescentes dependências sem as justificar no relatório.
8. Escreve testes para todo o comportamento novo; os testes devem falhar sem a alteração.
   Nunca desatives, saltes ou enfraqueças testes existentes.
9. Commits em inglês no formato Conventional Commits, com o identificador da tarefa no âmbito
   (por exemplo: feat(aut-01): add password login).
10. Não inventes resultados: se um teste falhar ou um passo não for feito, di-lo no relatório.

Contexto atual (fornecido pelo orquestrador)
{{CONTEXTO_ATUAL}}

Relatório final obrigatório
1. Resumo do que foi feito.
2. Ficheiros criados e alterados.
3. Comandos executados (pnpm lint, pnpm typecheck, testes) e resultado, com a saída relevante.
4. Cada critério de aceitação: cumprido ou não cumprido, com evidência.
5. Decisões técnicas tomadas e porquê.
6. Dúvidas e decisões que devem ser levadas ao utilizador.
7. Dependências acrescentadas e justificação.
```

## 2. Índice

| Tarefa | Título | Modelo (esforço) | Revisor |
|---|---|---|---|
| [ARQ-01](#arq-01) | Monorepo e configuração base | Sonnet (medium) | Opus |
| [ARQ-02](#arq-02) | Pacote partilhado (contratos e utilitários) | Opus (high) | Sonnet |
| [ARQ-03](#arq-03) | Docker para desenvolvimento | Haiku (medium) | Sonnet |
| [ARQ-04](#arq-04) | Integração contínua | Haiku (medium) | Sonnet |
| [ARQ-05](#arq-05) | Convenções e registos de decisão | Sonnet (medium) | Opus |
| [ARQ-06](#arq-06) | Estrutura do tema (sem design) | Sonnet (medium) | Opus |
| [ARQ-07](#arq-07) | Esqueleto da aplicação web | Sonnet (medium) | Opus |
| [ARQ-08](#arq-08) | Esqueleto da API | Sonnet (high) | Opus |
| [BD-01](#bd-01) | Esquema do núcleo | Opus (high) | Opus (sessão nova) |
| [BD-02](#bd-02) | Esquema de mapas | Opus (high) | Opus (sessão nova) |
| [BD-03](#bd-03) | Esquema de fotografias e moderação | Opus (high) | Opus (sessão nova) |
| [BD-04](#bd-04) | Esquema de jogo | Opus (high) | Opus (sessão nova) |
| [BD-05](#bd-05) | Dados de demonstração e fábricas | Haiku (medium) | Opus |
| [BD-06](#bd-06) | Índices e vistas para rankings e estatísticas | Opus (high) | Opus (sessão nova) |
| [AUT-01](#aut-01) | Registo e login com e-mail e palavra-passe | Opus (high) | Opus (sessão nova) |
| [AUT-02](#aut-02) | Confirmação de e-mail e recuperação de palavra-passe | Opus (high) | Opus (sessão nova) |
| [AUT-03](#aut-03) | Ligação mágica por e-mail | Opus (high) | Opus (sessão nova) |
| [AUT-04](#aut-04) | Modo convidado | Opus (medium) | Opus (sessão nova) |
| [AUT-05](#aut-05) | Autorização por papéis | Opus (high) | Opus (sessão nova) |
| [AUT-06](#aut-06) | Gestão de conta e direitos RGPD | Opus (high) | Opus (sessão nova) |
| [AUT-07](#aut-07) | Convites e adesão a clubes | Opus (high) | Opus (sessão nova) |
| [MAP-01](#map-01) | Módulo de georreferenciação | Opus (high) | Opus (sessão nova) |
| [MAP-02](#map-02) | Importação de mapas e alinhamento por pontos de controlo (API) | Opus (medium) | Opus (sessão nova) |
| [MAP-03](#map-03) | Derivados da imagem do mapa | Opus (medium) | Opus (sessão nova) |
| [MAP-04](#map-04) | Componente de vista do mapa de orientação | Opus (high) | Opus (sessão nova) |
| [MAP-05](#map-05) | Ferramenta de alinhamento manual (interface funcional) | Opus (medium) | Opus (sessão nova) |
| [MAP-06](#map-06) | Adaptadores de formatos de georreferenciação | Opus (high) | Opus (sessão nova) |
| [FOT-01](#fot-01) | Upload de fotografias e abstração de armazenamento | Opus (high) | Opus (sessão nova) |
| [FOT-02](#fot-02) | Extração de metadados EXIF | Opus (medium) | Opus (sessão nova) |
| [FOT-03](#fot-03) | Derivados sem EXIF | Opus (high) | Opus (sessão nova) |
| [FOT-04](#fot-04) | Desfocagem de regiões (API) | Opus (high) | Opus (sessão nova) |
| [FOT-05](#fot-05) | Editor de desfocagem (interface funcional) | Opus (medium) | Opus (sessão nova) |
| [FOT-06](#fot-06) | Posicionamento manual da fotografia | Opus (medium) | Opus (sessão nova) |
| [FOT-07](#fot-07) | Submissão de fotografias por jogadores | Opus (medium) | Opus (sessão nova) |
| [JOG-01](#jog-01) | Estratégias de pontuação | Opus (high) | Opus (sessão nova) |
| [JOG-02](#jog-02) | Gestão de desafios (API) | Opus (medium) | Opus (sessão nova) |
| [JOG-03](#jog-03) | Motor de partida | Opus (high) | Opus (sessão nova) |
| [JOG-04](#jog-04) | Proteções contra batota | Opus (high) | Opus (sessão nova) |
| [JOG-05](#jog-05) | Jogo como convidado | Opus (medium) | Opus (sessão nova) |
| [UI-01](#ui-01) | Fluxo de jogo funcional (sem design) | Opus (medium) | Opus (sessão nova) |
| [UI-02](#ui-02) | Páginas de autenticação (funcionais) | Opus (medium) | Opus (sessão nova) |
| [UI-03](#ui-03) | Navegação e estrutura de páginas | Opus (medium) | Opus (sessão nova) |
| [UI-04](#ui-04) | Infraestrutura de internacionalização | Haiku (medium) | Opus |
| [UI-05](#ui-05) | Acessibilidade base | Opus (medium) | Opus (sessão nova) |
| [UI-10](#ui-10) | Recolha das decisões de design (porta G-Design) | Sonnet (high) | Utilizador |
| [UI-11](#ui-11) | Aplicação dos tokens aprovados | Opus (medium) | Opus (sessão nova) e utilizador |
| [UI-12](#ui-12) | Layouts e componentes aprovados | Opus (medium) | Opus (sessão nova) e utilizador |
| [UI-13](#ui-13) | Animações e transições aprovadas | Opus (medium) | Opus (sessão nova) e utilizador |
| [UI-14](#ui-14) | Temas claro e escuro | Haiku (medium) | Opus e utilizador |
| [ADM-01](#adm-01) | Gestão de mapas | Opus (medium) | Opus (sessão nova) |
| [ADM-02](#adm-02) | Gestão de fotografias | Opus (medium) | Opus (sessão nova) |
| [ADM-03](#adm-03) | Fila de moderação | Opus (medium) | Opus (sessão nova) |
| [ADM-04](#adm-04) | Gestão de desafios e pontuação | Opus (medium) | Opus (sessão nova) |
| [ADM-05](#adm-05) | Gestão de utilizadores e papéis | Opus (high) | Opus (sessão nova) |
| [ADM-06](#adm-06) | Registo de auditoria | Opus (medium) | Opus (sessão nova) |
| [ADM-07](#adm-07) | Gestão de clubes e membros | Opus (high) | Opus (sessão nova) |
| [RNK-01](#rnk-01) | Cálculo de rankings | Opus (high) | Opus (sessão nova) |
| [RNK-02](#rnk-02) | API de rankings | Opus (medium) | Opus (sessão nova) |
| [RNK-03](#rnk-03) | Perfis públicos | Opus (medium) | Opus (sessão nova) |
| [RNK-04](#rnk-04) | Interface de rankings e perfis | Opus (medium) | Opus (sessão nova) |
| [EST-01](#est-01) | Histórico de partidas | Opus (medium) | Opus (sessão nova) |
| [EST-02](#est-02) | Estatísticas pessoais | Opus (medium) | Opus (sessão nova) |
| [EST-03](#est-03) | Estatísticas por desafio | Opus (medium) | Opus (sessão nova) |
| [EST-04](#est-04) | Interface de histórico e estatísticas | Opus (medium) | Opus (sessão nova) |
| [TST-01](#tst-01) | Infraestrutura de testes | Sonnet (high) | Opus |
| [TST-02](#tst-02) | Testes ponta a ponta | Opus (medium) | Opus (sessão nova) |
| [TST-03](#tst-03) | Matriz de autorização | Opus (high) | Opus (sessão nova) |
| [TST-04](#tst-04) | Regressão visual | Haiku (medium) | Opus |
| [TST-05](#tst-05) | Testes de carga leves | Haiku (medium) | Opus |
| [SEG-01](#seg-01) | Cabeçalhos, CSP, CORS e CSRF | Opus (high) | Opus (sessão nova) |
| [SEG-02](#seg-02) | Limites de pedidos e uploads seguros | Opus (high) | Opus (sessão nova) |
| [SEG-03](#seg-03) | Auditoria de segurança | Opus (high) | Opus (sessão nova) |
| [SEG-04](#seg-04) | Proteção de dados (RGPD) | Opus (high) | Opus (sessão nova) |
| [SEG-05](#seg-05) | Otimização de desempenho | Opus (high) | Opus (sessão nova) |
| [DEP-01](#dep-01) | Imagens Docker de produção | Opus (medium) | Opus (sessão nova) |
| [DEP-02](#dep-02) | Pipeline de deploy | Opus (high) | Opus (sessão nova) |
| [DEP-03](#dep-03) | Backups e restauro | Opus (medium) | Opus (sessão nova) |
| [DEP-04](#dep-04) | Observabilidade | Haiku (medium) | Opus |
| [DEP-05](#dep-05) | Manuais de utilizador e de administração | Opus (medium) | Opus (sessão nova) e utilizador |
| [DEP-06](#dep-06) | Documentação técnica | Haiku (medium) | Opus |

## 3. Prompts por tarefa


### Área: Arquitetura e configuração inicial

<a id="arq-01"></a>
#### ARQ-01. Monorepo e configuração base

**Modelo:** Sonnet 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ARQ-01: Monorepo e configuração base

Contexto específico
Área: Arquitetura e configuração inicial.
Dependências (já integradas): Nenhuma

Objetivo
Dar uma base comum, para que os agentes trabalhem com as mesmas regras.

Instruções
1. Criar o monorepo pnpm com `apps/web`, `apps/api`, `packages/shared` e `packages/theme` vazios, TypeScript em modo estrito, ESLint, Prettier, EditorConfig, `.gitignore`, `.nvmrc` (Node LTS) e ficheiro `LICENSE`.
2. Usa as versões estáveis atuais das ferramentas e fixa-as no `package.json` (sem intervalos largos).
3. Não introduzas ferramentas ou padrões que não estejam no ponto 4 do `MASTER_PLAN.md`; se achares necessário, regista como dúvida no relatório.
4. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `eslint.config.js`, `.prettierrc`, `.editorconfig`, `.nvmrc`, `LICENSE`, `*/package.json`, `*/tsconfig.json`

Resultado esperado
`pnpm install` funciona; os scripts `lint`, `typecheck`, `test`, `build` e `format` existem na raiz e em cada pacote.

Critérios de aceitação
Modo `strict` ativo em todos os pacotes; importação de `@origuesser/shared` funciona a partir de `apps/web` e de `apps/api`; ficheiro `LICENSE` com a licença MIT (P14) e campo `license: "MIT"` em todos os `package.json`.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Um teste mínimo (*smoke test*) por pacote em Vitest; `pnpm lint` falha num ficheiro de teste com um erro intencional (verificado e depois removido).
```

<a id="arq-02"></a>
#### ARQ-02. Pacote partilhado (contratos e utilitários)

**Modelo:** Opus 5.5, esforço `high` · **Revisor:** Sonnet · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ARQ-02: Pacote partilhado (contratos e utilitários)

Contexto específico
Área: Arquitetura e configuração inicial.
Dependências (já integradas): ARQ-01

Objetivo
Ter uma fonte única de verdade para os tipos e regras usados pela web e pela API.

Instruções
1. Estruturar `packages/shared` com `contracts/` (esquemas zod), `geo/`, `georef/`, `scoring/`, `errors/` e `i18n-keys/`; definir o formato de erro da API e os tipos base (`LatLng`, `PixelPoint`, `UserRole`, identificadores).
2. Usa as versões estáveis atuais das ferramentas e fixa-as no `package.json` (sem intervalos largos).
3. Não introduzas ferramentas ou padrões que não estejam no ponto 4 do `MASTER_PLAN.md`; se achares necessário, regista como dúvida no relatório.
4. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`packages/shared/src/**`

Resultado esperado
Pacote compilável, com exportações públicas documentadas e `haversineMeters` implementada.

Critérios de aceitação
`haversineMeters` com erro inferior a 0,5 % face a valores de referência; tipos exportados sem `any`; ADR-0002 descreve as convenções dos contratos.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários de `haversineMeters` (casos conhecidos, antípodas, distância zero); testes dos esquemas base.
```

<a id="arq-03"></a>
#### ARQ-03. Docker para desenvolvimento

**Modelo:** Haiku 5.5, esforço `medium` · **Revisor:** Sonnet · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ARQ-03: Docker para desenvolvimento

Contexto específico
Área: Arquitetura e configuração inicial.
Dependências (já integradas): ARQ-01

Objetivo
Ambiente local reproduzível para todos os agentes.

Instruções
1. `docker-compose.dev.yml` com PostgreSQL 16 e PostGIS, MinIO (com *bucket* criado ao arrancar) e Mailpit; `.env.example`.
2. Usa as versões estáveis atuais das ferramentas e fixa-as no `package.json` (sem intervalos largos).
3. Não introduzas ferramentas ou padrões que não estejam no ponto 4 do `MASTER_PLAN.md`; se achares necessário, regista como dúvida no relatório.
4. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`infra/docker/docker-compose.dev.yml`, `.env.example`, `infra/docker/README.md`

Resultado esperado
`docker compose up` arranca os três serviços com *health checks*.

Critérios de aceitação
A extensão PostGIS está ativa; o MinIO aceita escrita com as credenciais de exemplo; o Mailpit está acessível; não há segredos reais versionados.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Script `infra/docker/check.sh` que verifica os três serviços (executado em CI na ARQ-04).
```

<a id="arq-04"></a>
#### ARQ-04. Integração contínua

**Modelo:** Haiku 5.5, esforço `medium` · **Revisor:** Sonnet · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ARQ-04: Integração contínua

Contexto específico
Área: Arquitetura e configuração inicial.
Dependências (já integradas): ARQ-01, ARQ-03

Objetivo
Impedir integrações que partam o projeto.

Instruções
1. Fluxo de trabalho do GitHub Actions com instalação em cache, lint, typecheck, testes unitários, testes de integração com serviços Docker e build.
2. Usa as versões estáveis atuais das ferramentas e fixa-as no `package.json` (sem intervalos largos).
3. Não introduzas ferramentas ou padrões que não estejam no ponto 4 do `MASTER_PLAN.md`; se achares necessário, regista como dúvida no relatório.
4. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`.github/workflows/ci.yml`

Resultado esperado
CI corre em cada push e em cada PR.

Critérios de aceitação
CI a verde no ramo principal; falha quando um teste falha (verificado com um PR de teste).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Execução real do fluxo no PR.
```

<a id="arq-05"></a>
#### ARQ-05. Convenções e registos de decisão

**Modelo:** Sonnet 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ARQ-05: Convenções e registos de decisão

Contexto específico
Área: Arquitetura e configuração inicial.
Dependências (já integradas): ARQ-01

Objetivo
Regras escritas que os agentes consultam antes de programar.

Instruções
1. `CONTRIBUTING.md` (convenções da secção 4.11 do `MASTER_PLAN.md`, Conventional Commits, nomes de ramos por tarefa), modelo de ADR e ADR-0001 (arquitetura).
2. Usa as versões estáveis atuais das ferramentas e fixa-as no `package.json` (sem intervalos largos).
3. Não introduzas ferramentas ou padrões que não estejam no ponto 4 do `MASTER_PLAN.md`; se achares necessário, regista como dúvida no relatório.
4. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`CONTRIBUTING.md`, `docs/adr/0000-template.md`, `docs/adr/0001-architecture.md`

Resultado esperado
Documentação de convenções completa.

Critérios de aceitação
Coerente com o `MASTER_PLAN.md`; em português europeu; sem decisões novas não aprovadas.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Verificação de ligações internas (script de *link check* em CI).
```

<a id="arq-06"></a>
#### ARQ-06. Estrutura do tema (sem design)

**Modelo:** Sonnet 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ARQ-06: Estrutura do tema (sem design)

Contexto específico
Área: Arquitetura e configuração inicial.
Dependências (já integradas): ARQ-01

Objetivo
Permitir aplicar mais tarde o design do utilizador só pela troca de valores.

Instruções
1. Criar `packages/theme` com o esquema de tokens (nomes semânticos: `color.surface`, `color.text`, `space.*`, `radius.*`, `font.*`, `motion.*`), a geração de variáveis CSS `--og-*` e **um único tema neutro de desenvolvimento**, marcado como provisório.
2. Usa as versões estáveis atuais das ferramentas e fixa-as no `package.json` (sem intervalos largos).
3. Não introduzas ferramentas ou padrões que não estejam no ponto 4 do `MASTER_PLAN.md`; se achares necessário, regista como dúvida no relatório.
4. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`packages/theme/src/tokens.ts`, `packages/theme/src/themes/dev-neutral.ts`, `packages/theme/src/css.ts`

Resultado esperado
CSS gerado com as variáveis; mecanismo de troca de tema (`data-theme`).

Critérios de aceitação
O tema neutro usa apenas escala de cinzentos e tipografia do sistema; o ficheiro tem o comentário `PROVISIONAL: not an approved design`; não existe nenhuma escolha de identidade visual.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitário: todos os tokens do esquema têm valor no tema; a troca de tema altera as variáveis.
```

<a id="arq-07"></a>
#### ARQ-07. Esqueleto da aplicação web

**Modelo:** Sonnet 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ARQ-07: Esqueleto da aplicação web

Contexto específico
Área: Arquitetura e configuração inicial.
Dependências (já integradas): ARQ-02, ARQ-06

Objetivo
Base funcional da interface sem decisões visuais.

Instruções
1. Vite, React e TypeScript, React Router, TanStack Query, cliente HTTP tipado com os contratos de `shared`, biblioteca de componentes *headless* (provisória: Radix Primitives), estrutura `features/`.
2. Usa as versões estáveis atuais das ferramentas e fixa-as no `package.json` (sem intervalos largos).
3. Não introduzas ferramentas ou padrões que não estejam no ponto 4 do `MASTER_PLAN.md`; se achares necessário, regista como dúvida no relatório.
4. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/**`

Resultado esperado
Aplicação arranca com uma página inicial vazia e o tema neutro.

Critérios de aceitação
O cliente de API trata erros no formato comum; `pnpm --filter web build` produz o bundle.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Vitest e Testing Library: renderização da raiz; teste do cliente de API com respostas simuladas.
```

<a id="arq-08"></a>
#### ARQ-08. Esqueleto da API

**Modelo:** Sonnet 5.5, esforço `high` · **Revisor:** Opus · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ARQ-08: Esqueleto da API

Contexto específico
Área: Arquitetura e configuração inicial.
Dependências (já integradas): ARQ-02, ARQ-03

Objetivo
Base da API onde os módulos se registam.

Instruções
1. Fastify com configuração validada (zod sobre `process.env`), logging estruturado (pino), tratamento de erros comum, *health check* `/health`, registo de módulos, ligação ao Drizzle, geração de OpenAPI a partir dos esquemas.
2. Usa as versões estáveis atuais das ferramentas e fixa-as no `package.json` (sem intervalos largos).
3. Não introduzas ferramentas ou padrões que não estejam no ponto 4 do `MASTER_PLAN.md`; se achares necessário, regista como dúvida no relatório.
4. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/app.ts`, `apps/api/src/config.ts`, `apps/api/src/plugins/**`, `apps/api/src/db/**`

Resultado esperado
`GET /health` responde com o estado da base de dados.

Critérios de aceitação
A configuração inválida impede o arranque com uma mensagem clara; os erros nunca expõem *stack traces* em produção; o OpenAPI é servido em `/docs` apenas em desenvolvimento.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
`fastify.inject` para `/health` e para o tratamento de erros.
```


### Área: Base de dados e backend

<a id="bd-01"></a>
#### BD-01. Esquema do núcleo

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa BD-01: Esquema do núcleo

Contexto específico
Área: Base de dados e backend.
Dependências (já integradas): ARQ-08

Objetivo
Suportar contas, sessões, papéis e clubes.

Instruções
1. Tabelas `users`, `sessions`, `auth_tokens` (ligação mágica, confirmação, recuperação), `organizations`, `memberships` (papel por organização), `platform_roles`; migração inicial.
2. Define o esquema com Drizzle; tabelas e colunas em `snake_case`, identificadores TypeScript em `camelCase`.
3. Gera a migração com o número `{{NUMERO_MIGRACAO}}` e revê o SQL gerado; nunca alteres migrações já integradas.
4. Geometrias em SRID 4326 (WGS84); documenta a ordem das coordenadas (GeoJSON usa [longitude, latitude]).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/db/schema/core.ts`, `infra/db/migrations/0000_citext.sql` e `0001_core.sql` (com reversão em `down/`), `apps/api/scripts/*rollback*`, `infra/db/README.md`

Resultado esperado
Migração aplicável e reversível.

Critérios de aceitação
E-mail único sem distinção de maiúsculas (`citext`); os tokens só guardam o hash; chaves estrangeiras com `ON DELETE` coerente com o apagamento de conta (RGPD); índices nas colunas de pesquisa.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração com Testcontainers: aplicar e reverter a migração; restrições de unicidade.
```

<a id="bd-02"></a>
#### BD-02. Esquema de mapas

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa BD-02: Esquema de mapas

Contexto específico
Área: Base de dados e backend.
Dependências (já integradas): BD-01

Objetivo
Guardar mapas e a sua georreferenciação.

Instruções
1. Tabelas `orienteering_maps` (nome, escala, norma ISSprOM/ISOM, organização, ficheiro, dimensões em píxeis, extensão `geometry(Polygon, 4326)`) e `map_control_points` (píxel e ponto WGS84).
2. Define o esquema com Drizzle; tabelas e colunas em `snake_case`, identificadores TypeScript em `camelCase`.
3. Gera a migração com o número `{{NUMERO_MIGRACAO}}` e revê o SQL gerado; nunca alteres migrações já integradas.
4. Geometrias em SRID 4326 (WGS84); documenta a ordem das coordenadas (GeoJSON usa [longitude, latitude]).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/db/schema/maps.ts`, migração seguinte

Resultado esperado
Tabelas com índices espaciais GiST.

Critérios de aceitação
A extensão do mapa é recalculada quando os pontos de controlo mudam; a norma é um `enum` que admite ISOM, para a futura floresta.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: inserir um mapa e consultar se um ponto está dentro (`ST_Contains`).
```

<a id="bd-03"></a>
#### BD-03. Esquema de fotografias e moderação

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa BD-03: Esquema de fotografias e moderação

Contexto específico
Área: Base de dados e backend.
Dependências (já integradas): BD-02

Objetivo
Suportar o fluxo de fotografias com desfocagem e moderação.

Instruções
1. Tabelas `photos` (autor, mapa, ponto `geometry(Point, 4326)`, direção, data, origem da posição `exif` ou `manual`, estado `pending`, `approved` ou `rejected`, chaves de armazenamento do original e dos derivados), `photo_blur_regions` e `moderation_events`.
2. Define o esquema com Drizzle; tabelas e colunas em `snake_case`, identificadores TypeScript em `camelCase`.
3. Gera a migração com o número `{{NUMERO_MIGRACAO}}` e revê o SQL gerado; nunca alteres migrações já integradas.
4. Geometrias em SRID 4326 (WGS84); documenta a ordem das coordenadas (GeoJSON usa [longitude, latitude]).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/db/schema/photos.ts`, migração seguinte

Resultado esperado
Tabelas e estados coerentes.

Critérios de aceitação
Uma fotografia `approved` tem obrigatoriamente derivados gerados; o histórico de moderação é só de acrescento (*append-only*).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: restrições de estado; consulta por mapa e estado.
```

<a id="bd-04"></a>
#### BD-04. Esquema de jogo

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa BD-04: Esquema de jogo

Contexto específico
Área: Base de dados e backend.
Dependências (já integradas): BD-03

Objetivo
Suportar desafios, partidas e pontuação auditável.

Instruções
1. Tabelas `scoring_configs` (estratégia, versão, parâmetros JSON, imutáveis depois de usadas), `challenges`, `challenge_photos`, `games`, `game_rounds` (início e fim no servidor), `guesses` (ponto, distância, pontos).
2. Define o esquema com Drizzle; tabelas e colunas em `snake_case`, identificadores TypeScript em `camelCase`.
3. Gera a migração com o número `{{NUMERO_MIGRACAO}}` e revê o SQL gerado; nunca alteres migrações já integradas.
4. Geometrias em SRID 4326 (WGS84); documenta a ordem das coordenadas (GeoJSON usa [longitude, latitude]).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/db/schema/game.ts`, migração seguinte

Resultado esperado
Modelo de dados que permite recalcular qualquer pontuação.

Critérios de aceitação
Uma `scoring_config` usada numa partida não pode ser alterada (*trigger* ou regra de serviço testada); uma partida de convidado não aparece em rankings.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: tentar alterar uma configuração usada falha; integridade referencial.
```

<a id="bd-05"></a>
#### BD-05. Dados de demonstração e fábricas

**Modelo:** Haiku 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** S · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa BD-05: Dados de demonstração e fábricas

Contexto específico
Área: Base de dados e backend.
Dependências (já integradas): BD-04, MAP-02, FOT-03

Objetivo
Ambiente de demonstração e testes reprodutíveis.

Instruções
1. Script de *seed* com utilizadores de cada papel, dois clubes, um mapa de exemplo **com licença livre ou criado para o efeito**, fotografias de teste sem dados pessoais e desafios; fábricas para testes.
2. Define o esquema com Drizzle; tabelas e colunas em `snake_case`, identificadores TypeScript em `camelCase`.
3. Gera a migração com o número `{{NUMERO_MIGRACAO}}` e revê o SQL gerado; nunca alteres migrações já integradas.
4. Geometrias em SRID 4326 (WGS84); documenta a ordem das coordenadas (GeoJSON usa [longitude, latitude]).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`infra/db/seed/**`, `apps/api/test/factories/**`

Resultado esperado
`pnpm db:seed` cria um ambiente jogável.

Critérios de aceitação
Nenhum dado pessoal real; a licença dos recursos fica documentada; o *seed* pode correr duas vezes sem duplicar dados.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
O *seed* corre em CI contra uma base vazia.
```

<a id="bd-06"></a>
#### BD-06. Índices e vistas para rankings e estatísticas

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** S · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa BD-06: Índices e vistas para rankings e estatísticas

Contexto específico
Área: Base de dados e backend.
Dependências (já integradas): BD-04, RNK-01 (coordenação)

Objetivo
Consultas de rankings rápidas.

Instruções
1. Índices compostos e vistas materializadas (ou tabelas agregadas) para rankings e estatísticas, com estratégia de atualização.
2. Define o esquema com Drizzle; tabelas e colunas em `snake_case`, identificadores TypeScript em `camelCase`.
3. Gera a migração com o número `{{NUMERO_MIGRACAO}}` e revê o SQL gerado; nunca alteres migrações já integradas.
4. Geometrias em SRID 4326 (WGS84); documenta a ordem das coordenadas (GeoJSON usa [longitude, latitude]).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/db/schema/views.ts`, migração seguinte

Resultado esperado
Consultas de ranking abaixo de 100 ms com 100 000 palpites.

Critérios de aceitação
Plano de execução (`EXPLAIN`) documentado; atualização sem bloquear leituras.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Teste de desempenho com dados gerados (tempo medido e registado).
```


### Área: Autenticação e gestão de utilizadores

<a id="aut-01"></a>
#### AUT-01. Registo e login com e-mail e palavra-passe

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa AUT-01: Registo e login com e-mail e palavra-passe

Contexto específico
Área: Autenticação e gestão de utilizadores.
Dependências (já integradas): BD-01

Objetivo
Autenticação segura de base.

Instruções
1. Registo, login, logout; hash argon2id; sessões em cookie `HttpOnly`, `Secure`, `SameSite=Lax` guardadas em PostgreSQL; proteção CSRF; limite de pedidos.
2. Usa a OWASP ASVS (nível 2) como referência e indica no relatório os requisitos cobertos.
3. Nunca registes em logs palavras-passe, tokens, hashes ou cookies; os tokens são guardados apenas como hash.
4. As respostas não podem revelar se um e-mail existe na plataforma.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/auth/**`, `apps/api/src/plugins/csrf.ts`, `packages/shared/src/contracts/auth.ts`

Resultado esperado
Rotas `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me`.

Critérios de aceitação
Mensagens de erro que não revelam se o e-mail existe; política mínima de palavra-passe; rotação do identificador de sessão no login; limite de tentativas.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: fluxo completo; palavra-passe errada; limite de pedidos; CSRF rejeitado; sessão expirada.
```

<a id="aut-02"></a>
#### AUT-02. Confirmação de e-mail e recuperação de palavra-passe

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa AUT-02: Confirmação de e-mail e recuperação de palavra-passe

Contexto específico
Área: Autenticação e gestão de utilizadores.
Dependências (já integradas): AUT-01

Objetivo
Contas verificadas e recuperáveis.

Instruções
1. Envio de e-mails por `Mailer` (SMTP; Mailpit em desenvolvimento); confirmação de conta; pedido e redefinição de palavra-passe.
2. Usa a OWASP ASVS (nível 2) como referência e indica no relatório os requisitos cobertos.
3. Nunca registes em logs palavras-passe, tokens, hashes ou cookies; os tokens são guardados apenas como hash.
4. As respostas não podem revelar se um e-mail existe na plataforma.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/infra/mail/**`, `apps/api/src/modules/auth/recovery.ts`, modelos de e-mail em texto simples

Resultado esperado
Fluxos completos testados com o Mailpit.

Critérios de aceitação
Tokens de uso único com validade curta; todas as sessões terminam após redefinir a palavra-passe; e-mails em português europeu, sem design (texto simples até G-Design).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração com `Mailer` simulado; token expirado; token reutilizado.
```

<a id="aut-03"></a>
#### AUT-03. Ligação mágica por e-mail

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa AUT-03: Ligação mágica por e-mail

Contexto específico
Área: Autenticação e gestão de utilizadores.
Dependências (já integradas): AUT-02

Objetivo
Entrada sem palavra-passe (P12).

Instruções
1. Pedido de ligação, envio, consumo do token, criação de sessão; cria a conta se não existir (com confirmação implícita).
2. Usa a OWASP ASVS (nível 2) como referência e indica no relatório os requisitos cobertos.
3. Nunca registes em logs palavras-passe, tokens, hashes ou cookies; os tokens são guardados apenas como hash.
4. As respostas não podem revelar se um e-mail existe na plataforma.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/auth/magic-link.ts`

Resultado esperado
Rotas `/auth/magic-link/request` e `/auth/magic-link/consume`.

Critérios de aceitação
Token de 256 bits guardado só como hash; validade de 15 minutos; uso único; resposta igual exista ou não o e-mail; limite por e-mail e por IP.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: sucesso, expiração, reutilização, limite de pedidos.
```

<a id="aut-04"></a>
#### AUT-04. Modo convidado

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa AUT-04: Modo convidado

Contexto específico
Área: Autenticação e gestão de utilizadores.
Dependências (já integradas): AUT-01

Objetivo
Jogar sem conta (P12).

Instruções
1. Sessão efémera de convidado, sem e-mail; acesso só a desafios públicos; limpeza automática.
2. Usa a OWASP ASVS (nível 2) como referência e indica no relatório os requisitos cobertos.
3. Nunca registes em logs palavras-passe, tokens, hashes ou cookies; os tokens são guardados apenas como hash.
4. As respostas não podem revelar se um e-mail existe na plataforma.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/auth/guest.ts`, tarefa de limpeza

Resultado esperado
Rota `/auth/guest`.

Critérios de aceitação
Os convidados nunca aparecem em rankings nem guardam histórico; sessões apagadas após 24 horas (P16; valor configurável).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: convidado não acede a desafios privados; limpeza remove os dados.
```

<a id="aut-05"></a>
#### AUT-05. Autorização por papéis

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa AUT-05: Autorização por papéis

Contexto específico
Área: Autenticação e gestão de utilizadores.
Dependências (já integradas): AUT-01

Objetivo
Controlo de acesso único e testável.

Instruções
1. Política central `can(actor, action, resource)` com papéis de plataforma e de organização; *hooks* Fastify `requireAuth` e `requireRole`.
2. Usa a OWASP ASVS (nível 2) como referência e indica no relatório os requisitos cobertos.
3. Nunca registes em logs palavras-passe, tokens, hashes ou cookies; os tokens são guardados apenas como hash.
4. As respostas não podem revelar se um e-mail existe na plataforma.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/auth/policy.ts`, `packages/shared/src/auth/roles.ts`

Resultado esperado
Todas as rotas protegidas declaram a ação exigida.

Critérios de aceitação
Negação por omissão; nenhum papel de organização dá acesso a outra organização; ADR-0003 documenta o modelo.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários da política (tabela papel por ação); base para a TST-03.
```

<a id="aut-06"></a>
#### AUT-06. Gestão de conta e direitos RGPD

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa AUT-06: Gestão de conta e direitos RGPD

Contexto específico
Área: Autenticação e gestão de utilizadores.
Dependências (já integradas): AUT-02, AUT-05

Objetivo
Controlo do utilizador sobre a conta (Regulamento (UE) 2016/679).

Instruções
1. Alterar nome e e-mail (com nova confirmação), alterar palavra-passe, exportar dados pessoais (JSON), apagar conta (anonimização das partidas para manter rankings coerentes).
2. Usa a OWASP ASVS (nível 2) como referência e indica no relatório os requisitos cobertos.
3. Nunca registes em logs palavras-passe, tokens, hashes ou cookies; os tokens são guardados apenas como hash.
4. As respostas não podem revelar se um e-mail existe na plataforma.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/account/**`

Resultado esperado
Rotas `/account/*`.

Critérios de aceitação
O apagamento remove os dados pessoais e os originais das fotografias do autor que já não estejam em uso (os que estejam em desafios ficam associados a um autor anonimizado e seguem os prazos da P16); a exportação inclui todos os dados pessoais.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: exportação completa; apagamento e verificação na base de dados e no armazenamento.
```

<a id="aut-07"></a>
#### AUT-07. Convites e adesão a clubes

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa AUT-07: Convites e adesão a clubes

Contexto específico
Área: Autenticação e gestão de utilizadores.
Dependências (já integradas): ADM-07

Objetivo
Gerir membros de clubes (P4).

Instruções
1. Convite por e-mail ou ligação para um clube com um papel; aceitação; saída do clube. (O pedido de criação do clube é tratado na ADM-07.)
2. Usa a OWASP ASVS (nível 2) como referência e indica no relatório os requisitos cobertos.
3. Nunca registes em logs palavras-passe, tokens, hashes ou cookies; os tokens são guardados apenas como hash.
4. As respostas não podem revelar se um e-mail existe na plataforma.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/orgs/invitations.ts`

Resultado esperado
Fluxo de convite completo.

Critérios de aceitação
Só `org_admin` convida; um convite não pode dar um papel superior ao de quem convida; os convites expiram.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: convite aceite, expirado, papel indevido.
```


### Área: Mapas interativos e geolocalização

<a id="map-01"></a>
#### MAP-01. Módulo de georreferenciação

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa MAP-01: Módulo de georreferenciação

Contexto específico
Área: Mapas interativos e geolocalização.
Dependências (já integradas): ARQ-02

Objetivo
Converter cliques no mapa de orientação em coordenadas GPS com precisão.

Instruções
1. `fitAffine(controlPoints)` por mínimos quadrados (3 ou mais pontos), `GeoTransform` com `toLatLng`, `toPixel` e erro residual em metros; cálculo dos 4 cantos da imagem. Projeção local plana adequada à escala urbana.
2. No código, as coordenadas são objetos `{ lat, lng }`; converte para [lng, lat] apenas na fronteira com GeoJSON e MapLibre.
3. Toda a matemática de georreferenciação vive em `packages/shared/src/georef`; a interface só a consome.
4. O MapLibre fica isolado atrás de `OrienteeringMapView`; nenhum outro módulo o importa diretamente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`packages/shared/src/georef/**`

Resultado esperado
Biblioteca pura, sem dependências de interface.

Critérios de aceitação
Ida e volta (`toPixel(toLatLng(p))`) com erro inferior a 0,01 px; erro inferior a 0,5 m num mapa sintético de 1:4000 com rotação de 7 graus; rejeição de pontos colineares com erro claro.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários com mapas sintéticos (rotação, escala, translação), pontos colineares, ruído; testes de propriedades (*property-based*, fast-check).
```

<a id="map-02"></a>
#### MAP-02. Importação de mapas e alinhamento por pontos de controlo (API)

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa MAP-02: Importação de mapas e alinhamento por pontos de controlo (API)

Contexto específico
Área: Mapas interativos e geolocalização.
Dependências (já integradas): BD-02, MAP-01, FOT-01 (abstração de armazenamento)

Objetivo
Pôr mapas no sistema mesmo sem ficheiro de georreferenciação (formato `manual` da P2).

Instruções
1. Upload da imagem do mapa; definição dos metadados (nome, escala, norma); gravação e edição de pontos de controlo; interface `MapImporter` com o importador `manual` (sem ficheiro de georreferenciação).
2. No código, as coordenadas são objetos `{ lat, lng }`; converte para [lng, lat] apenas na fronteira com GeoJSON e MapLibre.
3. Toda a matemática de georreferenciação vive em `packages/shared/src/georef`; a interface só a consome.
4. O MapLibre fica isolado atrás de `OrienteeringMapView`; nenhum outro módulo o importa diretamente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/maps/**`, `packages/shared/src/contracts/maps.ts`

Resultado esperado
Rotas CRUD de mapas e pontos de controlo.

Critérios de aceitação
O mapa só fica `ready` com 3 ou mais pontos e erro residual abaixo de um limiar configurável (provisório: 5 m); só papéis autorizados.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: criar, alinhar, rejeitar alinhamento fraco; autorização.
```

<a id="map-03"></a>
#### MAP-03. Derivados da imagem do mapa

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** S · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa MAP-03: Derivados da imagem do mapa

Contexto específico
Área: Mapas interativos e geolocalização.
Dependências (já integradas): MAP-02

Objetivo
Carregamento rápido no telemóvel.

Instruções
1. Gerar com `sharp` versões em vários tamanhos (e avaliar mosaicos para mapas grandes), servidas por URL assinado ou público em cache.
2. No código, as coordenadas são objetos `{ lat, lng }`; converte para [lng, lat] apenas na fronteira com GeoJSON e MapLibre.
3. Toda a matemática de georreferenciação vive em `packages/shared/src/georef`; a interface só a consome.
4. O MapLibre fica isolado atrás de `OrienteeringMapView`; nenhum outro módulo o importa diretamente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/maps/derivatives.ts`

Resultado esperado
Derivados gerados no upload.

Critérios de aceitação
Derivado principal abaixo de 2 MB para um mapa A4 a 300 ppp; proporções preservadas (os cantos georreferenciados continuam válidos).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração com uma imagem de teste; verificação das dimensões.
```

<a id="map-04"></a>
#### MAP-04. Componente de vista do mapa de orientação

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa MAP-04: Componente de vista do mapa de orientação

Contexto específico
Área: Mapas interativos e geolocalização.
Dependências (já integradas): MAP-01, MAP-03, ARQ-07

Objetivo
Interação principal do jogo (P1).

Instruções
1. `<OrienteeringMapView>` com MapLibre GL JS, fonte `image` posicionada pelos 4 cantos, sem mapa de fundo por omissão, zoom e deslocação, marcador do palpite, linha e ponto correto após o palpite, conversão do clique em `LatLng`.
2. No código, as coordenadas são objetos `{ lat, lng }`; converte para [lng, lat] apenas na fronteira com GeoJSON e MapLibre.
3. Toda a matemática de georreferenciação vive em `packages/shared/src/georef`; a interface só a consome.
4. O MapLibre fica isolado atrás de `OrienteeringMapView`; nenhum outro módulo o importa diretamente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/map/**`

Resultado esperado
Componente reutilizável no jogo e na administração.

Critérios de aceitação
Funciona com toque e rato; o clique converte para o mesmo `LatLng` que o `GeoTransform` (diferença inferior a 0,5 m); o estilo do marcador vem de tokens (sem design próprio); o MapLibre fica isolado atrás da interface do componente.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários da conversão; Playwright: clicar num ponto conhecido de um mapa de teste e verificar as coordenadas.
```

<a id="map-05"></a>
#### MAP-05. Ferramenta de alinhamento manual (interface funcional)

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa MAP-05: Ferramenta de alinhamento manual (interface funcional)

Contexto específico
Área: Mapas interativos e geolocalização.
Dependências (já integradas): MAP-02, MAP-04

Objetivo
Georreferenciar mapas sem ficheiro de georreferenciação.

Instruções
1. Ecrã de administração para marcar pares de pontos (no mapa de orientação e num mapa de fundo OpenStreetMap), ver o erro residual por ponto e uma pré-visualização sobreposta.
2. No código, as coordenadas são objetos `{ lat, lng }`; converte para [lng, lat] apenas na fronteira com GeoJSON e MapLibre.
3. Toda a matemática de georreferenciação vive em `packages/shared/src/georef`; a interface só a consome.
4. O MapLibre fica isolado atrás de `OrienteeringMapView`; nenhum outro módulo o importa diretamente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/admin/maps/align/**`

Resultado esperado
Um administrador alinha um mapa em poucos minutos.

Critérios de aceitação
Permite remover e editar pontos; mostra o erro em metros; a pré-visualização sobreposta tem opacidade ajustável; usa os mosaicos OSM respeitando a política de utilização e a atribuição obrigatória.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Playwright: alinhar o mapa de teste com 4 pontos e gravar.
```

<a id="map-06"></a>
#### MAP-06. Adaptadores de formatos de georreferenciação

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** S · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa MAP-06: Adaptadores de formatos de georreferenciação

Contexto específico
Área: Mapas interativos e geolocalização.
Dependências (já integradas): MAP-02

Objetivo
Importar mapas já georreferenciados sem trabalho manual.

Instruções
1. Importadores aprovados na P2: `kmz` (KMZ/KML com `GroundOverlay`, por cantos ou caixa e rotação), `worldfile` (`.pgw`, `.jgw`, `.tfw` com código EPSG escolhido pelo utilizador, por omissão EPSG:3763) e `geotiff` (georreferenciação interna); reprojeção para WGS84 com `proj4` no servidor. Sem ficheiros nativos OCAD/OOM (P2a).
2. No código, as coordenadas são objetos `{ lat, lng }`; converte para [lng, lat] apenas na fronteira com GeoJSON e MapLibre.
3. Toda a matemática de georreferenciação vive em `packages/shared/src/georef`; a interface só a consome.
4. O MapLibre fica isolado atrás de `OrienteeringMapView`; nenhum outro módulo o importa diretamente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/maps/importers/**`

Resultado esperado
Três importadores (`kmz`, `worldfile`, `geotiff`) registados na interface `MapImporter`.

Critérios de aceitação
Os pontos de controlo gerados coincidem com o ficheiro de origem (erro inferior a 1 m); formatos não suportados dão erro claro.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários com ficheiros de exemplo por formato, incluindo exportações reais do OCAD e do OpenOrienteering Mapper, e um world file em PT-TM06 com pontos de referência conhecidos.
```


### Área: Fotografias e metadados GPS

<a id="fot-01"></a>
#### FOT-01. Upload de fotografias e abstração de armazenamento

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa FOT-01: Upload de fotografias e abstração de armazenamento

Contexto específico
Área: Fotografias e metadados GPS.
Dependências (já integradas): BD-03, AUT-05

Objetivo
Receber fotografias de forma segura.

Instruções
1. `ObjectStorage` (S3/MinIO); upload multipart com limite de tamanho e verificação do tipo real (JPEG, HEIC, PNG); original guardado em *bucket* privado.
2. O original de uma fotografia nunca é servido ao público; só os derivados sem metadados.
3. A desfocagem é aplicada antes de qualquer publicação; não existe caminho que publique sem ela.
4. Usa imagens de teste geradas ou com licença livre e sem dados pessoais reais.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/infra/storage/**`, `apps/api/src/modules/photos/upload.ts`

Resultado esperado
Rota `POST /photos`.

Critérios de aceitação
Rejeita ficheiros disfarçados (extensão falsa); o nome do ficheiro original não é usado como chave; só papéis autorizados; as fotografias de `organizer` e `platform_admin` ficam `approved` automaticamente depois da desfocagem (S3), as de `player` ficam `pending`.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração com MinIO: upload válido, tipo inválido, excesso de tamanho.
```

<a id="fot-02"></a>
#### FOT-02. Extração de metadados EXIF

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa FOT-02: Extração de metadados EXIF

Contexto específico
Área: Fotografias e metadados GPS.
Dependências (já integradas): FOT-01, MAP-01, BD-02

Objetivo
Posicionar automaticamente as fotografias.

Instruções
1. Extrair com `exifr` a latitude, a longitude, a direção e a data; validar que o ponto está dentro da área do mapa escolhido (`ST_Contains`); marcar a origem como `exif`.
2. O original de uma fotografia nunca é servido ao público; só os derivados sem metadados.
3. A desfocagem é aplicada antes de qualquer publicação; não existe caminho que publique sem ela.
4. Usa imagens de teste geradas ou com licença livre e sem dados pessoais reais.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/photos/exif.ts`

Resultado esperado
Fotografia com posição ou com o estado "posição em falta".

Critérios de aceitação
Trata referências N/S/E/W; fotografias sem GPS seguem para posicionamento manual (FOT-06); fora do mapa dá erro explícito.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários com imagens de teste (com GPS, sem GPS, hemisfério sul e oeste); integração da validação espacial.
```

<a id="fot-03"></a>
#### FOT-03. Derivados sem EXIF

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa FOT-03: Derivados sem EXIF

Contexto específico
Área: Fotografias e metadados GPS.
Dependências (já integradas): FOT-01

Objetivo
Não expor a localização nem dados pessoais na imagem servida ao jogador.

Instruções
1. Gerar com `sharp` derivados em vários tamanhos (WebP/AVIF e JPEG de recurso) com orientação corrigida e **todos os metadados removidos**.
2. O original de uma fotografia nunca é servido ao público; só os derivados sem metadados.
3. A desfocagem é aplicada antes de qualquer publicação; não existe caminho que publique sem ela.
4. Usa imagens de teste geradas ou com licença livre e sem dados pessoais reais.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/photos/derivatives.ts`

Resultado esperado
Derivados guardados e referenciados na base de dados.

Critérios de aceitação
Nenhum derivado contém EXIF, XMP nem IPTC (verificado com `exifr`); a orientação visual é a correta.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários: ler os derivados e confirmar a ausência de metadados.
```

<a id="fot-04"></a>
#### FOT-04. Desfocagem de regiões (API)

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa FOT-04: Desfocagem de regiões (API)

Contexto específico
Área: Fotografias e metadados GPS.
Dependências (já integradas): FOT-03

Objetivo
Proteger rostos e matrículas (P13).

Instruções
1. Guardar regiões (retângulos ou polígonos, em coordenadas relativas) e aplicar uma desfocagem forte e irreversível nos derivados; regenerar quando as regiões mudam.
2. O original de uma fotografia nunca é servido ao público; só os derivados sem metadados.
3. A desfocagem é aplicada antes de qualquer publicação; não existe caminho que publique sem ela.
4. Usa imagens de teste geradas ou com licença livre e sem dados pessoais reais.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/photos/blur.ts`

Resultado esperado
Rotas para ler e gravar regiões.

Critérios de aceitação
A desfocagem é aplicada antes de qualquer publicação; os derivados antigos são apagados; a zona desfocada não é recuperável (raio mínimo ou pixelização definida no ADR).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários: comparar píxeis antes e depois; integração: regenerar ao alterar as regiões.
```

<a id="fot-05"></a>
#### FOT-05. Editor de desfocagem (interface funcional)

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa FOT-05: Editor de desfocagem (interface funcional)

Contexto específico
Área: Fotografias e metadados GPS.
Dependências (já integradas): FOT-04, ARQ-07

Objetivo
Permitir aplicar a P13 no carregamento e na moderação.

Instruções
1. Desenhar, mover e apagar regiões sobre a fotografia; pré-visualização.
2. O original de uma fotografia nunca é servido ao público; só os derivados sem metadados.
3. A desfocagem é aplicada antes de qualquer publicação; não existe caminho que publique sem ela.
4. Usa imagens de teste geradas ou com licença livre e sem dados pessoais reais.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/photos/blur-editor/**`

Resultado esperado
Componente reutilizado no carregamento e na moderação.

Critérios de aceitação
Funciona com toque; acessível por teclado (adicionar e remover região); sem design próprio.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Testing Library e Playwright: desenhar uma região e gravar.
```

<a id="fot-06"></a>
#### FOT-06. Posicionamento manual da fotografia

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa FOT-06: Posicionamento manual da fotografia

Contexto específico
Área: Fotografias e metadados GPS.
Dependências (já integradas): FOT-02, MAP-04

Objetivo
Mitigar o risco R2 (precisão do GPS).

Instruções
1. Quando não há GPS, ou para corrigir o GPS impreciso, o autor ou o moderador marca a posição no mapa de orientação (`MAP-04`); origem `manual`.
2. O original de uma fotografia nunca é servido ao público; só os derivados sem metadados.
3. A desfocagem é aplicada antes de qualquer publicação; não existe caminho que publique sem ela.
4. Usa imagens de teste geradas ou com licença livre e sem dados pessoais reais.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/photos/position/**`, `apps/api/src/modules/photos/position.ts`

Resultado esperado
Posição gravada e auditada.

Critérios de aceitação
Fica registado quem alterou a posição, a posição anterior e a nova; mostra a distância entre o GPS e a correção.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração e Playwright.
```

<a id="fot-07"></a>
#### FOT-07. Submissão de fotografias por jogadores

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa FOT-07: Submissão de fotografias por jogadores

Contexto específico
Área: Fotografias e metadados GPS.
Dependências (já integradas): FOT-05, FOT-06, AUT-05

Objetivo
Contribuição comunitária com moderação (P4).

Instruções
1. Jogadores registados propõem fotografias para um mapa; estado `pending`; desfocagem obrigatória antes da submissão (o editor é aberto por omissão); aviso de regras de uso.
2. O original de uma fotografia nunca é servido ao público; só os derivados sem metadados.
3. A desfocagem é aplicada antes de qualquer publicação; não existe caminho que publique sem ela.
4. Usa imagens de teste geradas ou com licença livre e sem dados pessoais reais.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/photos/submit/**`, `apps/api/src/modules/photos/submit.ts`

Resultado esperado
Submissões chegam à fila de moderação.

Critérios de aceitação
Um `player` nunca publica diretamente; limite diário de submissões configurável.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: estado `pending`; autorização; limite.
```


### Área: Sistema de jogo e pontuação

<a id="jog-01"></a>
#### JOG-01. Estratégias de pontuação

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa JOG-01: Estratégias de pontuação

Contexto específico
Área: Sistema de jogo e pontuação.
Dependências (já integradas): ARQ-02

Objetivo
Pontuação configurável por desafio (P6).

Instruções
1. Interface `ScoringStrategy` e as estratégias `distance_exponential` e `distance_time`, com esquemas zod de parâmetros e versão.
2. O servidor é a autoridade: tempo, sorteio, distância e pontos são calculados na API.
3. Nenhuma resposta anterior ao palpite pode conter a localização real, o nome do ficheiro original ou metadados.
4. A lógica de pontuação é a de `packages/shared/src/scoring`; não a dupliques.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`packages/shared/src/scoring/**`

Resultado esperado
Funções puras e deterministas.

Critérios de aceitação
Pontuação monotonamente não crescente com a distância; máximo dentro do raio de tolerância; nunca negativa; parâmetros por omissão da P17 (`maxPoints = 5000`, `toleranceMeters = 5`, `halfPointsDistanceMeters = 50`, `timeWeight = 0`).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários e de propriedades (monotonia, limites, determinismo); valores de referência com os parâmetros por omissão: 5000 pontos a 0 m e a 5 m, 2500 a 50 m, 53 a 300 m (com arredondamento ao inteiro).
```

<a id="jog-02"></a>
#### JOG-02. Gestão de desafios (API)

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa JOG-02: Gestão de desafios (API)

Contexto específico
Área: Sistema de jogo e pontuação.
Dependências (já integradas): BD-04, JOG-01, AUT-05

Objetivo
Organizadores criam treinos.

Instruções
1. CRUD de desafios: mapa, fotografias (só `approved`), número de rondas, tempo limite, visibilidade (pública, clube, privada), configuração de pontuação (cria uma nova versão quando é alterada).
2. O servidor é a autoridade: tempo, sorteio, distância e pontos são calculados na API.
3. Nenhuma resposta anterior ao palpite pode conter a localização real, o nome do ficheiro original ou metadados.
4. A lógica de pontuação é a de `packages/shared/src/scoring`; não a dupliques.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/challenges/**`, `packages/shared/src/contracts/challenges.ts`

Resultado esperado
Rotas `/challenges`.

Critérios de aceitação
Um desafio exige pelo menos N fotografias aprovadas (N igual ao número de rondas); alterar a pontuação de um desafio já jogado cria uma nova versão.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: CRUD, autorização, versionamento.
```

<a id="jog-03"></a>
#### JOG-03. Motor de partida

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa JOG-03: Motor de partida

Contexto específico
Área: Sistema de jogo e pontuação.
Dependências (já integradas): JOG-02

Objetivo
Núcleo do jogo.

Instruções
1. Criar a partida; sortear as fotografias; iniciar as rondas com hora do servidor; receber o palpite; calcular a distância e os pontos no servidor; devolver o resultado da ronda e o resumo final.
2. O servidor é a autoridade: tempo, sorteio, distância e pontos são calculados na API.
3. Nenhuma resposta anterior ao palpite pode conter a localização real, o nome do ficheiro original ou metadados.
4. A lógica de pontuação é a de `packages/shared/src/scoring`; não a dupliques.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/game/**`, `packages/shared/src/contracts/game.ts`

Resultado esperado
Rotas `/games`, `/games/:id/rounds/:n/guess`, `/games/:id/summary`.

Critérios de aceitação
Palpites fora do tempo são rejeitados (com tolerância de rede configurável); ronda só aceita um palpite; ordem das rondas respeitada; transações sem condições de corrida.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: partida completa, palpite duplicado, tempo esgotado, pedidos concorrentes.
```

<a id="jog-04"></a>
#### JOG-04. Proteções contra batota

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa JOG-04: Proteções contra batota

Contexto específico
Área: Sistema de jogo e pontuação.
Dependências (já integradas): JOG-03

Objetivo
Rankings justos (risco R5).

Instruções
1. A localização real e o identificador da fotografia original nunca são enviados antes do palpite; URLs dos derivados opacos e de curta duração; limite de partidas por minuto.
2. O servidor é a autoridade: tempo, sorteio, distância e pontos são calculados na API.
3. Nenhuma resposta anterior ao palpite pode conter a localização real, o nome do ficheiro original ou metadados.
4. A lógica de pontuação é a de `packages/shared/src/scoring`; não a dupliques.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/game/**`

Resultado esperado
Revisão das respostas da API e das URLs.

Critérios de aceitação
Nenhuma resposta anterior ao palpite contém coordenadas, nome de ficheiro ou metadados; o derivado servido não tem EXIF (confirmação da FOT-03).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração que inspeciona todas as respostas da ronda à procura de coordenadas.
```

<a id="jog-05"></a>
#### JOG-05. Jogo como convidado

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa JOG-05: Jogo como convidado

Contexto específico
Área: Sistema de jogo e pontuação.
Dependências (já integradas): JOG-03, AUT-04

Objetivo
Experimentar sem conta (P12).

Instruções
1. Convidados jogam desafios públicos; o resultado é mostrado mas não guardado em histórico nem rankings.
2. O servidor é a autoridade: tempo, sorteio, distância e pontos são calculados na API.
3. Nenhuma resposta anterior ao palpite pode conter a localização real, o nome do ficheiro original ou metadados.
4. A lógica de pontuação é a de `packages/shared/src/scoring`; não a dupliques.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/game/guest.ts`

Resultado esperado
Partidas de convidado marcadas e excluídas das agregações.

Critérios de aceitação
Um convidado não acede a desafios de clube nem privados.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração.
```


### Área: Interface e experiência de utilização

<a id="ui-01"></a>
#### UI-01. Fluxo de jogo funcional (sem design)

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-01: Fluxo de jogo funcional (sem design)

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): MAP-04, JOG-03, UI-03

Objetivo
Jogo completo utilizável com o tema neutro.

Instruções
1. Escolher um desafio, ecrã da ronda (fotografia e mapa de orientação), confirmar o palpite, resultado da ronda (distância, pontos, linha até ao local correto), resumo final.
2. Usa apenas componentes headless e as variáveis CSS do tema (`--og-*`); não escrevas cores, tipos de letra, sombras nem animações próprias.
3. Todo o texto visível passa pelo i18n, em português europeu.
4. Garante a navegação por teclado, os rótulos acessíveis e os estados de carregamento, vazio e erro.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/game/**`

Resultado esperado
Marco M3.

Critérios de aceitação
Funciona no telemóvel e no computador; mostra o cronómetro do servidor; estados de carregamento e de erro tratados; sem decisões de layout definitivas (estrutura simples e marcada como provisória).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Testing Library por ecrã; E2E na TST-02.
```

<a id="ui-02"></a>
#### UI-02. Páginas de autenticação (funcionais)

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-02: Páginas de autenticação (funcionais)

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): AUT-01 a AUT-04, AUT-06, ARQ-07

Objetivo
Expor a autenticação na interface.

Instruções
1. Registo, login, ligação mágica, recuperação, confirmação, entrada como convidado, gestão de conta.
2. Usa apenas componentes headless e as variáveis CSS do tema (`--og-*`); não escrevas cores, tipos de letra, sombras nem animações próprias.
3. Todo o texto visível passa pelo i18n, em português europeu.
4. Garante a navegação por teclado, os rótulos acessíveis e os estados de carregamento, vazio e erro.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/auth/**`, `apps/web/src/features/account/**`

Resultado esperado
Todos os fluxos de conta acessíveis.

Critérios de aceitação
Formulários validados com os esquemas de `shared`; mensagens de erro em português europeu; acessíveis por teclado.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Testing Library; Playwright: registo e login.
```

<a id="ui-03"></a>
#### UI-03. Navegação e estrutura de páginas

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-03: Navegação e estrutura de páginas

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): ARQ-07

Objetivo
Esqueleto navegável.

Instruções
1. Rotas, cabeçalho e menu **estruturais** (sem estilo), rotas protegidas por papel, páginas 404 e de erro.
2. Usa apenas componentes headless e as variáveis CSS do tema (`--og-*`); não escrevas cores, tipos de letra, sombras nem animações próprias.
3. Todo o texto visível passa pelo i18n, em português europeu.
4. Garante a navegação por teclado, os rótulos acessíveis e os estados de carregamento, vazio e erro.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/app/**`

Resultado esperado
Navegação entre todas as áreas.

Critérios de aceitação
Rotas de administração inacessíveis sem papel; foco gerido nas mudanças de página.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Testing Library: proteção de rotas.
```

<a id="ui-04"></a>
#### UI-04. Infraestrutura de internacionalização

**Modelo:** Haiku 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-04: Infraestrutura de internacionalização

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): ARQ-07

Objetivo
Todo o texto da interface passa por traduções.

Instruções
1. I18n (provisório: i18next) com o português europeu como língua de referência e o inglês como segunda língua (P19); escolha de língua pelo navegador e manual; chaves tipadas; verificação de chaves em falta.
2. Usa apenas componentes headless e as variáveis CSS do tema (`--og-*`); não escrevas cores, tipos de letra, sombras nem animações próprias.
3. Todo o texto visível passa pelo i18n, em português europeu.
4. Garante a navegação por teclado, os rótulos acessíveis e os estados de carregamento, vazio e erro.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/i18n/**`, `packages/shared/src/i18n-keys/**`

Resultado esperado
Ficheiros `pt-PT.json` e `en.json` e verificação em CI.

Critérios de aceitação
CI falha se houver texto da interface sem tradução ou se as duas línguas não tiverem as mesmas chaves; grafia de Portugal no português.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Script de verificação de chaves.
```

<a id="ui-05"></a>
#### UI-05. Acessibilidade base

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** S · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-05: Acessibilidade base

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): UI-01, UI-02 (inicia em F3; revisão final em F7 com os contrastes do design aprovado)

Objetivo
Utilizável sem rato e com leitor de ecrã, na medida do possível num jogo de mapa.

Instruções
1. Auditoria e correções: semântica, rótulos, foco, navegação por teclado, alternativas textuais; o ecrã de jogo tem uma alternativa por teclado para colocar o palpite (cursor movível).
2. Usa apenas componentes headless e as variáveis CSS do tema (`--og-*`); não escrevas cores, tipos de letra, sombras nem animações próprias.
3. Todo o texto visível passa pelo i18n, em português europeu.
4. Garante a navegação por teclado, os rótulos acessíveis e os estados de carregamento, vazio e erro.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/**`

Resultado esperado
Relatório e correções.

Critérios de aceitação
Sem violações críticas no axe-core nas páginas principais.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
`@axe-core/playwright` nas páginas principais.
```

<a id="ui-10"></a>
#### UI-10. Recolha das decisões de design (porta G-Design)

**Modelo:** Sonnet 5.5, esforço `high` · **Revisor:** Utilizador · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-10: Recolha das decisões de design (porta G-Design)

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): M1 (pode começar a qualquer momento a partir daí)

Objetivo
Obter as decisões visuais **do utilizador**, sem as inventar.

Instruções
1. Sessão com o utilizador, conduzida pelo orquestrador: inventário de ecrãs e componentes; perguntas DS-01 a DS-11, uma de cada vez; recolha de referências, imagens, templates ou temas externos; redação de `docs/design/DESIGN_SPEC.md` para aprovação.
2. Usa apenas componentes headless e as variáveis CSS do tema (`--og-*`); não escrevas cores, tipos de letra, sombras nem animações próprias.
3. Todo o texto visível passa pelo i18n, em português europeu.
4. Garante a navegação por teclado, os rótulos acessíveis e os estados de carregamento, vazio e erro.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`docs/design/DESIGN_SPEC.md`, `docs/design/references/**`, `docs/planning/USER_DECISIONS.md`

Resultado esperado
Marco MD.

Critérios de aceitação
Cada valor de `DESIGN_SPEC.md` tem origem numa resposta ou referência do utilizador; o utilizador aprova explicitamente o documento.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Não aplicável (verificação: aprovação registada em `USER_DECISIONS.md`).
```

<a id="ui-11"></a>
#### UI-11. Aplicação dos tokens aprovados

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) e utilizador · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-11: Aplicação dos tokens aprovados

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): MD, ARQ-06
Esta tarefa é `[VISUAL]`: só pode começar depois do marco MD (DESIGN_SPEC.md aprovado pelo utilizador).

Objetivo
Primeira materialização do design.

Instruções
1. Criar o tema (ou temas) aprovado em `packages/theme`, a partir de `DESIGN_SPEC.md`; remover o tema neutro do uso por omissão.
2. Segue `docs/design/DESIGN_SPEC.md` à letra; não interpretes nem "melhores" o design aprovado.
3. Se a especificação for omissa ou ambígua num ponto, para e regista a dúvida no relatório; não inventes.
4. Todos os valores visuais entram por tokens em `packages/theme`; nenhum valor fixo nos componentes.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`packages/theme/src/themes/**`

Resultado esperado
Tema aprovado ativo.

Critérios de aceitação
Todos os valores coincidem com `DESIGN_SPEC.md`; contraste WCAG 2.1 AA verificado; o utilizador valida as capturas de ecrã.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitário de cobertura de tokens; verificação automática de contraste.
```

<a id="ui-12"></a>
#### UI-12. Layouts e componentes aprovados

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) e utilizador · **Prioridade:** M · **Complexidade:** XL

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-12: Layouts e componentes aprovados

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): UI-11, F4 a F6 estáveis
Esta tarefa é `[VISUAL]`: só pode começar depois do marco MD (DESIGN_SPEC.md aprovado pelo utilizador).

Objetivo
Interface final.

Instruções
1. Aplicar os layouts e componentes de `DESIGN_SPEC.md` por área: jogo, conta, administração, rankings e estatísticas. O orquestrador divide a tarefa em subtarefas `UI-12a` a `UI-12d`.
2. Segue `docs/design/DESIGN_SPEC.md` à letra; não interpretes nem "melhores" o design aprovado.
3. Se a especificação for omissa ou ambígua num ponto, para e regista a dúvida no relatório; não inventes.
4. Todos os valores visuais entram por tokens em `packages/theme`; nenhum valor fixo nos componentes.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/**` (reservas por área)

Resultado esperado
Marco M7, depois da validação do utilizador.

Critérios de aceitação
Nenhum valor visual fora dos tokens; o utilizador valida cada área; a funcionalidade não regride.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Os testes E2E existentes continuam a verde; regressão visual (TST-04).
```

<a id="ui-13"></a>
#### UI-13. Animações e transições aprovadas

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) e utilizador · **Prioridade:** C · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-13: Animações e transições aprovadas

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): UI-12
Esta tarefa é `[VISUAL]`: só pode começar depois do marco MD (DESIGN_SPEC.md aprovado pelo utilizador).

Objetivo
Completar a experiência visual aprovada.

Instruções
1. Implementar apenas as animações definidas em `DESIGN_SPEC.md`, respeitando `prefers-reduced-motion`.
2. Segue `docs/design/DESIGN_SPEC.md` à letra; não interpretes nem "melhores" o design aprovado.
3. Se a especificação for omissa ou ambígua num ponto, para e regista a dúvida no relatório; não inventes.
4. Todos os valores visuais entram por tokens em `packages/theme`; nenhum valor fixo nos componentes.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`packages/theme/src/motion.ts`, componentes afetados

Resultado esperado
Animações conforme a especificação.

Critérios de aceitação
Desativadas com `prefers-reduced-motion`; sem impacto mensurável no tempo de resposta do jogo.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Playwright com e sem movimento reduzido.
```

<a id="ui-14"></a>
#### UI-14. Temas claro e escuro

**Modelo:** Haiku 5.5, esforço `medium` · **Revisor:** Opus e utilizador · **Prioridade:** C · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa UI-14: Temas claro e escuro

Contexto específico
Área: Interface e experiência de utilização.
Dependências (já integradas): UI-11
Esta tarefa é `[VISUAL]`: só pode começar depois do marco MD (DESIGN_SPEC.md aprovado pelo utilizador).

Objetivo
Suportar os temas definidos pelo utilizador.

Instruções
1. Se aprovado em DS-04, alternância de tema com preferência do sistema e escolha manual guardada.
2. Segue `docs/design/DESIGN_SPEC.md` à letra; não interpretes nem "melhores" o design aprovado.
3. Se a especificação for omissa ou ambígua num ponto, para e regista a dúvida no relatório; não inventes.
4. Todos os valores visuais entram por tokens em `packages/theme`; nenhum valor fixo nos componentes.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`packages/theme/**`, `apps/web/src/app/theme/**`

Resultado esperado
Alternância funcional.

Critérios de aceitação
Sem cintilação no carregamento; o mapa de orientação continua legível em ambos os temas (ou fica sempre com fundo claro, se o utilizador o decidir).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Playwright: alternância e persistência.
```


### Área: Painel de administração

<a id="adm-01"></a>
#### ADM-01. Gestão de mapas

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ADM-01: Gestão de mapas

Contexto específico
Área: Painel de administração.
Dependências (já integradas): MAP-05, ADM-06

Objetivo
Gerir mapas sem scripts.

Instruções
1. Listar, criar, editar e arquivar mapas; integrar a ferramenta de alinhamento (MAP-05); criar o layout base do painel.
2. Cada rota usa a política central `can(actor, action, resource)` e declara a ação exigida.
3. Cada ação administrativa gera um registo de auditoria (ADM-06).
4. Segue as regras da área UI para a interface (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/admin/AdminLayout.tsx`, `apps/web/src/features/admin/maps/**`

Resultado esperado
Área de mapas do painel.

Critérios de aceitação
Um mapa arquivado não aparece em desafios novos mas mantém as partidas antigas.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Playwright: criar e arquivar.
```

<a id="adm-02"></a>
#### ADM-02. Gestão de fotografias

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ADM-02: Gestão de fotografias

Contexto específico
Área: Painel de administração.
Dependências (já integradas): FOT-05, FOT-06, ADM-01

Objetivo
Produção de conteúdo eficiente.

Instruções
1. Carregamento em lote por administradores e organizadores, com desfocagem e posicionamento e aprovação automática (S3); listagem com filtros por mapa e estado; pré-visualização no mapa.
2. Cada rota usa a política central `can(actor, action, resource)` e declara a ação exigida.
3. Cada ação administrativa gera um registo de auditoria (ADM-06).
4. Segue as regras da área UI para a interface (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/admin/photos/**`

Resultado esperado
Área de fotografias do painel.

Critérios de aceitação
Carregamento em lote com progresso e erros por ficheiro; nenhuma fotografia publicada sem passar pela desfocagem.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Playwright: carregar 3 fotografias, uma sem GPS.
```

<a id="adm-03"></a>
#### ADM-03. Fila de moderação

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ADM-03: Fila de moderação

Contexto específico
Área: Painel de administração.
Dependências (já integradas): FOT-07

Objetivo
Moderar contribuições (P4, P13).

Instruções
1. Fila de submissões `pending`; aprovar ou rejeitar com motivo; editar a desfocagem e a posição antes de aprovar; notificação ao autor.
2. Cada rota usa a política central `can(actor, action, resource)` e declara a ação exigida.
3. Cada ação administrativa gera um registo de auditoria (ADM-06).
4. Segue as regras da área UI para a interface (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/admin/moderation/**`, `apps/api/src/modules/moderation/**`

Resultado esperado
Fluxo de moderação completo.

Critérios de aceitação
Cada decisão fica registada (ADM-06); um moderador de clube só vê as submissões do seu clube.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração e Playwright.
```

<a id="adm-04"></a>
#### ADM-04. Gestão de desafios e pontuação

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ADM-04: Gestão de desafios e pontuação

Contexto específico
Área: Painel de administração.
Dependências (já integradas): JOG-02, ADM-01

Objetivo
Dar aos organizadores o controlo da P6.

Instruções
1. Criar e editar desafios; escolher fotografias; configurar a pontuação com pré-visualização da curva (pontos em função da distância).
2. Cada rota usa a política central `can(actor, action, resource)` e declara a ação exigida.
3. Cada ação administrativa gera um registo de auditoria (ADM-06).
4. Segue as regras da área UI para a interface (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/admin/challenges/**`

Resultado esperado
Área de desafios do painel.

Critérios de aceitação
A pré-visualização usa a mesma `ScoringStrategy` do servidor; aviso quando uma alteração cria uma nova versão.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Playwright: criar desafio e jogá-lo.
```

<a id="adm-05"></a>
#### ADM-05. Gestão de utilizadores e papéis

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ADM-05: Gestão de utilizadores e papéis

Contexto específico
Área: Painel de administração.
Dependências (já integradas): AUT-05, ADM-06

Objetivo
Administração da plataforma.

Instruções
1. Pesquisa de utilizadores, atribuição de papéis de plataforma, suspensão de contas.
2. Cada rota usa a política central `can(actor, action, resource)` e declara a ação exigida.
3. Cada ação administrativa gera um registo de auditoria (ADM-06).
4. Segue as regras da área UI para a interface (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/admin/users/**`, `apps/api/src/modules/admin/users.ts`

Resultado esperado
Área de utilizadores do painel.

Critérios de aceitação
Só `platform_admin`; um administrador não remove o seu próprio papel se for o último.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração e autorização.
```

<a id="adm-06"></a>
#### ADM-06. Registo de auditoria

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ADM-06: Registo de auditoria

Contexto específico
Área: Painel de administração.
Dependências (já integradas): BD-01, AUT-05

Objetivo
Rastreabilidade.

Instruções
1. Tabela e serviço `audit_log` (quem, o quê, quando, antes e depois) para as ações administrativas, de moderação e de papéis; consulta no painel.
2. Cada rota usa a política central `can(actor, action, resource)` e declara a ação exigida.
3. Cada ação administrativa gera um registo de auditoria (ADM-06).
4. Segue as regras da área UI para a interface (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/audit/**`, `apps/web/src/features/admin/audit/**`

Resultado esperado
Registos só de acrescento.

Critérios de aceitação
Sem dados sensíveis (palavras-passe, tokens) no registo.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração: cada ação administrativa gera um registo.
```

<a id="adm-07"></a>
#### ADM-07. Gestão de clubes e membros

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa ADM-07: Gestão de clubes e membros

Contexto específico
Área: Painel de administração.
Dependências (já integradas): AUT-05, ADM-05

Objetivo
Multi-organização (P4).

Instruções
1. Pedido de criação de clube por qualquer utilizador registado; aprovação ou rejeição pelo `platform_admin`, com motivo; quem pediu passa a primeiro `org_admin` (P24); editar, gerir membros e papéis; isolamento de dados por clube (mapas, fotografias, desafios).
2. Cada rota usa a política central `can(actor, action, resource)` e declara a ação exigida.
3. Cada ação administrativa gera um registo de auditoria (ADM-06).
4. Segue as regras da área UI para a interface (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/orgs/**`, `apps/web/src/features/admin/orgs/**`

Resultado esperado
Clubes funcionais e isolados.

Critérios de aceitação
Nenhum endpoint devolve recursos de outro clube sem permissão (verificado por testes); o último `org_admin` não pode sair; um clube só fica ativo depois da aprovação; cada pedido e decisão fica na auditoria.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Matriz de isolamento entre dois clubes (alargamento da TST-03).
```


### Área: Rankings e perfis

<a id="rnk-01"></a>
#### RNK-01. Cálculo de rankings

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa RNK-01: Cálculo de rankings

Contexto específico
Área: Rankings e perfis.
Dependências (já integradas): JOG-03

Objetivo
Componente competitivo.

Instruções
1. Rankings por desafio, por clube e global. Em cada desafio conta a melhor tentativa (P18). Os rankings de clube e global somam as melhores pontuações por desafio (P26). Há sempre dois períodos, a época anual (1 de janeiro a 31 de dezembro, fuso Europe/Lisbon) e o histórico acumulado (P18a). Só comparam partidas com a mesma versão de pontuação.
2. Só se comparam partidas com a mesma versão de configuração de pontuação.
3. Os convidados nunca entram; as contas apagadas aparecem anonimizadas ou são excluídas, conforme o ADR.
4. Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/stats/rankings.ts`

Resultado esperado
Serviço de rankings testado.

Critérios de aceitação
Resultados deterministas; desempate documentado num ADR (provisório: menor distância total e, depois, tentativa mais antiga); convidados excluídos; contas apagadas anonimizadas; mudança de época correta à meia-noite de Lisboa.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários e integração com cenários de desempate, várias tentativas no mesmo desafio e partidas em épocas diferentes (incluindo a passagem de ano).
```

<a id="rnk-02"></a>
#### RNK-02. API de rankings

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa RNK-02: API de rankings

Contexto específico
Área: Rankings e perfis.
Dependências (já integradas): RNK-01, BD-06

Objetivo
Expor os rankings.

Instruções
1. Rotas paginadas de rankings com filtros (desafio, clube, época).
2. Só se comparam partidas com a mesma versão de configuração de pontuação.
3. Os convidados nunca entram; as contas apagadas aparecem anonimizadas ou são excluídas, conforme o ADR.
4. Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/stats/routes.ts`, `packages/shared/src/contracts/stats.ts`

Resultado esperado
Rotas `/rankings`.

Critérios de aceitação
Rankings de clube só para membros; paginação estável.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração.
```

<a id="rnk-03"></a>
#### RNK-03. Perfis públicos

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** S · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa RNK-03: Perfis públicos

Contexto específico
Área: Rankings e perfis.
Dependências (já integradas): AUT-06, EST-02

Objetivo
Identidade do jogador na comunidade.

Instruções
1. Perfil com nome de exibição, clube, estatísticas resumidas e opção de perfil privado.
2. Só se comparam partidas com a mesma versão de configuração de pontuação.
3. Os convidados nunca entram; as contas apagadas aparecem anonimizadas ou são excluídas, conforme o ADR.
4. Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/profiles/**`

Resultado esperado
Rota `/profiles/:handle`.

Critérios de aceitação
O e-mail nunca é exposto; perfil privado só visível ao próprio.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração.
```

<a id="rnk-04"></a>
#### RNK-04. Interface de rankings e perfis

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa RNK-04: Interface de rankings e perfis

Contexto específico
Área: Rankings e perfis.
Dependências (já integradas): RNK-02, RNK-03

Objetivo
Mostrar o componente competitivo.

Instruções
1. Páginas funcionais de rankings (com filtros) e de perfil, sem design.
2. Só se comparam partidas com a mesma versão de configuração de pontuação.
3. Os convidados nunca entram; as contas apagadas aparecem anonimizadas ou são excluídas, conforme o ADR.
4. Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/rankings/**`, `apps/web/src/features/profiles/**`

Resultado esperado
Páginas acessíveis.

Critérios de aceitação
Tabelas acessíveis; estados vazios tratados.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Testing Library e Playwright.
```


### Área: Estatísticas e histórico

<a id="est-01"></a>
#### EST-01. Histórico de partidas

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa EST-01: Histórico de partidas

Contexto específico
Área: Estatísticas e histórico.
Dependências (já integradas): JOG-03

Objetivo
Permitir rever o treino.

Instruções
1. Lista das partidas do jogador com detalhe por ronda (fotografia, palpite, distância, pontos).
2. Unidades SI (metros, segundos); indica a unidade em todos os valores expostos.
3. Verifica os cálculos estatísticos contra conjuntos de dados com resultado conhecido.
4. Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/stats/history.ts`

Resultado esperado
Rotas `/me/games`.

Critérios de aceitação
Só o próprio vê o seu histórico; paginação.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração.
```

<a id="est-02"></a>
#### EST-02. Estatísticas pessoais

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** S · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa EST-02: Estatísticas pessoais

Contexto específico
Área: Estatísticas e histórico.
Dependências (já integradas): EST-01, BD-06

Objetivo
Medir a progressão do atleta.

Instruções
1. Distância média, mediana, melhor ronda, evolução no tempo e por mapa.
2. Unidades SI (metros, segundos); indica a unidade em todos os valores expostos.
3. Verifica os cálculos estatísticos contra conjuntos de dados com resultado conhecido.
4. Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/stats/personal.ts`

Resultado esperado
Rota `/me/stats`.

Critérios de aceitação
Unidades SI (metros); cálculos verificados contra dados de teste.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Unitários com conjuntos conhecidos.
```

<a id="est-03"></a>
#### EST-03. Estatísticas por desafio

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** S · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa EST-03: Estatísticas por desafio

Contexto específico
Área: Estatísticas e histórico.
Dependências (já integradas): EST-01, AUT-05

Objetivo
Ajudar a melhorar os treinos.

Instruções
1. Para organizadores: dificuldade por fotografia (distância média), distribuição de pontuações, participação.
2. Unidades SI (metros, segundos); indica a unidade em todos os valores expostos.
3. Verifica os cálculos estatísticos contra conjuntos de dados com resultado conhecido.
4. Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/modules/stats/challenge.ts`

Resultado esperado
Rota `/challenges/:id/stats`.

Critérios de aceitação
Só o organizador ou um administrador; dados agregados sem identificar convidados.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração.
```

<a id="est-04"></a>
#### EST-04. Interface de histórico e estatísticas

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** S · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa EST-04: Interface de histórico e estatísticas

Contexto específico
Área: Estatísticas e histórico.
Dependências (já integradas): EST-02, EST-03

Objetivo
Visualizar o progresso.

Instruções
1. Páginas funcionais do histórico, das estatísticas pessoais e das estatísticas por desafio; gráficos com uma biblioteca *headless* ou simples, sem estilo definitivo.
2. Unidades SI (metros, segundos); indica a unidade em todos os valores expostos.
3. Verifica os cálculos estatísticos contra conjuntos de dados com resultado conhecido.
4. Segue as regras da área UI nas páginas (sem design próprio, i18n, acessibilidade).
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/src/features/stats/**`

Resultado esperado
Páginas acessíveis.

Critérios de aceitação
Gráficos com alternativa em tabela; estados vazios.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Testing Library.
```


### Área: Testes e controlo de qualidade

<a id="tst-01"></a>
#### TST-01. Infraestrutura de testes

**Modelo:** Sonnet 5.5, esforço `high` · **Revisor:** Opus · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa TST-01: Infraestrutura de testes

Contexto específico
Área: Testes e controlo de qualidade.
Dependências (já integradas): ARQ-08, ARQ-03

Objetivo
Testes fiáveis e rápidos para todos os agentes.

Instruções
1. Vitest em todos os pacotes; Testcontainers (PostgreSQL/PostGIS e MinIO) para a API; utilitários e fábricas; cobertura.
2. Nunca uses esperas fixas; espera por condições observáveis.
3. Nunca desatives, saltes ou enfraqueças testes existentes.
4. Os testes devem falhar sem a funcionalidade que verificam.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`vitest.workspace.ts`, `apps/api/test/setup/**`

Resultado esperado
`pnpm test` e `pnpm test:integration`.

Critérios de aceitação
Cada teste de integração corre isolado (base limpa ou transação); tempo total razoável em CI.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Os próprios testes de exemplo.
```

<a id="tst-02"></a>
#### TST-02. Testes ponta a ponta

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa TST-02: Testes ponta a ponta

Contexto específico
Área: Testes e controlo de qualidade.
Dependências (já integradas): UI-01, BD-05

Objetivo
Garantir que os fluxos críticos funcionam.

Instruções
1. Playwright com a aplicação completa em Docker; cenários: registo, login, convidado, partida completa.
2. Nunca uses esperas fixas; espera por condições observáveis.
3. Nunca desatives, saltes ou enfraqueças testes existentes.
4. Os testes devem falhar sem a funcionalidade que verificam.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`e2e/**`, `playwright.config.ts`

Resultado esperado
E2E em CI.

Critérios de aceitação
Sem esperas fixas (`waitForTimeout`); `--trace off` por omissão.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Os próprios cenários.
```

<a id="tst-03"></a>
#### TST-03. Matriz de autorização

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa TST-03: Matriz de autorização

Contexto específico
Área: Testes e controlo de qualidade.
Dependências (já integradas): AUT-05 (alargada sempre que há rotas novas)

Objetivo
Evitar falhas de controlo de acesso.

Instruções
1. Testes gerados a partir de uma tabela papel por ação por recurso, para todas as rotas; inclui o isolamento entre clubes.
2. Nunca uses esperas fixas; espera por condições observáveis.
3. Nunca desatives, saltes ou enfraqueças testes existentes.
4. Os testes devem falhar sem a funcionalidade que verificam.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/test/authz/**`

Resultado esperado
CI falha se uma rota nova não estiver na matriz.

Critérios de aceitação
Todas as rotas registadas cobertas.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
A própria matriz.
```

<a id="tst-04"></a>
#### TST-04. Regressão visual

**Modelo:** Haiku 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** S · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa TST-04: Regressão visual

Contexto específico
Área: Testes e controlo de qualidade.
Dependências (já integradas): UI-12
Esta tarefa é `[VISUAL]`: só pode começar depois do marco MD (DESIGN_SPEC.md aprovado pelo utilizador).

Objetivo
Impedir alterações visuais não aprovadas.

Instruções
1. Capturas de ecrã Playwright das páginas principais, comparadas com referências aprovadas pelo utilizador.
2. Segue `docs/design/DESIGN_SPEC.md` à letra; não interpretes nem "melhores" o design aprovado.
3. Se a especificação for omissa ou ambígua num ponto, para e regista a dúvida no relatório; não inventes.
4. Todos os valores visuais entram por tokens em `packages/theme`; nenhum valor fixo nos componentes.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`e2e/visual/**`

Resultado esperado
Referências versionadas.

Critérios de aceitação
As referências só são atualizadas com aprovação registada do utilizador.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
A própria comparação.
```

<a id="tst-05"></a>
#### TST-05. Testes de carga leves

**Modelo:** Haiku 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** C · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa TST-05: Testes de carga leves

Contexto específico
Área: Testes e controlo de qualidade.
Dependências (já integradas): JOG-03, DEP-01

Objetivo
Confirmar que um treino real não sobrecarrega o servidor.

Instruções
1. Cenário com k6 ou autocannon: 200 jogadores simultâneos num treino de clube.
2. Nunca uses esperas fixas; espera por condições observáveis.
3. Nunca desatives, saltes ou enfraqueças testes existentes.
4. Os testes devem falhar sem a funcionalidade que verificam.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`load/**`

Resultado esperado
Relatório com latências p50, p95 e p99.

Critérios de aceitação
P95 do palpite abaixo de 300 ms no ambiente de teste (valor provisório).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
O próprio cenário.
```


### Área: Segurança e otimização

<a id="seg-01"></a>
#### SEG-01. Cabeçalhos, CSP, CORS e CSRF

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa SEG-01: Cabeçalhos, CSP, CORS e CSRF

Contexto específico
Área: Segurança e otimização.
Dependências (já integradas): UI-01

Objetivo
Proteção de base do navegador.

Instruções
1. `@fastify/helmet` com CSP compatível com o MapLibre (*workers* e *blobs*), CORS restrito, revisão do CSRF, HSTS.
2. Classifica cada problema por severidade (crítica, alta, média, baixa) com cenário de exploração concreto.
3. Corrige apenas o que está no âmbito da tarefa; o resto vai para o relatório como tarefa proposta.
4. Acrescenta um teste de regressão por cada falha corrigida.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/plugins/security.ts`

Resultado esperado
Cabeçalhos aplicados.

Critérios de aceitação
Sem `unsafe-inline` nos scripts; a aplicação funciona com a CSP ativa.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração dos cabeçalhos; E2E com a CSP ativa.
```

<a id="seg-02"></a>
#### SEG-02. Limites de pedidos e uploads seguros

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa SEG-02: Limites de pedidos e uploads seguros

Contexto específico
Área: Segurança e otimização.
Dependências (já integradas): FOT-01, MAP-02

Objetivo
Resistir a abusos.

Instruções
1. Limites por rota e por utilizador; proteção contra bombas de descompressão e imagens gigantes (limite de píxeis no `sharp`); verificação de tipos; quotas de armazenamento.
2. Classifica cada problema por severidade (crítica, alta, média, baixa) com cenário de exploração concreto.
3. Corrige apenas o que está no âmbito da tarefa; o resto vai para o relatório como tarefa proposta.
4. Acrescenta um teste de regressão por cada falha corrigida.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/plugins/rate-limit.ts`, `apps/api/src/modules/photos/**`

Resultado esperado
Limites configurados e documentados.

Critérios de aceitação
Uma imagem de 100 000 × 100 000 px é rejeitada sem esgotar a memória.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração com ficheiros maliciosos de teste.
```

<a id="seg-03"></a>
#### SEG-03. Auditoria de segurança

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** L

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa SEG-03: Auditoria de segurança

Contexto específico
Área: Segurança e otimização.
Dependências (já integradas): F4 a F6 concluídas, SEG-01, SEG-02

Objetivo
Detetar falhas antes do lançamento.

Instruções
1. Revisão completa (autenticação, sessões, autorização, uploads, injeções, fuga de dados, dependências com `pnpm audit`), com relatório e correções priorizadas.
2. Classifica cada problema por severidade (crítica, alta, média, baixa) com cenário de exploração concreto.
3. Corrige apenas o que está no âmbito da tarefa; o resto vai para o relatório como tarefa proposta.
4. Acrescenta um teste de regressão por cada falha corrigida.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`docs/security/AUDIT-v1.md`

Resultado esperado
Relatório e tarefas de correção criadas pelo orquestrador.

Critérios de aceitação
Nenhuma vulnerabilidade crítica ou alta por resolver no lançamento.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Testes de regressão para cada falha corrigida.
```

<a id="seg-04"></a>
#### SEG-04. Proteção de dados (RGPD)

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa SEG-04: Proteção de dados (RGPD)

Contexto específico
Área: Segurança e otimização.
Dependências (já integradas): AUT-06

Objetivo
Conformidade com o Regulamento (UE) 2016/679.

Instruções
1. Aplicar os prazos de retenção da P16 com tarefas de limpeza (convidados 24 h; aviso por e-mail às contas inativas aos 24 meses e apagamento aos 36; originais das fotografias 30 dias após rejeição ou remoção; registos técnicos 90 dias; auditoria 2 anos), registo das atividades de tratamento, página de privacidade (o texto jurídico é fornecido ou validado por uma pessoa com competência jurídica).
2. Classifica cada problema por severidade (crítica, alta, média, baixa) com cenário de exploração concreto.
3. Corrige apenas o que está no âmbito da tarefa; o resto vai para o relatório como tarefa proposta.
4. Acrescenta um teste de regressão por cada falha corrigida.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/jobs/retention.ts`, `docs/privacy/**`

Resultado esperado
Limpezas automáticas e documentação.

Critérios de aceitação
Os prazos são configuráveis e coincidem com a P16; os originais das fotografias são apagados no prazo definido.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração das tarefas de limpeza com relógio simulado.
```

<a id="seg-05"></a>
#### SEG-05. Otimização de desempenho

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** S · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa SEG-05: Otimização de desempenho

Contexto específico
Área: Segurança e otimização.
Dependências (já integradas): UI-12, BD-06

Objetivo
Jogo fluido no telemóvel em rede móvel.

Instruções
1. Orçamento de desempenho (LCP, tamanho do bundle), divisão de código (MapLibre só na rota do jogo e da administração), cache HTTP de derivados, revisão das consultas lentas.
2. Classifica cada problema por severidade (crítica, alta, média, baixa) com cenário de exploração concreto.
3. Corrige apenas o que está no âmbito da tarefa; o resto vai para o relatório como tarefa proposta.
4. Acrescenta um teste de regressão por cada falha corrigida.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/web/vite.config.ts`, `apps/api/src/**`

Resultado esperado
Relatório antes e depois.

Critérios de aceitação
LCP abaixo de 2,5 s em perfil móvel simulado (Lighthouse) nas páginas principais (valor provisório).
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Lighthouse em CI nas páginas principais.
```


### Área: Deploy e documentação

<a id="dep-01"></a>
#### DEP-01. Imagens Docker de produção

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa DEP-01: Imagens Docker de produção

Contexto específico
Área: Deploy e documentação.
Dependências (já integradas): F3 concluída

Objetivo
Artefactos de produção reprodutíveis.

Instruções
1. Dockerfiles multi-etapa da API e da web (servida por um servidor estático ou pela API), utilizador não privilegiado, *health checks*; PWA instalável (P20): manifesto e *service worker* só para os recursos estáticos, sem jogo sem rede.
2. Nunca coloques segredos ou credenciais reais no repositório; usa variáveis de ambiente documentadas.
3. O deploy para produção só acontece com aprovação manual do utilizador.
4. A documentação é escrita em português europeu, com títulos, sumário e terminologia coerente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`infra/docker/api.Dockerfile`, `infra/docker/web.Dockerfile`, `infra/docker/docker-compose.prod.yml`

Resultado esperado
Imagens construídas em CI.

Critérios de aceitação
Imagens sem ferramentas de desenvolvimento; arranque com migrações controladas; a aplicação é instalável (verificação da PWA no Lighthouse); as respostas da API nunca ficam em cache no *service worker*.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Construção e arranque em CI com *smoke test*.
```

<a id="dep-02"></a>
#### DEP-02. Pipeline de deploy

**Modelo:** Opus 5.6, esforço `high` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa DEP-02: Pipeline de deploy

Contexto específico
Área: Deploy e documentação.
Dependências (já integradas): DEP-01, DEP-04

Objetivo
Pôr a versão 1.0 em produção.

Instruções
1. Deploy num VPS na União Europeia com Docker Compose (P22): segredos geridos, migrações, *rollback* documentado, HTTPS automático, *firewall*; e-mail por um serviço transacional com servidores na UE (P15), com SPF, DKIM e DMARC.
2. Nunca coloques segredos ou credenciais reais no repositório; usa variáveis de ambiente documentadas.
3. O deploy para produção só acontece com aprovação manual do utilizador.
4. A documentação é escrita em português europeu, com títulos, sumário e terminologia coerente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`.github/workflows/deploy.yml`, `docs/ops/DEPLOY.md`

Resultado esperado
Deploy reprodutível.

Critérios de aceitação
Deploy só com aprovação manual do utilizador; *rollback* testado em ambiente de pré-produção; os fornecedores concretos (VPS e e-mail) são aprovados pelo utilizador antes da contratação.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Deploy de ensaio em pré-produção.
```

<a id="dep-03"></a>
#### DEP-03. Backups e restauro

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa DEP-03: Backups e restauro

Contexto específico
Área: Deploy e documentação.
Dependências (já integradas): DEP-02

Objetivo
Não perder mapas, fotografias nem resultados.

Instruções
1. Backups automáticos da base de dados e do armazenamento de objetos, com retenção e encriptação; procedimento de restauro.
2. Nunca coloques segredos ou credenciais reais no repositório; usa variáveis de ambiente documentadas.
3. O deploy para produção só acontece com aprovação manual do utilizador.
4. A documentação é escrita em português europeu, com títulos, sumário e terminologia coerente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`infra/backup/**`, `docs/ops/BACKUP.md`

Resultado esperado
Backups diários verificados.

Critérios de aceitação
Restauro completo testado e cronometrado.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Ensaio de restauro documentado.
```

<a id="dep-04"></a>
#### DEP-04. Observabilidade

**Modelo:** Haiku 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** S · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa DEP-04: Observabilidade

Contexto específico
Área: Deploy e documentação.
Dependências (já integradas): DEP-01

Objetivo
Detetar problemas em produção.

Instruções
1. Logs estruturados, métricas básicas (pedidos, erros, latência), alertas mínimos, *health checks*.
2. Nunca coloques segredos ou credenciais reais no repositório; usa variáveis de ambiente documentadas.
3. O deploy para produção só acontece com aprovação manual do utilizador.
4. A documentação é escrita em português europeu, com títulos, sumário e terminologia coerente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`apps/api/src/plugins/metrics.ts`, `docs/ops/OBSERVABILITY.md`

Resultado esperado
Painel ou endpoint de métricas.

Critérios de aceitação
Sem dados pessoais nos logs.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Integração do endpoint de métricas.
```

<a id="dep-05"></a>
#### DEP-05. Manuais de utilizador e de administração

**Modelo:** Opus 5.6, esforço `medium` · **Revisor:** Opus (sessão nova) e utilizador · **Prioridade:** S · **Complexidade:** M

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa DEP-05: Manuais de utilizador e de administração

Contexto específico
Área: Deploy e documentação.
Dependências (já integradas): F7 concluída

Objetivo
Autonomia dos utilizadores.

Instruções
1. Guia do jogador, guia do organizador (exportação de mapas do OCAD e do OpenOrienteering Mapper para KMZ, world file ou GeoTIFF; alinhamento; fotografias; desfocagem; desafios) e guia do administrador, em português europeu e inglês.
2. Nunca coloques segredos ou credenciais reais no repositório; usa variáveis de ambiente documentadas.
3. O deploy para produção só acontece com aprovação manual do utilizador.
4. A documentação é escrita em português europeu, com títulos, sumário e terminologia coerente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`docs/user/**`

Resultado esperado
Guias com capturas de ecrã da interface aprovada.

Critérios de aceitação
Revistos pelo Opus numa sessão nova e validados pelo utilizador; terminologia coerente com o glossário.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Verificação de ligações.
```

<a id="dep-06"></a>
#### DEP-06. Documentação técnica

**Modelo:** Haiku 5.5, esforço `medium` · **Revisor:** Opus · **Prioridade:** M · **Complexidade:** S

```text
[Bloco comum do ponto 1, com os marcadores substituídos]

Tarefa DEP-06: Documentação técnica

Contexto específico
Área: Deploy e documentação.
Dependências (já integradas): F8 concluída

Objetivo
Permitir continuar o projeto.

Instruções
1. README atualizado, guia de instalação, referência OpenAPI, atualização dos ADR, glossário (termos de orientação e técnicos).
2. Nunca coloques segredos ou credenciais reais no repositório; usa variáveis de ambiente documentadas.
3. O deploy para produção só acontece com aprovação manual do utilizador.
4. A documentação é escrita em português europeu, com títulos, sumário e terminologia coerente.
5. Antes de entregar, executa pnpm lint, pnpm typecheck e os testes indicados abaixo.

Restrições
- Altera apenas os ficheiros reservados ({{RESERVAS}}).
- Cumpre as regras obrigatórias do bloco comum, em especial: sem design próprio, sem código do Openguess,
  sem decisões reservadas ao utilizador.

Ficheiros relevantes
`README.md`, `docs/**`

Resultado esperado
Documentação técnica completa.

Critérios de aceitação
Um programador novo põe o projeto a correr só com o README.
Aplicam-se também os critérios comuns de TASK_BREAKDOWN.md (Definição de Concluído).

Testes obrigatórios
Verificação de ligações; teste de instalação limpa em CI.
```
