# ADR-0002: Convenções dos contratos partilhados

- **Estado:** proposto (tarefa ARQ-02, a aguardar revisão)
- **Data:** 2026-12-16
- **Âmbito:** `packages/shared` (`@origuesser/shared`)

## Sumário

O pacote `@origuesser/shared` é a fonte única de verdade dos contratos entre a aplicação web e a API. Os contratos são esquemas zod, dos quais se inferem os tipos TypeScript. Este registo fixa as convenções de nomes, o formato de erro, os identificadores, a forma das importações e o versionamento dos contratos.

## Contexto

- A web (React + Vite) e a API (Fastify) partilham tipos e regras: coordenadas, papéis, identificadores, formato de erro, georreferenciação e pontuação (`MASTER_PLAN.md`, pontos 4.1 e 4.3).
- Todas as entradas da API são validadas com zod (`MASTER_PLAN.md`, ponto 4.11) e os erros seguem o formato único `{ error: { code, message, details? } }`.
- O `shared` é consumido a partir do código-fonte (`"exports": { ".": "./src/index.ts" }`). Pela decisão P32, a API executa-o com uma ferramenta de execução em desenvolvimento (tsx) e com um empacotador em produção (esbuild); a web usa o Vite. O TypeScript está configurado com `moduleResolution: "Bundler"`, `verbatimModuleSyntax` e opções estritas (`exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, entre outras).
- O PostgreSQL 16 gera nativamente UUID da versão 4 (`gen_random_uuid()`), tal como `crypto.randomUUID()` no Node.js.

## Decisão

### 1. Esquemas zod como fonte de verdade

- Cada contrato é declarado uma vez, como esquema zod (versão 4). O tipo correspondente obtém-se sempre por inferência (`z.infer<typeof XSchema>`); não se escrevem interfaces paralelas para os mesmos dados.
- Exceção: contratos de comportamento (por exemplo, `GeoTransform` e, na JOG-01, `ScoringStrategy`) são interfaces TypeScript, porque descrevem funções e não dados serializáveis.
- Listas fechadas de valores declaram-se como `const` (`USER_ROLES`, `API_ERROR_CODES`) e o esquema usa `z.enum(LISTA)`. Assim a lista está disponível em tempo de execução (para menus, testes e verificações) e o tipo é a união dos literais.
- Tudo o que o servidor recebe (corpos de pedido, parâmetros de caminho e de *query*) usa `z.strictObject`, que rejeita propriedades desconhecidas, para que erros de escrita no cliente sejam detetados na fronteira da API em vez de ignorados.
- Esquemas de resposta (incluindo `ApiErrorBodySchema`) usam `z.object`, tolerante a campos desconhecidos. O servidor constrói as respostas com funções como `createApiError` e não as passa por um serializador estrito (um campo a mais não pode converter-se em erro 500, nem perder o erro original). O cliente tem de continuar a ler respostas de uma API mais nova (PWA com recursos em cache, P20). Os esquemas de resposta servem de documentação e de teste de contrato.
- Os esquemas exportados têm de ser representáveis em JSON Schema (`z.toJSONSchema`), para a API gerar o OpenAPI a partir deles (ARQ-08). Por isso evita-se `z.custom`; um teste percorre todos os esquemas exportados.
- Os tipos exportados não usam `any`; os testes verificam-no com `expectTypeOf(...).not.toBeAny()`, e o `pnpm typecheck` inclui os ficheiros de teste.

### 2. Convenções de nomes

| Elemento | Convenção | Exemplo |
|---|---|---|
| Esquema zod | `PascalCase` terminado em `Schema` | `LatLngSchema`, `ApiErrorBodySchema` |
| Tipo inferido | mesmo nome sem `Schema` | `LatLng`, `ApiErrorBody` |
| Lista constante | `UPPER_SNAKE_CASE`, no plural | `USER_ROLES`, `API_ERROR_CODES` |
| Valores de enumeração e códigos | `snake_case` | `org_admin`, `not_found` |
| Funções | `camelCase`, verbo primeiro; predicados com `is` | `createApiError`, `isUserRole` |
| Unidades | sufixo com a unidade por extenso | `haversineMeters`, `residualErrorMeters` |
| Ficheiros e pastas | `kebab-case`; testes ao lado, com `.test.ts` | `api-error.ts`, `api-error.test.ts` |
| Propriedades JSON | `camelCase` | `latLng`, `retryAfterSeconds` |

Os comentários de documentação das exportações públicas são escritos em português europeu; os identificadores são em inglês.

### 3. Organização do pacote

| Pasta | Conteúdo |
|---|---|
| `contracts/` | Esquemas base (`LatLng`, `PixelPoint`, `UserRole`, identificadores) e, nas tarefas seguintes, os contratos de cada módulo (`auth.ts`, `maps.ts`, `challenges.ts`, `game.ts`, `stats.ts`) |
| `errors/` | Formato e catálogo de erros da API |
| `geo/` | Distância geodésica (`haversineMeters`) |
| `georef/` | Tipos de georreferenciação (`ControlPoint`, `GeoTransform`); a lógica é da MAP-01 |
| `scoring/` | Estratégias de pontuação (JOG-01); vazio nesta fase |
| `i18n-keys/` | Chaves de tradução tipadas, sem textos |

Cada pasta tem um `index.ts`. O `src/index.ts` reexporta explicitamente, por nome, a API pública; o que não é reexportado aí não faz parte do contrato. As reexportações de tipos usam `export type { ... }`, como exige `verbatimModuleSyntax`.

### 4. Formato de erro da API

- Corpo: `{ error: { code, message, details? } }` (`ApiErrorBodySchema`).
- `code` pertence ao catálogo `API_ERROR_CODES`: `validation_error`, `unauthorized`, `forbidden`, `not_found`, `conflict`, `rate_limited`, `payload_too_large`, `unsupported_media_type`, `internal_error` e `service_unavailable` (10 códigos). Cada código tem um estado HTTP por omissão em `API_ERROR_HTTP_STATUS` (400, 401, 403, 404, 409, 429, 413, 415, 500 e 503, respetivamente).
- `message` é uma descrição técnica em inglês, para quem desenvolve e para os registos. A interface não a mostra: usa o código para obter a mensagem traduzida (chave `errors.<code>`, ver ponto 7).
- `details` é opcional e estruturado. Nunca contém *stack traces*, dados pessoais nem informação que permita batota. Num `validation_error`, tem a forma `{ issues: [{ path, code, message }] }` (`ValidationErrorDetailsSchema`), produzida por `createValidationError` a partir de um `ZodError`.
- Os erros constroem-se com `createApiError(code, message, details?)`. Com `exactOptionalPropertyTypes`, a propriedade `details` é omitida quando não existe; nunca é enviada como `undefined`.

### 5. Identificadores

- Cada entidade tem um identificador opaco e tipado (*branded*): `UserId`, `OrganizationId`, `MapId`, `ControlPointId`, `PhotoId`, `ScoringConfigId`, `ChallengeId`, `GameId`, `GameRoundId`, `GuessId`. Novas entidades usam `createIdSchema('NomeId')`.
- Representação: UUID em texto, no formato canónico de 36 caracteres (RFC 9562). O esquema normaliza para minúsculas.
- A marca existe só no sistema de tipos. Impede trocar, por exemplo, um `MapId` por um `PhotoId` e obriga a validar o valor com o esquema antes de o usar como identificador. Não tem custo em tempo de execução nem exige bibliotecas.
- Geração: o esquema aceita qualquer versão, para não rejeitar UUID da versão 4 gerados pela base de dados ou pelo Node.js. Por omissão, a BD-01 usa UUID v4 gerado pelo PostgreSQL (`gen_random_uuid()`), sem dependência nova; a versão 7 só se justifica com ganho medido de localidade nos índices, e mudar depois é compatível. A forma concreta de gerar os identificadores fica para a BD-01 (ver dúvidas em aberto).
- Os clientes tratam os identificadores como opacos: não extraem deles datas nem ordem.

### 6. Importações e sintaxe (P32)

- Importações relativas **sem extensão** (`from './coordinates'`), coerentes com `moduleResolution: "Bundler"` e com a execução do código-fonte por tsx, esbuild e Vite. Não se usam extensões `.ts` nem `.js` nas importações.
- Só sintaxe TypeScript apagável (*erasable*): sem `enum`, sem `namespace`, sem propriedades declaradas nos parâmetros do construtor e sem `import x = require()`. As enumerações fazem-se com listas `as const` e `z.enum`.
- Importações só de tipos com `import type`.
- O pacote não depende de APIs do Node.js nem do navegador; funciona nos dois ambientes.

### 7. Chaves de tradução

- O `shared` define apenas as chaves, nunca os textos. Cada chave tem a forma `<espaço>.<nome>` e o tipo `I18nKey` é a união das chaves conhecidas (tipos de modelo literal, por exemplo `` `errors.${ApiErrorCode}` ``).
- `I18N_KEYS` lista todas as chaves em tempo de execução, para a UI-04 verificar que os ficheiros de tradução (português europeu e inglês) têm todas as chaves.

### 8. Versionamento dos contratos

- Web e API são publicadas em conjunto a partir do mesmo *commit* do monorepo, por isso o pacote não tem versão semântica própria (fica em `0.0.0`, privado).
- Alterações aditivas (acrescentar um campo opcional, um código de erro, um papel ou uma chave de tradução) fazem-se no `shared`, no mesmo PR que a funcionalidade, com testes. Como os esquemas de resposta são estritos, um cliente com uma versão anterior do `shared` rejeitaria o campo novo; estas alterações só são compatíveis porque a web e a API são publicadas a partir do mesmo *commit*. Se um dia houver clientes publicados separadamente (por exemplo, uma PWA em cache com uma versão antiga), esta regra tem de ser revista.
- Alterações incompatíveis (mudar o nome ou remover campos, códigos ou valores, ou tornar obrigatório um campo existente) exigem atualizar no mesmo PR todos os consumidores e registar a alteração no PR.
- Configurações que afetam resultados guardados (por exemplo, a pontuação) são versionadas nos dados (`scoring_configs` com estratégia e versão), não no pacote.

## Consequências

- Positivas: uma única definição por contrato; validação e tipos sempre coerentes; erros previsíveis na web; identificadores que não se confundem entre entidades; pacote utilizável sem passo de compilação.
- Negativas: a web e a API dependem do zod em tempo de execução (dependência `zod` 4.6.7 no `shared`). A marca dos identificadores obriga a passar pelo esquema (ou por funções de acesso a dados) para obter valores tipados, também nos testes.
- Limitação conhecida: `haversineMeters` usa um modelo esférico (raio médio 6 371 008,8 m). Face à distância geodésica no elipsoide WGS84, o desvio fica, na maioria dos casos, abaixo de 0,3 % e chega a cerca de 0,56 % em trajetos curtos norte-sul junto ao equador. À escala urbana em Portugal e na Madeira não excede cerca de 0,3 %, o que é aceitável para a pontuação.

## Decisões complementares (revisão da ARQ-02)

1. Geração dos identificadores: UUID v4 gerado pela base de dados por omissão; confirmar na BD-01.
2. Código de erro desconhecido ou corpo que não cumpre `ApiErrorBodySchema` (erro do Fastify, falha de rede): o cliente (ARQ-07) sintetiza um erro a partir do estado HTTP e usa `internal_error` como último recurso. Perante um código desconhecido com corpo no formato comum, o cliente deduz o código do estado HTTP mas conserva `message` e `details` do servidor. Falha de rede (sem resposta, estado 0) e os estados 502 e 504 (sintetizados) correspondem a `service_unavailable`.
3. A AUT-05 usa `packages/shared/src/auth/**` para ações, recursos e permissões, e importa `UserRole` de `contracts/roles.ts`.
4. PWA: o *service worker* guarda só recursos estáticos, nunca respostas da API (P20); a atualização é forçada a cada publicação (ARQ-06); as respostas são lidas de forma tolerante (ver regra acima).
5. O UUID nulo e o UUID máximo são aceites, sem `refine`: o PostgreSQL aceita-os e uma `refine` seria ignorada por `z.toJSONSchema`, tornando o OpenAPI mais permissivo do que a validação real.
6. Os esquemas validam e normalizam (minúsculas, *brand*) em tempo de execução; essas propriedades não existem em JSON Schema, por isso a validação faz-se sempre com o zod e não com outro validador.
