import type { TestProject } from 'vitest/node';
import { resolveTestImages } from './images';
import { startMailpit } from './mailpit';
import { startMinio } from './minio';
import { startPostgres } from './postgres';
import { createTemplateDatabase, resolveMigrationsFolder } from './template';

/**
 * `globalSetup` dos testes de integração: arranca uma vez por execução
 * - PostgreSQL com PostGIS, com uma base de dados modelo (PostGIS e migrações);
 * - MinIO (S3) e o cliente `mc`;
 * - Mailpit (SMTP);
 * e entrega os dados de ligação aos testes (`inject('infrastructure')`).
 *
 * Isolamento: cada suite (ou teste) copia o modelo com `CREATE DATABASE ... TEMPLATE`
 * (ver `test/support/database.ts`).
 *
 * Limpeza: o `teardown` pára e remove os contentores e a rede que arrancou. Se o processo
 * for morto à força, o Ryuk (contentor do Testcontainers) remove o que ficou. A imagem do Ryuk
 * vem de `RYUK_CONTAINER_IMAGE` (por omissão, o espelho do Google, ver `images.ts`); com
 * `TESTCONTAINERS_RYUK_DISABLED=true` só fica a limpeza explícita deste ficheiro.
 *
 * Sem Docker a execução falha com uma mensagem clara (os testes de integração nunca saltam em silêncio).
 */
export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const images = resolveTestImages();
  // O `testcontainers` lê esta variável só quando arranca o Ryuk, por isso basta defini-la aqui.
  process.env['RYUK_CONTAINER_IMAGE'] = images.ryuk;
  const migrationsFolder = resolveMigrationsFolder();

  const [postgresResult, minioResult, mailpitResult] = await Promise.allSettled([
    startPostgres(images.postgis),
    startMinio(images.minio, images.minioClient),
    startMailpit(images.mailpit),
  ]);

  const stopAll = async (): Promise<void> => {
    await Promise.allSettled([
      postgresResult.status === 'fulfilled' ? postgresResult.value.stop() : undefined,
      minioResult.status === 'fulfilled' ? minioResult.value.stop() : undefined,
      mailpitResult.status === 'fulfilled' ? mailpitResult.value.stop() : undefined,
    ]);
  };

  if (
    postgresResult.status === 'rejected' ||
    minioResult.status === 'rejected' ||
    mailpitResult.status === 'rejected'
  ) {
    await stopAll();
    const failure = [postgresResult, minioResult, mailpitResult].find(
      (result) => result.status === 'rejected',
    );
    throw new Error(
      'Could not start the integration test containers. Docker must be running and reachable ' +
        '(DOCKER_HOST) and able to pull ' +
        `${images.postgis}, ${images.minio}, ${images.minioClient}, ${images.mailpit} and ${images.ryuk} ` +
        '(configure TEST_POSTGIS_IMAGE, TEST_MINIO_IMAGE, TEST_MINIO_CLIENT, TEST_MAILPIT_IMAGE and RYUK_CONTAINER_IMAGE for another registry). ' +
        'Use `pnpm test` for the unit tests, which need no Docker.',
      { cause: failure?.reason as unknown },
    );
  }

  const postgres = postgresResult.value;
  try {
    const postgresInfo = { ...postgres.info, templateDatabase: 'og_template' };
    await createTemplateDatabase(postgresInfo, migrationsFolder);
    project.provide('infrastructure', {
      postgres: postgresInfo,
      minio: minioResult.value.info,
      mailpit: mailpitResult.value.info,
    });
  } catch (error) {
    await stopAll();
    throw error;
  }

  return stopAll;
}
