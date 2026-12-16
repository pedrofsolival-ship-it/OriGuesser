# ADR-0001: Arquitetura geral do OriGuesser

- **Estado:** proposto (tarefa ARQ-05, a aguardar revisão)
- **Data:** 2026-12-16
- **Âmbito:** monorepo `origuesser` (todos os pacotes)
- **Tarefa:** ARQ-05
- **Decisões do utilizador relacionadas:** P1, P3, P5, P6, P10, P14, P17, P19, P20, P22, P30, P31, P32 e D-DESIGN (`docs/planning/USER_DECISIONS.md`)

## Sumário

O OriGuesser é um monorepo pnpm com duas aplicações (`apps/web`, uma aplicação de página única (SPA, de *single-page application*) React com Vite e MapLibre GL JS, e `apps/api`, uma API Fastify com Drizzle e PostgreSQL/PostGIS) e dois pacotes (`packages/shared`, com contratos zod, georreferenciação e pontuação, e `packages/theme`, com os tokens de design). Este registo descreve a arquitetura geral e reúne as decisões já tomadas que as tarefas seguintes herdam. A fonte de detalhe continua a ser `docs/planning/MASTER_PLAN.md`; em caso de divergência prevalece o plano mestre e este ADR deve ser corrigido.

## Contexto

- O jogo mostra uma fotografia de terreno urbano e o jogador marca num mapa de orientação (ISSprOM 2019-2) o local onde julga estar (P1). A pontuação depende da distância e, se o desafio o definir, do tempo (P6, P17).
- O servidor é próprio: Node.js/TypeScript com Fastify, PostgreSQL com PostGIS, armazenamento compatível com S3, tudo em Docker (P5). A produção corre num servidor virtual privado (VPS, de *virtual private server*) na União Europeia (UE) com Docker Compose (P22).
- A pilha é React + Vite, MapLibre GL JS, Drizzle ORM e monorepo pnpm (P10). A licença é MIT (P3, P14) e o código é escrito de raiz, sem copiar o Openguess (GPL-3.0).
- A interface existe em português europeu e inglês (P19) e é uma aplicação web progressiva (PWA, de *progressive web app*) instalável que exige rede para jogar (P20).
- O design pertence exclusivamente ao utilizador (D-DESIGN). A especificação aprovada está em `docs/design/DESIGN_SPEC.md` (P30).
- Cada tarefa tem um ramo e um pedido de integração (PR, de *pull request*) próprios (P31). SMTP (*simple mail transfer protocol*) é o protocolo de envio de e-mail de conta.

## Decisão

### 1. Visão geral

```
Navegador (apps/web: React + Vite + MapLibre)
        |
   HTTPS (JSON, cookies)
        |
apps/api (Fastify, Node.js, TypeScript)
   |                 |                   |
PostgreSQL 16     Armazenamento S3     SMTP (e-mails
+ PostGIS         (MinIO em            de conta)
(Drizzle ORM)     desenvolvimento)
```

`packages/shared` é importado pela web e pela API. Define os contratos (esquemas zod), os tipos, a georreferenciação e as estratégias de pontuação, para que a regra de cálculo seja a mesma nos dois lados. O resultado oficial vem sempre do servidor, que não envia a localização real antes do palpite (`MASTER_PLAN.md`, ponto 4.6).

### 2. Estrutura do repositório

| Caminho | Conteúdo | Notas |
|---|---|---|
| `apps/web` | SPA React (Vite) | Sem lógica de negócio nos componentes: hooks e serviços |
| `apps/api` | API Fastify | Módulos em `src/modules/`, infraestrutura em `src/infra/` |
| `packages/shared` | Contratos zod, georreferenciação, pontuação | Convenções no ADR-0002 |
| `packages/theme` | Tokens e variáveis CSS `--og-*` | Única origem de valores visuais |
| `infra/` | Docker (`docker/`) e base de dados (`db/`) | Criado nas tarefas ARQ-03 e BD-01 |
| `docs/` | `planning/`, `adr/`, `design/` e, mais tarde, `api/` | O OpenAPI é gerado (ARQ-08) |
| `.github/workflows/` | Integração contínua | Criado na tarefa ARQ-04 |

Os pacotes internos referem-se como `@origuesser/<nome>` e dependem uns dos outros por `workspace:*`.

### 3. Módulos e responsabilidades

Os módulos, as localizações e as interfaces principais estão na tabela do `MASTER_PLAN.md`, ponto 4.3, que é a referência única; este ADR não a duplica. Regras de fronteira:

