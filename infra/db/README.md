# Migrações da base de dados

## Sumário

As migrações do PostgreSQL ficam em `infra/db/migrations` e são geradas pelo drizzle-kit a partir do esquema em `apps/api/src/db/schema`. Cada migração tem um ficheiro de reversão escrito à mão em `migrations/down`, porque o Drizzle só sabe aplicar migrações.

## Comandos

Executam-se na raiz do repositório e leem `DATABASE_URL` do ambiente ou do ficheiro `.env`.

| Comando | Efeito |
|---|---|
| `pnpm --filter @origuesser/api db:generate --name=<nome>` | Gera a migração seguinte a partir das alterações ao esquema |
| `pnpm --filter @origuesser/api db:migrate` | Aplica as migrações em falta |
| `pnpm --filter @origuesser/api db:rollback <migração>` | Reverte a última migração aplicada, que tem de ser indicada pelo nome (por exemplo, `0001_core`) |

**ALERTA:** nunca executar `db:migrate` e `db:rollback` ao mesmo tempo. O Drizzle não bloqueia a base de dados enquanto aplica migrações, e o registo pode deixar de corresponder ao esquema.

**ALERTA:** reverter uma migração apaga as tabelas que ela criou e todos os seus dados. Em produção, fazer primeiro uma cópia de segurança.

## Migrações existentes

| Migração | Conteúdo |
|---|---|
| `0000_citext` | Extensão `citext` (texto sem distinção de maiúsculas) |
| `0001_core` | Contas, sessões, tokens de autenticação, clubes, membros e papéis (BD-01) |
| `0002_postgis` | Extensão PostGIS |
| `0003_game` | Mapas, pontos de controlo, fotografias, pontuação, desafios, partidas, rondas e palpites (BD-02 a BD-04) |
| `0004_photo_blur` | Regiões a desfocar nas fotografias e original dos mapas (FOT-04, MAP-03) |

**ALERTA:** a `0002_postgis` não faz nada numa base de dados que já tenha a extensão (é o caso da criada pela imagem `postgis/postgis`), mas a sua reversão remove-a sempre, juntamente com a `postgis_topology`, que essa imagem também instala.

## Dados de demonstração

`pnpm db:seed` carrega um mapa fictício, cinco imagens e um desafio público, na base de dados e no armazenamento indicados em `.env`. Pode repetir-se: atualiza os mesmos registos. O terreno e as imagens foram gerados por este projeto (`apps/web/demo`), seguem a licença do repositório (MIT) e não têm dados pessoais.

## Regras

1. Nunca alterar uma migração já integrada no `main`: criar outra.
2. Rever sempre o SQL gerado antes de o gravar.
3. Gravar a migração junto com a alteração ao esquema. A CI falha se o esquema tiver alterações sem migração.
4. Escrever `migrations/down/<migração>.sql` na mesma tarefa. O teste `rollback.integration.test.ts` aplica todas as migrações, reverte-as uma a uma e confirma que o esquema volta ao estado inicial.
