# Testes da API: infraestrutura (TST-01)

## Sumário

Dois conjuntos de testes: os unitários (`pnpm test`, sem Docker) e os de integração (`pnpm test:integration`, com Docker e Testcontainers: PostgreSQL com PostGIS e MinIO). Cada ficheiro de teste de integração tem a sua própria base de dados, copiada de um modelo já migrado.

## Comandos

| Comando                                      | O que corre                                                                                | Docker |
| -------------------------------------------- | ------------------------------------------------------------------------------------------ | ------ |
| `pnpm test`                                  | `src/**/*.test.ts` e `test/**/*.unit.test.ts` (projeto `api-unit`)                         | não    |
| `pnpm test:integration` (raiz ou `apps/api`) | `test/**/*.integration.test.ts` (projeto `api-integration`)                                | sim    |
| `pnpm test:coverage`                         | como `pnpm test`, com cobertura (V8) e limiares mínimos; relatório em `apps/api/coverage/` | não    |

Sem Docker, `pnpm test:integration` falha com uma mensagem clara (nunca salta em silêncio).
O teste antigo `src/db/database.integration.test.ts` continua em `pnpm test`, com `DATABASE_URL` e `REQUIRE_DATABASE=1` como até aqui.

## Escrever um teste de integração

Criar `test/integration/<nome>.integration.test.ts`:

```ts
import { sql } from 'drizzle-orm';
import { useTestApp, useTestDatabase } from '../support';

const getDatabase = useTestDatabase(); // uma base de dados por ficheiro ({ scope: 'test' } = uma por teste)
const getApp = useTestApp(getDatabase); // uma aplicação nova por teste, ligada a essa base de dados
```

- `createTestDatabase()` e `useTestDatabase()`: base de dados própria (`CREATE DATABASE ... TEMPLATE`), apagada no fim.
- `createTestApp()` e `useTestApp()`: `buildApp` ligada a uma base de dados de teste.
- `defineFactory()` e `definePersistedFactory()`: fábricas com valores únicos por número de ordem.
- `createTestBucket()` e `useTestBucket()`: _bucket_ com nome único no MinIO.
- Esperas: nunca com pausas fixas; usar `vi.waitFor` ou `expect.poll` e prazos de segurança.

## Porquê um modelo de base de dados e não uma transação

A aplicação abre o seu próprio pool de ligações, por isso uma transação do teste não envolveria as consultas da aplicação. Há ainda comportamento que só existe fora de uma transação (DDL, `statement_timeout`, várias ligações). Copiar o modelo é rápido (cerca de 0,1 s) e permite correr os ficheiros em paralelo.

## Imagens e variáveis de ambiente

| Variável                       | Para que serve                                             | Valor por omissão                                     |
| ------------------------------ | ---------------------------------------------------------- | ----------------------------------------------------- |
| `TEST_POSTGIS_IMAGE`           | PostgreSQL com PostGIS                                     | `mirror.gcr.io/postgis/postgis:16-3.7`                |
| `TEST_MINIO_IMAGE`             | MinIO                                                      | Chainguard, fixada por digest                         |
| `TEST_MINIO_CLIENT`            | cliente `mc`                                               | Chainguard, fixada por digest                         |
| `RYUK_CONTAINER_IMAGE`         | Ryuk (limpeza do Testcontainers)                           | `mirror.gcr.io/testcontainers/ryuk:0.14.0` com digest |
| `TEST_MIGRATIONS_DIR`          | pasta de migrações do Drizzle                              | `infra/db/migrations`, se existir                     |
| `TESTCONTAINERS_RYUK_DISABLED` | `true` desliga o Ryuk (fica só a limpeza do `globalSetup`) | Ryuk ligado                                           |

Nunca se usa `latest`: uma imagem sem etiqueta ou com `latest` é rejeitada.
