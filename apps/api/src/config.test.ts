import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config';

const VALID_ENV = {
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
  it('applies the defaults when only DATABASE_URL is set', () => {
    expect(loadConfig(VALID_ENV)).toEqual({
      nodeEnv: 'production',
      host: '127.0.0.1',
      port: 3000,
      logLevel: 'info',
      databaseUrl: VALID_ENV.DATABASE_URL,
      shutdownTimeoutMs: 8000,
      requestTimeoutMs: 60000,
      databaseStatementTimeoutMs: 15000,
    });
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
    expect(loadConfig({ DATABASE_URL: 'postgresql://u:p@db:5432/x' }).databaseUrl).toBe(
      'postgresql://u:p@db:5432/x',
    );
  });

  it('fails when DATABASE_URL is missing', () => {
    const error = issuesOf({});
    expect(error.issues).toEqual([{ variable: 'DATABASE_URL', message: 'is required' }]);
    expect(error.message).toContain('DATABASE_URL: is required');
  });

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
      const error = issuesOf({ DATABASE_URL: databaseUrl });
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
});
