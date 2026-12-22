import { normalizeIP } from '@fastify/rate-limit';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { ApiHttpError } from '../../errors';

/** Limite de pedidos: máximo por janela de tempo (ms). */
export interface RateLimit {
  readonly max: number;
  readonly timeWindow: number;
}

const MINUTE_MS = 60_000;

/**
 * Limites da autenticação. Contam-se em memória, por processo: a produção tem uma só instância
 * da API (P22). Com várias, é preciso um armazenamento partilhado.
 *
 * - `*PerIp`: folgados, porque um clube ou uma escola partilham um endereço. No login só contam as
 *   tentativas falhadas.
 * - `loginPerIpAndEmail`: trava quem insiste numa conta.
 * - `loginPerEmail`: trava um ataque distribuído a uma conta. É mais alto do que
 *   `loginPerIpAndEmail` permite numa hora, para que um só endereço não consiga bloquear a conta de outra pessoa.
 */
export const AUTH_RATE_LIMITS = {
  registerPerIp: { max: 40, timeWindow: 60 * MINUTE_MS },
  loginPerIp: { max: 60, timeWindow: 15 * MINUTE_MS },
  loginPerIpAndEmail: { max: 10, timeWindow: 15 * MINUTE_MS },
  loginPerEmail: { max: 100, timeWindow: 60 * MINUTE_MS },
} as const satisfies Record<string, RateLimit>;

/** Limitador de um pedido. */
export interface Limiter {
  /** Conta o pedido; lança `rate_limited` (429, com `Retry-After`) se exceder o limite. */
  consume(request: FastifyRequest): Promise<void>;
  /** Devolve a contagem de um pedido que afinal não conta (por exemplo, um login com sucesso). */
  refund(request: FastifyRequest): Promise<void>;
}

/** Endereço do cliente; em IPv6 conta a rede /64, que costuma pertencer a um só cliente. */
export function clientKey(request: FastifyRequest): string {
  return normalizeIP(request.ip);
}

/** Cria um limitador. Requer o plugin `@fastify/rate-limit` registado na instância. */
export function createLimiter(
  app: FastifyInstance,
  name: keyof typeof AUTH_RATE_LIMITS,
  key: (request: FastifyRequest) => string,
): Limiter {
  const check = app.createRateLimit({
    ...AUTH_RATE_LIMITS[name],
    keyGenerator: (request) => `${name}:${key(request)}`,
  });
  return {
    async consume(request) {
      const result = await check(request);
      if (!result.isAllowed && result.isExceeded) {
        throw new ApiHttpError('rate_limited', 'Too many attempts. Try again later.', undefined, {
          'Retry-After': String(Math.max(1, result.ttlInSeconds)),
        });
      }
    },
    async refund(request) {
      await check(request, { refund: true });
    },
  };
}
