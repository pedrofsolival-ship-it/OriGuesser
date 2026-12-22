import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config';

const VALID_ENV = {
  SMTP_URL: 'smtps://mail-user:mail%2Dsecret@smtp.test:465',
  MAIL_FROM: 'OriGuesser <nao-responder@origuesser.test>',
  APP_ORIGIN: 'https://origuesser.test',
  S3_ENDPOINT: 'https://storage.origuesser.test',
  S3_BUCKET: 'origuesser',
  S3_ACCESS_KEY_ID: 'storage-key',
  S3_SECRET_ACCESS_KEY: 'storage-secret',
  DATABASE_URL: 'postgres://origuesser:very-secret-password@127.0.0.1:5432/origuesser',
};

function issuesOf(env: NodeJS.ProcessEnv): ConfigError {
  try {
    loadConfig(env);
  } catch (error) {
    if (error instanceof ConfigError) return error;
    throw error;
  }
  throw new Error('loadConfig should have thrown a ConfigError.');
}

describe('loadConfig', () => {
  it('applies the defaults when only the required variables are set', () => {
    expect(loadConfig(VALID_ENV)).toEqual({
      nodeEnv: 'production',
      host: '127.0.0.1',
      port: 3000,
      logLevel: 'info',
      appOrigin: 'https://origuesser.test',
      trustedProxies: [],
      accountsEnabled: true,
      smtpUrl: VALID_ENV.SMTP_URL,
      mailFrom: VALID_ENV.MAIL_FROM,
      databaseUrl: VALID_ENV.DATABASE_URL,
      storage: {
        type: 's3',
        endpoint: VALID_ENV.S3_ENDPOINT,
        region: 'us-east-1',
        bucket: 'origuesser',
        accessKeyId: 'storage-key',
        secretAccessKey: 'storage-secret',
      },
      guestSessionTtlSeconds: 86_400,
      guessToleranceMs: 2000,
      shutdownTimeoutMs: 8000,
      requestTimeoutMs: 60000,
      databaseStatementTimeoutMs: 15000,
    });
  });

  it('needs neither e-mail nor S3 without accounts and with a folder for the images', () => {
    const { APP_ORIGIN, DATABASE_URL } = VALID_ENV;
    const env = { APP_ORIGIN, DATABASE_URL, ACCOUNTS_ENABLED: 'false', STORAGE_DIR: '/data' };
    expect(loadConfig(env)).toMatchObject({
      accountsEnabled: false,
      smtpUrl: undefined,
      storage: { type: 'folder', path: '/data' },
    });
    const missing = issuesOf({ APP_ORIGIN, DATABASE_URL }).issues.map(({ variable }) => variable);
    expect(missing.sort()).toEqual([
      'MAIL_FROM',
      'S3_ACCESS_KEY_ID',
      'S3_BUCKET',
      'S3_ENDPOINT',
      'S3_SECRET_ACCESS_KEY',
      'SMTP_URL',
    ]);
  });

  it('reads and converts every variable', () => {
    const config = loadConfig({
      ...VALID_ENV,
      NODE_ENV: 'development',
      HOST: '0.0.0.0',
      PORT: '8080',
      LOG_LEVEL: 'debug',
    });
    expect(config).toMatchObject({
      nodeEnv: 'development',
      host: '0.0.0.0',
      port: 8080,
      logLevel: 'debug',
    });
  });

  it('reads the timeouts (milliseconds); REQUEST_TIMEOUT_MS=0 disables the request timeout', () => {
    const config = loadConfig({
      ...VALID_ENV,
      SHUTDOWN_TIMEOUT_MS: '2500',
      REQUEST_TIMEOUT_MS: '0',
      DATABASE_STATEMENT_TIMEOUT_MS: '0',
    });
    expect(config).toMatchObject({
      shutdownTimeoutMs: 2500,
      requestTimeoutMs: 0,
      databaseStatementTimeoutMs: 0,
    });
  });

  it.each([
    ['SHUTDOWN_TIMEOUT_MS', '0'],
    ['SHUTDOWN_TIMEOUT_MS', 'abc'],
    ['REQUEST_TIMEOUT_MS', '-5'],
    ['REQUEST_TIMEOUT_MS', '1.5'],
    ['DATABASE_STATEMENT_TIMEOUT_MS', '10s'],
  ])('rejects %s=%s', (variable, value) => {
    const error = issuesOf({ ...VALID_ENV, [variable]: value });
    expect(error.issues.map((issue) => issue.variable)).toEqual([variable]);
  });

  it('treats empty variables as unset', () => {
    const config = loadConfig({ ...VALID_ENV, PORT: '', HOST: '', LOG_LEVEL: '', NODE_ENV: '' });
    expect(config).toMatchObject({
      nodeEnv: 'production',
      host: '127.0.0.1',
      port: 3000,
      logLevel: 'info',
    });
  });

  it('accepts postgres:// and postgresql:// URLs', () => {
    expect(
      loadConfig({ ...VALID_ENV, DATABASE_URL: 'postgresql://u:p@db:5432/x' }).databaseUrl,
    ).toBe('postgresql://u:p@db:5432/x');
  });

  it.each(['DATABASE_URL', 'APP_ORIGIN', 'SMTP_URL', 'MAIL_FROM'])(
    'fails when %s is missing',
    (variable) => {
      const error = issuesOf({ ...VALID_ENV, [variable]: undefined });
      expect(error.issues).toEqual([{ variable, message: 'is required' }]);
      expect(error.message).toContain(`${variable}: is required`);
    },
  );

  it.each(['abc', '0', '65536', '-1', '80.5', '99999999'])('rejects PORT=%s', (port) => {
    const error = issuesOf({ ...VALID_ENV, PORT: port });
    expect(error.issues.map((issue) => issue.variable)).toEqual(['PORT']);
  });

  it('rejects an unknown NODE_ENV and LOG_LEVEL', () => {
    const error = issuesOf({ ...VALID_ENV, NODE_ENV: 'staging', LOG_LEVEL: 'verbose' });
    expect(error.issues.map((issue) => issue.variable).sort()).toEqual(['LOG_LEVEL', 'NODE_ENV']);
  });

  it.each(['mysql://u:p@db/x', 'not a url', 'postgres://', 'http://example.com'])(
    'rejects DATABASE_URL=%s',
    (databaseUrl) => {
      const error = issuesOf({ ...VALID_ENV, DATABASE_URL: databaseUrl });
      expect(error.issues.map((issue) => issue.variable)).toEqual(['DATABASE_URL']);
    },
  );

  it('reports all problems at once, with a clear message', () => {
    const error = issuesOf({ PORT: 'abc', LOG_LEVEL: 'loud' });
    expect(error.message).toMatch(/^Invalid configuration\./);
    expect(error.message).toContain('PORT: must be an integer between 1 and 65535');
    expect(error.message).toContain(
      'LOG_LEVEL: must be one of: fatal, error, warn, info, debug, trace, silent',
    );
    expect(error.message).toContain('DATABASE_URL: is required');
  });

  it('never includes variable values in the message (the URL carries the password)', () => {
    const error = issuesOf({
      DATABASE_URL: 'mysql://origuesser:very-secret-password@127.0.0.1/x',
      PORT: 'hunter2',
    });
    expect(error.message).not.toContain('very-secret-password');
    expect(error.message).not.toContain('hunter2');
  });

  it('normalizes APP_ORIGIN', () => {
    expect(loadConfig({ ...VALID_ENV, APP_ORIGIN: 'https://OriGuesser.test:443/' }).appOrigin).toBe(
      'https://origuesser.test',
    );
  });

  it.each([
    'origuesser.test',
    'https://origuesser.test/app',
    'https://u:p@origuesser.test',
    'ftp://x',
  ])('rejects APP_ORIGIN=%s', (origin) => {
    const error = issuesOf({ ...VALID_ENV, APP_ORIGIN: origin });
    expect(error.issues.map((issue) => issue.variable)).toEqual(['APP_ORIGIN']);
  });

  it('accepts an http origin only outside production', () => {
    const env = { ...VALID_ENV, APP_ORIGIN: 'http://localhost:5173' };
    expect(loadConfig({ ...env, NODE_ENV: 'development' }).appOrigin).toBe('http://localhost:5173');
    expect(issuesOf(env).issues).toEqual([
      { variable: 'APP_ORIGIN', message: 'must use https in production' },
    ]);
  });

  it.each([
    ['S3_ENDPOINT', 'storage.test'],
    ['S3_ENDPOINT', 'https://user:secret@storage.test'],
    ['S3_BUCKET', '../other'],
    ['STORAGE_DIR', 'relative/folder'],
    ['ACCOUNTS_ENABLED', 'maybe'],
    ['GUEST_SESSION_TTL_HOURS', '999'],
    ['SMTP_URL', 'http://smtp.test'],
    ['SMTP_URL', 'smtp.test:25'],
    ['SMTP_URL', 'smtp://user:100%@smtp.test'],
    ['SMTP_URL', 'smtp://user%4:1secret@smtp.test'],
    ['MAIL_FROM', 'OriGuesser'],
    ['MAIL_FROM', 'a@origuesser.test, b@origuesser.test'],
    ['MAIL_FROM', 'OriGuesser <a@origuesser.test>\nBcc: x@evil.test'],
  ])('rejects %s=%s without echoing it', (variable, value) => {
    const error = issuesOf({ ...VALID_ENV, [variable]: value });
    expect(error.issues.map((issue) => issue.variable)).toEqual([variable]);
    expect(error.message).not.toContain(value);
  });

  it('reads the trusted proxies', () => {
    expect(
      loadConfig({ ...VALID_ENV, TRUSTED_PROXIES: '127.0.0.1, 172.16.0.0/12,::1' }).trustedProxies,
    ).toEqual(['127.0.0.1', '172.16.0.0/12', '::1']);
  });

  it.each(['true', 'proxy', '10.0.0.0/33', '0.0.0.0/0', '10.0.0.1,', '10.0.0.0/8/8'])(
    'rejects TRUSTED_PROXIES=%s',
    (value) => {
      const error = issuesOf({ ...VALID_ENV, TRUSTED_PROXIES: value });
      expect(error.issues.map((issue) => issue.variable)).toEqual(['TRUSTED_PROXIES']);
    },
  );
});
