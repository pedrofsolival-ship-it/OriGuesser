// Uso: pnpm db:seed. Carrega os dados de demonstração na base de dados e no armazenamento indicados em .env.
import { loadConfig } from '../src/config';
import { createDatabase } from '../src/db';
import { createStorage } from '../src/infra/storage';
import { seedDemo } from './seed-demo';

const config = loadConfig();
const database = createDatabase({
  connectionString: config.databaseUrl,
  onError: (error) => {
    console.error(error.message);
  },
});
try {
  await seedDemo(database.orm, createStorage(config.storage));
  console.log('Demo data loaded.');
} finally {
  await database.close();
}
