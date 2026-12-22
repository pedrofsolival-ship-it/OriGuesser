import { afterEach, describe, expect, it } from 'vitest';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify';
import { ApiHttpError } from '../../errors';
import { AUTH_RATE_LIMITS, clientKey, consumeAll, createLimiter, networkKey } from './rate-limits';

const from = (ip: string) => ({ ip, routeOptions: {} }) as FastifyRequest;

describe('rate limit keys', () => {
  it('uses the whole IPv4 address, also when mapped to IPv6', () => {
    expect(clientKey(from('203.0.113.7'))).toBe('203.0.113.7');
    expect(networkKey(from('::ffff:203.0.113.7'))).toBe('203.0.113.7');
  });

  it('groups IPv6 addresses by /64 (client) and by /48 (network)', () => {
    const [a, sameClient, sameNetwork, other] = [
      from('2001:db8:1:1::1'),
      from('2001:db8:1:1:ffff::2'),
      from('2001:db8:1:2::1'),
      from('2001:db8:2:1::1'),
    ];
    expect(clientKey(sameClient)).toBe(clientKey(a));
    expect(clientKey(sameNetwork)).not.toBe(clientKey(a));
    expect(networkKey(sameNetwork)).toBe(networkKey(a));
    expect(networkKey(other)).not.toBe(networkKey(a));
  });
});

describe('createLimiter', () => {
  let app: FastifyInstance | undefined;
  afterEach(() => app?.close());

  it('keeps a key blocked after many others, instead of forgetting it at the library default of 5000', async () => {
    app = Fastify();
    await app.register(rateLimit, { global: false });
    const limiter = createLimiter(app, 'loginPerIp', (request) => request.ip);
    const blocked = from('victim');
    for (let index = 0; index < AUTH_RATE_LIMITS.loginPerIp.max; index += 1) {
      await limiter.consume(blocked);
    }
    await expect(limiter.consume(blocked)).rejects.toBeInstanceOf(ApiHttpError);

    for (let index = 0; index < 6_000; index += 1) await limiter.consume(from(String(index)));

    await expect(limiter.consume(blocked)).rejects.toMatchObject({ code: 'rate_limited' });
  });

  it('refuses without counting anywhere when one of the limits is exhausted', async () => {
    app = Fastify();
    await app.register(rateLimit, { global: false });
    const perIp = createLimiter(app, 'loginPerIp', (request) => request.ip);
    const shared = createLimiter(app, 'mailPerEmail', () => 'victim');
    const attacker = from('attacker');
    for (let index = 0; index < AUTH_RATE_LIMITS.loginPerIp.max; index += 1) {
      await perIp.consume(attacker);
    }

    for (let index = 0; index < 50; index += 1) {
      await expect(consumeAll([shared, perIp], attacker)).rejects.toMatchObject({
        code: 'rate_limited',
      });
    }

    for (let index = 0; index < AUTH_RATE_LIMITS.mailPerEmail.max; index += 1) {
      await consumeAll([shared, perIp], from('owner'));
    }
    await expect(consumeAll([shared, perIp], from('owner'))).rejects.toMatchObject({
      code: 'rate_limited',
    });
  });

  it('clears the whole count of a key', async () => {
    app = Fastify();
    await app.register(rateLimit, { global: false });
    const limiter = createLimiter(app, 'mailPerNetworkAndEmail', (request) => request.ip);
    const { max } = AUTH_RATE_LIMITS.mailPerNetworkAndEmail;
    for (let index = 0; index < max + 3; index += 1) {
      await limiter.consume(from('a')).catch(() => undefined);
    }

    await limiter.clear(from('a'));

    for (let index = 0; index < max; index += 1) await limiter.consume(from('a'));
    await expect(limiter.consume(from('a'))).rejects.toMatchObject({ code: 'rate_limited' });
  });
});
