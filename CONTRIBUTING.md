# Contribuir para o OriGuesser

## Sumário

Este documento reúne as regras que quem escreve código ou documentação (pessoas e agentes) consulta antes de começar. A fonte das convenções é o `docs/planning/MASTER_PLAN.md` (pontos 4.10 e 4.11); em caso de divergência, prevalece o plano mestre. As decisões que pertencem ao utilizador estão em `docs/planning/USER_DECISIONS.md` e não se alteram em tarefas.

## 1. Antes de começar

Ler, por esta ordem:

1. [`docs/planning/MASTER_PLAN.md`](docs/planning/MASTER_PLAN.md), em especial o ponto 4 (arquitetura e convenções).
2. [`docs/planning/USER_DECISIONS.md`](docs/planning/USER_DECISIONS.md) (decisões aprovadas e pendentes).
3. A entrada da tarefa em [`docs/planning/TASK_BREAKDOWN.md`](docs/planning/TASK_BREAKDOWN.md), incluindo a Definição de Concluído.
4. Os registos de decisão de arquitetura (ADR, de *architecture decision records*) em [`docs/adr/`](docs/adr/0001-architecture.md), em particular o [ADR-0001](docs/adr/0001-architecture.md) (arquitetura) e o [ADR-0002](docs/adr/0002-convencoes-dos-contratos.md) (contratos partilhados).

## 2. Ambiente

