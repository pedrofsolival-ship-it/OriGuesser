import { defineConfig } from 'drizzle-kit';
import { loadConfig } from './src/config';

// Usado só pelo drizzle-kit (geração e aplicação de migrações, na BD-01 e seguintes).
// As migrações vivem em `infra/db/migrations`, partilhadas por todo o repositório.
// O `casing` tem de coincidir com o de `src/db/client.ts`.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: '../../infra/db/migrations',
  casing: 'snake_case',
  dbCredentials: { url: loadConfig().databaseUrl },
});
