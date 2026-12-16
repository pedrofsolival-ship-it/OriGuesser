# Contribuir para o OriGuesser

## Sumário

Este documento reúne as regras que quem escreve código ou documentação (pessoas e agentes) consulta antes de começar. A fonte das convenções é o `docs/planning/MASTER_PLAN.md` (pontos 4.10 e 4.11); em caso de divergência, prevalece o plano mestre. As decisões que pertencem ao utilizador estão em `docs/planning/USER_DECISIONS.md` e não se alteram em tarefas.

## 1. Antes de começar

Ler, por esta ordem:

1. [`docs/planning/MASTER_PLAN.md`](docs/planning/MASTER_PLAN.md), em especial o ponto 4 (arquitetura e convenções).
2. [`docs/planning/USER_DECISIONS.md`](docs/planning/USER_DECISIONS.md) (decisões aprovadas e pendentes).
3. A entrada da tarefa em [`docs/planning/TASK_BREAKDOWN.md`](docs/planning/TASK_BREAKDOWN.md), incluindo a Definição de Concluído.
4. Os registos de decisão em [`docs/adr/`](docs/adr/0001-architecture.md), em particular o [ADR-0001](docs/adr/0001-architecture.md) (arquitetura) e o [ADR-0002](docs/adr/0002-convencoes-dos-contratos.md) (contratos partilhados).

## 2. Ambiente

- Node.js 22 (ficheiro `.nvmrc`; `engines.node` em `package.json`) e pnpm 10 (campo `packageManager`). O `engine-strict` está ativo.
- Instalar com `pnpm install`. O `pnpm-lock.yaml` é versionado e alterado só por quem acrescenta ou atualiza dependências.
- As versões das ferramentas e das dependências ficam fixas em `package.json`, sem intervalos (`^`, `~`, `>=`); o `.npmrc` tem `save-exact=true`. A exceção são os campos `engines`, que declaram mínimos de execução.
- O TypeScript fica na série 6.0.x até o `typescript-eslint` suportar a versão 7 (ADR-0001, ponto 4.1).

## 3. Comandos

Executar na raiz e confirmar que passam antes de integrar:

| Comando | Função |
|---|---|
| `pnpm lint` | ESLint em todos os pacotes |
| `pnpm typecheck` | Verificação de tipos (`tsc --noEmit`), incluindo os testes |
| `pnpm test` | Testes (Vitest) |
| `pnpm build` | Compilação ou verificação de cada pacote |
| `pnpm format` | Verificação do Prettier (`pnpm format:write` aplica as correções) |

Um erro de lint ou de tipos não se resolve com `eslint-disable`, `@ts-ignore` ou `@ts-expect-error` sem justificação escrita no PR.

## 4. Convenções de programação

Resumo do `MASTER_PLAN.md`, ponto 4.11, com o pormenor dos ADR.

### 4.1 Nomes

| Elemento | Convenção | Exemplo |
|---|---|---|
| Variáveis e funções | `camelCase`, verbo primeiro nas funções | `computeScore` |
| Tipos, interfaces e componentes React | `PascalCase` | `RoundScore`, `OrienteeringMapView` |
| Constantes de lista | `UPPER_SNAKE_CASE`, no plural | `USER_ROLES` |
| Tabelas e colunas SQL | `snake_case` | `scoring_configs` |
| Ficheiros e pastas | `kebab-case`; testes ao lado, com `.test.ts` | `api-error.test.ts` |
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

O design pertence exclusivamente ao utilizador. Não se escolhem cores, tipos de letra, layouts definitivos, animações, iconografia nem marca. Usam-se apenas os tokens de `packages/theme` (variáveis `--og-*`) e componentes headless (`MASTER_PLAN.md`, ponto 4.9).

### 4.6 Dependências

É proibido acrescentar dependências sem as registar no PR e justificar (o que resolvem, porque não se usa o que já existe, licença compatível com MIT, versão fixa). Ferramentas e padrões que não estejam no ponto 4 do `MASTER_PLAN.md` registam-se como dúvida e aguardam aprovação.

### 4.7 Código de terceiros

Não se copia, traduz nem parafraseia código do Openguess (GPL-3.0). O projeto é MIT (P3, P14); qualquer código de terceiros só entra com licença compatível e indicação da origem.

## 5. Testes

- Todo o comportamento novo tem testes (Vitest nos testes unitários; `fastify.inject` com Testcontainers nos testes da API; Playwright nos testes E2E).
- Os testes novos têm de falhar sem a alteração que cobrem.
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

Uma alteração incompatível indica-se com `!` depois do âmbito (`feat(arq-02)!: ...`) e com o rodapé `BREAKING CHANGE:`. Os commits feitos por agentes terminam com as linhas de co-autoria e de sessão indicadas no prompt da tarefa.

### 6.3 Ficheiros reservados

Cada tarefa lista os ficheiros que pode alterar. Os ficheiros partilhados (raiz do monorepo, `apps/api/src/app.ts`, `packages/shared/src/index.ts`, `infra/db/migrations/`) só os altera quem a tarefa indicar ou o orquestrador. Se for necessário tocar noutro ficheiro, pára-se e explica-se no relatório.

## 7. Pedidos de integração (PR)

Cada PR inclui:

1. Resumo do que foi feito e ficheiros alterados.
2. Comandos executados (`pnpm lint`, `pnpm typecheck`, `pnpm test`) e resultado real.
3. Cada critério de aceitação da tarefa, com a evidência.
4. Decisões técnicas e a sua justificação.
5. Dúvidas e decisões que devem ir ao utilizador.
6. Dependências acrescentadas, com justificação.

A revisão é feita por um modelo diferente do autor. Cumprem-se os critérios comuns da Definição de Concluído em `TASK_BREAKDOWN.md`.

## 8. Decisões de arquitetura (ADR)

- Cada decisão com impacto na arquitetura, no custo, na privacidade ou na experiência regista-se num ADR em `docs/adr/`, a partir do modelo [`0000-template.md`](docs/adr/0000-template.md). Os ficheiros chamam-se `NNNN-descricao-curta.md`, com o número seguinte ao último.
- Os ADR atualizam-se sempre que a decisão muda. Uma decisão aceite que deixe de valer é substituída por um ADR novo; o antigo fica marcado como substituído.
- Os agentes não tomam decisões reservadas ao utilizador: perante uma decisão nova, pára-se e regista-se como dúvida no relatório. O orquestrador acrescenta-a a `USER_DECISIONS.md` como pendente.

## 9. Documentação

- Escrita em português europeu, com título, sumário e subtítulos; siglas expandidas na primeira ocorrência; unidades SI; dados com fonte e ano de referência.
- As ligações internas (entre documentos, ficheiros e âncoras) têm de abrir. Nesta fase a verificação faz-se à mão; a verificação automática (*link check*) está prevista para a integração contínua (ARQ-04).
- Não se citam URL de memória: só ligações consultadas e confirmadas.

## 10. Segurança e privacidade

Nunca se submetem segredos, credenciais nem dados pessoais reais. As fotografias com pessoas ou matrículas passam sempre pela desfocagem antes da publicação (P13).