- A API valida todas as entradas com zod, na fronteira, e devolve erros no formato `{ error: { code, message, details? } }` (ADR-0002, ponto 4).
- A autorização é verificada no servidor, por políticas centralizadas (`can(user, action, resource)`), e nunca apenas na interface.
- O armazenamento (`ObjectStorage`) e o correio (`Mailer`) são abstrações em `apps/api/src/infra`, para trocar de fornecedor sem alterar os módulos.
- A web só obtém dados da API através de um cliente tipado com os contratos do `shared`.

### 4. Decisões herdadas

#### 4.1 TypeScript

- O TypeScript fica na última versão da série 6.0.x (6.0.3, publicada em 2026-04-16, fixada em `package.json`); a versão mais recente do TypeScript é a 7.0.2 (https://registry.npmjs.org/typescript, consultado em 2026-12-16).
- Condição: mantém-se a 6.0.x até uma versão estável do `typescript-eslint` declarar o TypeScript 7 nas `peerDependencies`. O `typescript-eslint` 8.76.0 exige `typescript` `>=4.8.4 <6.1.0` (https://registry.npmjs.org/typescript-eslint/8.76.0, consultado em 2026-12-16). A passagem à versão 7 exige tarefa própria e confirmação de que lint e tipos passam.
- Modo `strict` em todos os pacotes, com as opções adicionais de `tsconfig.base.json` (por exemplo, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` e `verbatimModuleSyntax`).
- `moduleResolution: "Bundler"`: importações relativas sem extensão e `import type` para importações só de tipos (ADR-0002, ponto 6).

#### 4.2 Node.js

- Decisão P34 (utilizador, 2026-12-16): o alvo é o **Node.js 26**. O `.nvmrc` está em `26` (usado também pela CI) e `@types/node` está na série 26 (26.6.12). O `engine-strict` está ativo em `.npmrc`.
- `engines.node` fica em `>=22.22.2`, o mínimo suportado: com `engine-strict=true`, um mínimo de 26 impediria instalar em Node 22, e as dependências `react-router` 8.5.4 (`>=22.22.0`) e `jsdom` 31.3.0 (`^22.22.2 || ^24.15.0 || >=26.0.0`) exigem pelo menos a 22.22.2. O pnpm 10.28.0 foi verificado em Node 22.23.5 e em Node 26.15.0 (instalação, lint, tipos, testes, compilação e formatação). Quando a série 22 deixar de ser relevante, o mínimo sobe para 26 numa alteração própria.
- Factos, segundo o calendário de lançamentos do Node.js (https://raw.githubusercontent.com/nodejs/Release/main/schedule.json, consultado em 2026-12-16):

| Versão | Manutenção desde | Fim do suporte | Estado |
|---|---|---|---|
| 22 | 2025-10-21 | 2027-04-30 | manutenção (LTS suportada) |
| 24 | 2026-10-20 | 2028-04-30 | manutenção |
| 26 | 2026-10-28 (LTS ativa desde esta data) | 2029-04-30 | LTS ativa |

- A decisão está tomada (P34): Node 26, LTS ativa desde 2026-10-28, com suporte até 2029-04-30. As imagens Docker e a CI acompanham esta versão.

#### 4.3 Sintaxe apagável (`erasableSyntaxOnly`)

- Por convenção, o código só usa sintaxe TypeScript apagável (sem `enum`, `namespace`, propriedades declaradas em parâmetros de construtor nem `import x = require()`), como regista o ADR-0002, ponto 6.
- A opção do compilador `erasableSyntaxOnly` **não está ativa** em `tsconfig.base.json`, que pertence à ARQ-01. Ativá-la torna a convenção verificável pelo compilador, mas é uma alteração de configuração que carece de aprovação: fica proposta no relatório da ARQ-05 e não é aplicada aqui.

#### 4.4 Execução do `shared` pela API (P32)

- O `shared` é consumido a partir do código-fonte (`"exports": { ".": "./src/index.ts" }`), sem passo de compilação para os consumidores.
- Em desenvolvimento, a API executa-o com `tsx`; em produção, é empacotada com `esbuild`. A web usa o Vite.
- Pilha web (versões fixas em `apps/web/package.json`): React 19.3.1, React Router 8.5.4, TanStack Query 5.108.7, Vite 8.4.4, Vitest 5.1.2 (raiz) e jsdom 31.3.0.
- Dívida técnica: `apps/web/vite/og-theme-plugin.ts` usa `runnerImport` do Vite, uma API experimental, para carregar `@origuesser/theme` na configuração. Se a API mudar numa versão do Vite, esse ficheiro é o único ponto a adaptar; rever em cada atualização do Vite.
- As ferramentas `tsx` e `esbuild` só entram no repositório na tarefa que as usar, com justificação de dependência no relatório dessa tarefa. É uma previsão, não uma atribuição: previsivelmente a ARQ-08 (esqueleto da API); o `esbuild` pode entrar na DEP-01.

#### 4.5 Versões e dependências

- As versões das ferramentas estão fixas em `package.json` (sem intervalos; exceções: os campos `engines` e `workspace:*` entre pacotes), com `save-exact=true` em `.npmrc` e `pnpm-lock.yaml` versionado. Uma dependência nova exige justificação no PR (`MASTER_PLAN.md`, ponto 4.11).

#### 4.5.1 Infraestrutura de testes da API (TST-01)

- Dependências diretas novas, todas `devDependencies` de `apps/api` e com versão exata: `testcontainers` 12.2.3, `@testcontainers/postgresql` 12.2.3, `@testcontainers/minio` 12.2.3 e `@vitest/coverage-v8` 5.1.2 (a mesma versão do Vitest). As dependências transitivas (cliente Docker, `ssh2`, `protobufjs`) fazem crescer o `pnpm-lock.yaml`; os scripts de compilação de `cpu-features`, `ssh2`, `protobufjs` e `esbuild` ficam ignorados (`pnpm.ignoredBuiltDependencies`).
- Isolamento: o `globalSetup` arranca PostgreSQL com PostGIS e MinIO uma vez por execução e cria uma base de dados modelo selada (`IS_TEMPLATE true`, `ALLOW_CONNECTIONS false`) com a extensão PostGIS e as migrações Drizzle de `infra/db/migrations`, quando existirem. Cada ficheiro de teste, ou cada teste, copia o modelo com `CREATE DATABASE ... TEMPLATE`. Uma transação com `ROLLBACK` não serve, porque a aplicação abre o seu próprio pool de ligações e há comportamento que só existe fora de uma transação (DDL, `statement_timeout`, várias ligações).
- As imagens são configuráveis por variáveis de ambiente (`TEST_POSTGIS_IMAGE`, `TEST_MINIO_IMAGE`, `TEST_MINIO_CLIENT`, `RYUK_CONTAINER_IMAGE`), nunca `latest`, e por omissão não dependem do Docker Hub. O ponto de entrada do Vitest na raiz é `vitest.workspace.ts`, usado com `--config`, porque o Vitest 4 e seguintes já não leem o ficheiro `vitest.workspace.*`.

#### 4.6 Qualidade

ESLint e Prettier, Vitest nos testes unitários, `fastify.inject` com Testcontainers nos testes da API, Playwright nos testes de ponta a ponta (E2E, de *end-to-end*) e GitHub Actions na CI (`MASTER_PLAN.md`, ponto 4.10). As regras de trabalho estão em `CONTRIBUTING.md`.

#### 4.7 Design e tema

Nenhum agente escolhe cores, tipos de letra, layouts, animações, iconografia ou marca. O código usa apenas os tokens de `packages/theme` (variáveis `--og-*`) e componentes headless. Os valores definitivos vêm da especificação de design aprovada (P30) e entram na UI-11.

### 5. Registos de decisão

| ADR | Título | Estado |
|---|---|---|
| ADR-0000 | Modelo de ADR (`0000-template.md`) | modelo |
| ADR-0001 | Arquitetura geral (este documento) | proposto |
| ADR-0002 | Convenções dos contratos partilhados (`0002-convencoes-dos-contratos.md`) | proposto |

Os ADR seguem o modelo `0000-template.md`. Esta lista é atualizada sempre que se acrescenta um ADR.

## Consequências

- Positivas: uma única fonte de contratos para web e API; regras de cálculo iguais nos dois lados; pacote partilhado sem passo de compilação; versões reprodutíveis; decisões herdadas registadas num local único para os agentes.
- Negativas: a fixação do TypeScript na série 6.0.x atrasa funcionalidades da versão 7 até haver suporte do `typescript-eslint`; a execução do `shared` a partir do código-fonte obriga a que todo o consumidor (tsx, esbuild, Vite) compile TypeScript.
- Limitações conhecidas: parte do detalhe do `MASTER_PLAN.md` está marcada como provisória (por exemplo, georreferenciação e fotografias); este ADR herda essa condição e será atualizado quando as tarefas correspondentes a fixarem.

## Decisões complementares e dúvidas em aberto

1. Ativar `erasableSyntaxOnly` em `tsconfig.base.json`: proposta para aprovação (ver ponto 4.3).
2. Versão do Node.js: decidida (P34, Node 26); ver ponto 4.2.
3. Os valores concretos de `infra/` e `.github/workflows/` dependem das tarefas ARQ-03 e ARQ-04.
4. Quem aceita um ADR e quando (passagem de «proposto» a «aceite»): por definir; não se decide em tarefas.
