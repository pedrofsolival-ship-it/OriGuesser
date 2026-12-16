/// <reference types="node" />
import { defineConfig } from 'drizzle-kit';

// Usado só pelo drizzle-kit (`pnpm db:generate` e `pnpm db:migrate`, na BD-01 e seguintes).
// Lê apenas DATABASE_URL (sem a configuração completa da API, que exige outras variáveis).
// As migrações vivem em `infra/db/migrations`, partilhadas por todo o repositório.
// O `casing` tem de coincidir com o de `src/db/client.ts`.
const { DATABASE_URL: databaseUrl } = process.env;
if (databaseUrl === undefined || databaseUrl === '') {
  throw new Error('Invalid configuration. DATABASE_URL: is required (see .env.example).');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: '../../infra/db/migrations',
  casing: 'snake_case',
  // Ignora as tabelas e vistas da extensão PostGIS (por exemplo `spatial_ref_sys`).
  extensionsFilters: ['postgis'],
  dbCredentials: { url: databaseUrl },
});