- Node.js 26 (ficheiro `.nvmrc`; decisão P34) e pnpm 10 (campo `packageManager`). O `engine-strict` está ativo. A versão 26 é LTS (suporte de longo prazo) ativa desde 2026-10-28, com suporte até 2029-04-30, segundo o calendário de lançamentos do Node.js (https://raw.githubusercontent.com/nodejs/Release/main/schedule.json, consultado em 2026-12-16). O mínimo suportado declarado em `engines.node` é 22.22.2, porque as dependências da web (`react-router` e `jsdom`) exigem pelo menos essa versão da série 22; o alvo, a CI e o `.nvmrc` usam a 26 (ADR-0001, ponto 4.2).
- Instalar com `pnpm install`. O `pnpm-lock.yaml` é versionado e alterado só por quem acrescenta ou atualiza dependências.
- As versões das ferramentas e das dependências ficam fixas em `package.json`, sem intervalos (`^`, `~`, `>=`); o `.npmrc` tem `save-exact=true`. As exceções são os campos `engines`, que declaram mínimos de execução, e as dependências entre pacotes do monorepo, que usam `workspace:*`.
- O TypeScript fica na última versão da série 6.0.x (6.0.3, publicada em 2026-04-16); a versão mais recente do TypeScript é a 7.0.2 (https://registry.npmjs.org/typescript, consultado em 2026-12-16). Mantém-se a 6.0.x até uma versão estável do `typescript-eslint` declarar o TypeScript 7 nas `peerDependencies`: o `typescript-eslint` 8.76.0 exige `typescript` `>=4.8.4 <6.1.0` (https://registry.npmjs.org/typescript-eslint/8.76.0, consultado em 2026-12-16). Ver ADR-0001, ponto 4.1.

## 3. Comandos

Executar na raiz e confirmar que passam antes de integrar:

| Comando | Função |
|---|---|
| `pnpm lint` | ESLint em todos os pacotes |
| `pnpm typecheck` | Verificação de tipos (`tsc --noEmit`), incluindo os testes |
| `pnpm test` | Testes unitários (Vitest), sem Docker |
| `pnpm test:integration` | Testes de integração da API com Testcontainers (PostgreSQL/PostGIS e MinIO); exige Docker |
| `pnpm test:coverage` | Testes unitários e de integração da API com cobertura (V8) e limiares mínimos; exige Docker |
| `pnpm build` | Compilação ou verificação de cada pacote |
| `pnpm format` | Verificação do Prettier em código e configuração, não em Markdown (`pnpm format:write` aplica as correções) |

Um erro de lint ou de tipos não se resolve com `eslint-disable`, `@ts-ignore` ou `@ts-expect-error` sem justificação escrita no pedido de integração (PR, de *pull request*).

## 4. Convenções de programação

Resumo do `MASTER_PLAN.md`, ponto 4.11, com o pormenor dos ADR.

### 4.1 Nomes

| Elemento | Convenção | Exemplo |
|---|---|---|
| Variáveis e funções | `camelCase`, verbo primeiro nas funções | `computeScore` |
| Tipos, interfaces e componentes React | `PascalCase` | `RoundScore`, `OrienteeringMapView` |
| Constantes de lista | `UPPER_SNAKE_CASE`, no plural | `USER_ROLES` |
| Tabelas e colunas SQL | `snake_case` | `scoring_configs` |
| Ficheiros e pastas | `kebab-case`; testes ao lado, com `.test.ts` (exceção: em `apps/api/test/`, `*.unit.test.ts` e `*.integration.test.ts`) | `api-error.test.ts` |
| Propriedades JSON | `camelCase` | `retryAfterSeconds` |

Os pormenores dos contratos (esquemas `*Schema`, identificadores tipados, unidades no nome) estão no ADR-0002.

### 4.2 Língua

- Identificadores de código, mensagens de commit e mensagens técnicas de erro em inglês.
- Documentação, comentários de documentação das exportações públicas e texto da interface em português europeu (grafia de Portugal).
- O texto da interface nunca se escreve no código: passa pelo sistema de i18n, com português europeu e inglês, e o português é a língua de referência. As duas línguas têm de ter as mesmas chaves.

### 4.3 API e validação

- Todas as entradas da API são validadas com zod, na fronteira (corpo, parâmetros de caminho e de *query*).
- Os erros seguem um formato único: `{ error: { code, message, details? } }`, com `code` do catálogo definido em `@origuesser/shared` (ADR-0002, ponto 4).
- A autorização verifica-se no servidor.

### 4.4 Estrutura do código

- Sem lógica de negócio nos componentes React: usar hooks e serviços.
- A lógica partilhada entre web e API (contratos, georreferenciação, pontuação) vive em `packages/shared`.
- Importações relativas sem extensão e só sintaxe TypeScript apagável (ADR-0002, ponto 6).

### 4.5 Design

O design pertence exclusivamente ao utilizador. Não se escolhem cores, tipos de letra, layouts definitivos, animações, iconografia nem marca. Usam-se apenas os tokens de `packages/theme` (variáveis `--og-*`) e componentes headless (`MASTER_PLAN.md`, ponto 4.9). Depois do marco MD (P30), os valores visuais vêm exclusivamente de [`docs/design/DESIGN_SPEC.md`](docs/design/DESIGN_SPEC.md), e só nas tarefas marcadas `[VISUAL]` (UI-11 e seguintes).

### 4.6 Dependências

É proibido acrescentar dependências sem as registar no PR e justificar (o que resolvem, porque não se usa o que já existe, licença compatível com MIT, versão fixa). Ferramentas e padrões que não estejam no `MASTER_PLAN.md` nem na entrada da tarefa registam-se como dúvida e aguardam aprovação.

### 4.7 Código de terceiros

Não se copia, traduz nem parafraseia código do Openguess (GPL-3.0). O projeto é MIT (P3, P14); qualquer código de terceiros só entra com licença compatível e indicação da origem.

## 5. Testes

- Todo o comportamento novo tem testes (Vitest nos testes unitários; `fastify.inject` com Testcontainers nos testes da API; Playwright nos testes de ponta a ponta, E2E, de *end-to-end*).
- Os testes novos têm de falhar sem a alteração que cobrem.
- Na API, os testes unitários ficam ao lado do código (`src/**/*.test.ts`) e os que precisam de PostgreSQL ou MinIO em `apps/api/test/integration/*.integration.test.ts` (utilitários e instruções em `apps/api/test/README.md`). Os utilitários de teste têm testes `*.unit.test.ts` ao lado.
- Os testes esperam por condições observáveis (`vi.waitFor`, `expect.poll`), nunca por pausas fixas.
- Nunca se desativam, saltam nem enfraquecem testes existentes. Se um teste está errado, corrige-se e explica-se no PR.
- Nunca se declara um passo como feito sem o ter executado: um teste que falha ou um passo em falta dizem-se no relatório.

## 6. Git

### 6.1 Ramos

Um ramo por tarefa, com o formato `task/<id-em-minúsculas>-<descrição-curta>`, por exemplo `task/aut-01-email-password` ou `task/arq-05-conventions`. A descrição é curta, em inglês e em `kebab-case`. Cada ramo dá origem a um pedido de integração (PR) próprio (P31). O *merge* para o ramo principal só acontece com aprovação expressa do utilizador.

### 6.2 Commits (Conventional Commits)

Os commits são escritos em inglês, no formato Conventional Commits, com o identificador da tarefa no âmbito:

```
<tipo>(<id-da-tarefa>): <descrição no imperativo, em minúsculas>
```

Exemplos: `feat(aut-01): add password login`, `fix(arq-02): keep exported schemas representable in JSON Schema`, `docs(arq-05): add contribution guidelines`.

| Tipo | Uso |
|---|---|
| `feat` | Funcionalidade nova |
| `fix` | Correção de erro |
| `docs` | Só documentação |
| `test` | Só testes |
| `refactor` | Alteração de código sem mudar comportamento |
| `chore` | Manutenção (configuração, dependências) |
| `ci` | Integração contínua |
| `build` | Compilação e empacotamento |
| `perf` | Melhoria de desempenho |
| `style` | Formatação sem efeito no código |

Uma alteração incompatível indica-se com `!` depois do âmbito (`feat(arq-02)!: ...`) e com o rodapé `BREAKING CHANGE:`. Os commits do orquestrador que não pertencem a uma tarefa (por exemplo, `docs(planning): update status`) ficam isentos do identificador da tarefa no âmbito. Os commits feitos por agentes terminam com as linhas de co-autoria e de sessão indicadas pelo ambiente ou pelo orquestrador.

### 6.3 Ficheiros reservados

Cada tarefa lista os ficheiros que pode alterar. Os ficheiros partilhados (raiz do monorepo, `apps/api/src/app.ts`, o registo de rotas da web, `packages/shared/src/index.ts`, `infra/db/migrations/`) só os altera quem a tarefa indicar ou o orquestrador. Se for necessário tocar noutro ficheiro, para-se e explica-se no relatório.

## 7. Pedidos de integração (PR)

Cada PR inclui:

1. Resumo do que foi feito e ficheiros alterados.
2. Comandos executados (`pnpm lint`, `pnpm typecheck`, `pnpm test`) e resultado real, com a saída relevante. Um relatório que afirme sucesso sem essa evidência é tratado como não validado.
3. Cada critério de aceitação da tarefa, com a evidência.
4. Decisões técnicas e a sua justificação.
5. Dúvidas e decisões que devem ir ao utilizador.
6. Dependências acrescentadas, com justificação.

A revisão é feita numa sessão nova, sem o contexto de quem escreveu o código (P39). Cumprem-se os critérios comuns da Definição de Concluído em `TASK_BREAKDOWN.md`.

## 8. Decisões de arquitetura (ADR)

- Cada decisão com impacto na arquitetura, no custo, na privacidade ou na experiência regista-se num ADR em `docs/adr/`, a partir do modelo [`0000-template.md`](docs/adr/0000-template.md). Os ficheiros chamam-se `NNNN-descricao-curta.md`, com o número seguinte ao último.
- Enquanto o ADR está «proposto», atualiza-se sempre que a decisão muda. Um ADR «aceite» não se reescreve: substitui-se por um ADR novo e o antigo só muda de estado, para «substituído por ADR-NNNN».
- Os agentes não tomam decisões reservadas ao utilizador: perante uma decisão nova, para-se e regista-se como dúvida no relatório. O orquestrador acrescenta-a a `USER_DECISIONS.md` como pendente.

## 9. Documentação

- Escrita em português europeu, com título, sumário e subtítulos; siglas expandidas na primeira ocorrência; unidades SI; dados com fonte e ano de referência.
- As ligações internas (entre documentos, ficheiros e âncoras) têm de abrir. Nesta fase a verificação faz-se à mão; a verificação automática (*link check*) fica a automatizar em tarefa a designar pelo orquestrador. O `pnpm format` não verifica ficheiros Markdown.
- Não se citam URL de memória: só ligações consultadas e confirmadas.

## 10. Segurança e privacidade

Nunca se submetem segredos, credenciais nem dados pessoais reais. As fotografias com pessoas ou matrículas passam sempre pela desfocagem antes da publicação (P13).
