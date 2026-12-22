/**
 * Contexto que o `globalSetup` entrega aos testes (`project.provide` e `inject` do Vitest).
 * Só contém dados serializáveis. Os valores são efémeros: existem apenas durante a execução.
 */

/** Ligação ao PostgreSQL arrancado pelo `globalSetup`. */
export interface PostgresInfo {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly password: string;
  /** Base de dados de administração, onde se executam `CREATE DATABASE` e `DROP DATABASE`. */
  readonly adminDatabase: string;
  /** Base de dados modelo (migrada, sem ligações), copiada por cada teste ou suite. */
  readonly templateDatabase: string;
}

/** Ligação ao MinIO arrancado pelo `globalSetup`. */
export interface MinioInfo {
  /** URL do ponto de acesso S3, acessível a partir da máquina onde correm os testes. */
  readonly endpoint: string;
  readonly accessKey: string;
  readonly secretKey: string;
  /** Região S3 a indicar aos clientes (a do MinIO por omissão). */
  readonly region: string;
  /** O MinIO só serve *buckets* no caminho (`endpoint/bucket/chave`): os clientes S3 têm de o usar. */
  readonly forcePathStyle: boolean;
  /** Contentor com o cliente `mc` (ligado ao MinIO pela rede interna do Docker). */
  readonly clientContainerId: string;
}

/** Ligação ao Mailpit arrancado pelo `globalSetup`. */
export interface MailpitInfo {
  /** Endereço SMTP, no formato de `SMTP_URL`. */
  readonly smtpUrl: string;
  /** API HTTP para ler as mensagens recebidas. */
  readonly apiUrl: string;
}

/** Serviços de infraestrutura disponíveis nos testes de integração. */
export interface TestInfrastructure {
  readonly postgres: PostgresInfo;
  readonly minio: MinioInfo;
  readonly mailpit: MailpitInfo;
}

declare module 'vitest' {
  export interface ProvidedContext {
    infrastructure: TestInfrastructure;
  }
}
