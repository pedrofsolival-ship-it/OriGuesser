import { normalizeIP, type CreateRateLimitOptions } from '@fastify/rate-limit';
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
 * «Endereço» é um IPv4 ou uma rede IPv6 /64 (um cliente). «Rede» é um IPv4 ou uma rede IPv6 /48, porque
 * um só cliente pode dispor de milhares de /64. Os limites por endereço são folgados: um clube ou uma escola
 * partilham um endereço.
 *
 * Só contam as tentativas de login falhadas:
 * - `loginPerNetworkAndEmail`: trava quem insiste numa conta.
 * - `loginPerIp` e `loginPerNetwork`: travam quem experimenta muitas contas.
 * - `loginPerEmail`: trava um ataque distribuído a uma conta. Uma só rede não o consegue esgotar (40 por
 *   hora), mas muitas redes sim, e nesse caso o dono também fica impedido de entrar com palavra-passe
 *   até uma hora. É um risco aceite: a alternativa seria não limitar esse ataque.
 *
 * Contam todas as tentativas, ou só os sucessos:
 * - `loginTotalPerIp`: limita o trabalho do argon2id que um endereço pode pedir.
 * - `loginSuccessPerEmail`: limita as sessões criadas. Só quem sabe a palavra-passe o consegue gastar.
 * - `mailPer*`: evita que se encha de mensagens a caixa de correio de alguém. Quem esgote de propósito o limite de
 *   outra pessoa impede-a de pedir mais e-mails até uma hora, mas os já enviados chegaram-lhe e as ligações
 *   funcionam: é um risco aceite, preferível a não limitar as mensagens.
 * - `tokenPer*`: pedidos de confirmação e de recuperação.
 * - `guestPer*`: sessões de convidado criadas.
 */
export const AUTH_RATE_LIMITS = {
  registerPerIp: { max: 40, timeWindow: 60 * MINUTE_MS },
  registerPerNetwork: { max: 400, timeWindow: 60 * MINUTE_MS },
  loginPerNetworkAndEmail: { max: 10, timeWindow: 15 * MINUTE_MS },
  loginPerIp: { max: 60, timeWindow: 15 * MINUTE_MS },
  loginPerNetwork: { max: 600, timeWindow: 15 * MINUTE_MS },
  loginPerEmail: { max: 100, timeWindow: 60 * MINUTE_MS },
  loginTotalPerIp: { max: 300, timeWindow: 15 * MINUTE_MS },
  mailPerNetworkAndEmail: { max: 5, timeWindow: 60 * MINUTE_MS },
  mailPerEmail: { max: 20, timeWindow: 60 * MINUTE_MS },
  tokenPerIp: { max: 60, timeWindow: 15 * MINUTE_MS },
  tokenPerNetwork: { max: 600, timeWindow: 15 * MINUTE_MS },
  loginSuccessPerEmail: { max: 30, timeWindow: 60 * MINUTE_MS },
  guestPerIp: { max: 300, timeWindow: 60 * MINUTE_MS },
  guestPerNetwork: { max: 3_000, timeWindow: 60 * MINUTE_MS },
} as const satisfies Record<string, RateLimit>;

/**
 * Número de chaves guardadas por limite. Quando se esgota, perde-se a contagem mais antiga; com um valor
 * baixo, bastaria usar muitas chaves novas para apagar um bloqueio.
 */
const MAX_TRACKED_KEYS = 100_000;

/** Limitador de um pedido. */
export interface Limiter {
  /** Conta o pedido; lança `rate_limited` (429, com `Retry-After`) se exceder o limite. */
  consume(request: FastifyRequest): Promise<void>;
  /** Lança como `consume` se o limite já estiver esgotado, mas não conta o pedido. */
  check(request: FastifyRequest): Promise<void>;
  /** Apaga a contagem. */
  clear(request: FastifyRequest): Promise<void>;
  /** Devolve a contagem de um pedido que afinal não conta (por exemplo, um login com sucesso). */
  refund(request: FastifyRequest): Promise<void>;
}

/** Endereço do cliente: IPv4 ou rede IPv6 /64. */
export function clientKey(request: FastifyRequest): string {
  return normalizeIP(request.ip, 64);
}

/** Rede do cliente: IPv4 ou rede IPv6 /48. */
export function networkKey(request: FastifyRequest): string {
  return normalizeIP(request.ip, 48);
}

/** Cria um limitador. Requer o plugin `@fastify/rate-limit` registado na instância. */
export function createLimiter(
  app: FastifyInstance,
  name: keyof typeof AUTH_RATE_LIMITS,
  key: (request: FastifyRequest) => string,
): Limiter {
  return createCustomLimiter(app, name, AUTH_RATE_LIMITS[name], key);
}

/** Como {@link createLimiter}, com um limite que não é da autenticação. */
export function createCustomLimiter(
  app: FastifyInstance,
  name: string,
  limit: RateLimit,
  key: (request: FastifyRequest) => string,
): Limiter {
  // `cache` funciona, mas falta nos tipos desta função. No registo do plugin não serve: os limitadores não a herdam.
  const options: CreateRateLimitOptions & { cache: number } = {
    ...limit,
    keyGenerator: (request) => `${name}:${key(request)}`,
    cache: MAX_TRACKED_KEYS,
  };
  const count = app.createRateLimit(options);
  const assertAllowed = (result: Awaited<ReturnType<typeof count>>): void => {
    if (!result.isAllowed && result.isExceeded) {
      throw new ApiHttpError('rate_limited', 'Too many attempts. Try again later.', undefined, {
        'Retry-After': String(Math.max(1, result.ttlInSeconds)),
      });
    }
  };
  return {
    async consume(request) {
      assertAllowed(await count(request));
    },
    async check(request) {
      assertAllowed(await count(request, { increment: false }));
    },
    async refund(request) {
      await count(request, { refund: true });
    },
    async clear(request) {
      // Cada `consume` soma um, mesmo acima do limite; `refund` nunca desce abaixo de zero.
      for (;;) {
        const result = await count(request, { refund: true });
        if (result.isAllowed || result.remaining === result.max) return;
      }
    },
  };
}

/**
 * Conta um pedido em vários limites. Se algum já estiver esgotado, recusa sem contar em nenhum: um pedido
 * recusado não gasta os limites que são de outras pessoas, nem cria chaves que expulsem as existentes.
 */
export async function consumeAll(
  limiters: readonly Limiter[],
  request: FastifyRequest,
): Promise<void> {
  for (const limiter of limiters) await limiter.check(request);
  for (const limiter of limiters) await limiter.consume(request);
}
