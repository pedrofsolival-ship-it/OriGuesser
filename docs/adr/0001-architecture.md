# ADR-0001: Arquitetura geral do OriGuesser

- **Estado:** proposto (tarefa ARQ-05, a aguardar revisão)
- **Data:** 2026-12-16
- **Âmbito:** monorepo `origuesser` (todos os pacotes)
- **Tarefa:** ARQ-05
- **Decisões do utilizador relacionadas:** P3, P5, P10, P14, P19, P20, P22, P31, P32 e D-DESIGN (`docs/planning/USER_DECISIONS.md`)

## Sumário

O OriGuesser é um monorepo pnpm com duas aplicações (`apps/web`, uma SPA React com Vite e MapLibre GL JS, e `apps/api`, uma API Fastify com Drizzle e PostgreSQL/PostGIS) e dois pacotes (`packages/shared`, com contratos zod, georreferenciação e pontuação, e `packages/theme`, com os tokens de design). Este registo descreve a arquitetura geral e reúne as decisões já tomadas que as tarefas seguintes herdam. A fonte de detalhe continua a ser `docs/planning/MASTER_PLAN.md`; em caso de divergência prevalece o plano mestre e este ADR deve ser corrigido.

## Contexto

- O jogo mostra uma fotografia de terreno urbano e o jogador marca num mapa de orientação (ISSprOM 2019-2) o local onde julga estar (P1). A pontuação depende da distância e, se o desafio o definir, do tempo (P6, P17).
- O servidor é próprio: Node.js/TypeScript com Fastify, PostgreSQL com PostGIS, armazenamento compatível com S3, tudo em Docker (P5). A produção corre num VPS na União Europeia com Docker Compose (P22).
- A pilha é React + Vite, MapLibre GL JS, Drizzle ORM e monorepo pnpm (P10). A licença é MIT (P3, P14) e o código é escrito de raiz, sem copiar o Openguess (GPL-3.0).
- A interface existe em português europeu e inglês (P19) e é uma PWA instalável que exige rede para jogar (P20).
- O design pertence exclusivamente ao utilizador (D-DESIGN). A especificação aprovada está em `docs/design/DESIGN_SPEC.md` (P30).
- Cada tarefa tem um ramo e um pedido de integração próprios (P31).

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

- O TypeScript fica fixado na série 6.0.x (versão atual: 6.0.3, fixada em `package.json`) até que o `typescript-eslint` suporte a versão 7. A passagem à versão 7 exige tarefa própria e confirmação de que lint e tipos passam.
- Modo `strict` em todos os pacotes, com as opções adicionais de `tsconfig.base.json` (por exemplo, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` e `verbatimModuleSyntax`).
- `moduleResolution: "Bundler"`: importações relativas sem extensão e `import type` para importações só de tipos (ADR-0002, ponto 6).

#### 4.2 Node.js

- Node.js 22, com `.nvmrc` em `22` e `engines.node` em `>=22.13.0`. O `engine-strict` está ativo em `.npmrc`.
- A versão é revista para a LTS ativa quando a 22 deixar de ser a recomendada; a revisão é uma tarefa própria (altera `.nvmrc`, `engines`, imagens Docker e CI em conjunto).

#### 4.3 Sintaxe apagável (`erasableSyntaxOnly`)

- Por convenção, o código só usa sintaxe TypeScript apagável (sem `enum`, `namespace`, propriedades declaradas em parâmetros de construtor nem `import x = require()`), como regista o ADR-0002, ponto 6.
- A opção do compilador `erasableSyntaxOnly` **não está ativa** em `tsconfig.base.json`, que pertence à ARQ-01. Ativá-la torna a convenção verificável pelo compilador, mas é uma alteração de configuração que carece de aprovação: fica proposta no relatório da ARQ-05 e não é aplicada aqui.

#### 4.4 Execução do `shared` pela API (P32)

- O `shared` é consumido a partir do código-fonte (`"exports": { ".": "./src/index.ts" }`), sem passo de compilação para os consumidores.
- Em desenvolvimento, a API executa-o com `tsx`; em produção, é empacotada com `esbuild`. A web usa o Vite.
- As ferramentas `tsx` e `esbuild` só entram no repositório na tarefa que as usar (ARQ-08), com justificação de dependência no relatório dessa tarefa.

#### 4.5 Versões e dependências

- As versões das ferramentas estão fixas em `package.json` (sem intervalos), com `save-exact=true` em `.npmrc` e `pnpm-lock.yaml` versionado. Uma dependência nova exige justificação no PR (`MASTER_PLAN.md`, ponto 4.11).

#### 4.6 Qualidade

ESLint e Prettier, Vitest nos testes unitários, `fastify.inject` com Testcontainers nos testes da API, Playwright nos testes E2E e GitHub Actions na integração contínua (`MASTER_PLAN.md`, ponto 4.10). As regras de trabalho estão em `CONTRIBUTING.md`.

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
2. A revisão da versão do Node.js para a LTS ativa depende da data de lançamento e deve ser feita numa tarefa própria.
3. Os valores concretos de `infra/` e `.github/workflows/` dependem das tarefas ARQ-03 e ARQ-04.
