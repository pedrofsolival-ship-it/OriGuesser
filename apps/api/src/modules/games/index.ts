import { Readable } from 'node:stream';
import rateLimit from '@fastify/rate-limit';
import type { FastifyReply, FastifyRequest } from 'fastify';
import {
  ApiErrorBodySchema,
  GameParamsSchema,
  GameSchema,
  GuessRequestSchema,
  RoundNumberSchema,
  RoundParamsSchema,
  RoundResultSchema,
  RoundSchema,
  StartGameRequestSchema,
  type Round,
} from '@origuesser/shared';
import { ApiHttpError } from '../../errors';
import type { ApiModule } from '..';
import {
  clientKey,
  consumeAll,
  createCustomLimiter,
  networkKey,
  type RateLimit,
} from '../auth/rate-limits';
import { createSessionManager, type Player } from '../auth/sessions';
import { createGameService } from './game-service';

/** Limites de partidas iniciadas (JOG-04). Os do endereço e da rede (ver `AUTH_RATE_LIMITS`) são
 * folgados: um clube ou uma escola partilham um endereço. */
export const GAME_RATE_LIMITS = {
  gamesPerPlayer: { max: 10, timeWindow: 60_000 },
  gamesPerIp: { max: 300, timeWindow: 60_000 },
  gamesPerNetwork: { max: 3_000, timeWindow: 60_000 },
} as const satisfies Record<string, RateLimit>;

/** Tipos de imagem que se servem. Outro conteúdo no armazenamento nunca chega ao navegador como página. */
const IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

/** Número da ronda no caminho; um número impossível é o mesmo que uma ronda inexistente. */
function roundNumber(value: string): number {
  const parsed = RoundNumberSchema.safeParse(Number(value));
  if (!parsed.success) throw new ApiHttpError('not_found', 'Round not found.');
  return parsed.data;
}

/**
 * Partidas (JOG-03, JOG-04 e JOG-05). O servidor sorteia as fotografias, mede o tempo, a distância e os pontos.
 *
 * Contra a batota: antes de a ronda terminar, nenhuma resposta traz o local, o identificador da fotografia ou o nome do
 * ficheiro. As imagens pedem-se pelo número da ronda, só a quem joga a partida e só depois de a ronda começar, por isso o
 * endereço nada revela e não serve a mais ninguém.
 */
export const gamesModule: ApiModule = async (app, { db, config, storage }) => {
  await app.register(rateLimit, { global: false });
  const sessions = createSessionManager(db.orm, config);
  const service = createGameService(db.orm, config);

  const playerOf = async (request: FastifyRequest): Promise<Player> => {
    const player = await sessions.currentPlayer(request);
    if (player === undefined) throw new ApiHttpError('unauthorized', 'A session is required.');
    return player;
  };

  const sendImage = async (request: FastifyRequest, reply: FastifyReply, key: string) => {
    let image;
    try {
      image = await storage.get(key);
    } catch (error) {
      request.log.error({ err: error }, 'failed to read an image');
      throw new ApiHttpError('service_unavailable', 'The image is temporarily unavailable.');
    }
    if (!IMAGE_TYPES.includes(image.contentType)) {
      await image.body.cancel();
      throw new Error('Unexpected content type in the object storage.');
    }
    if (image.size !== undefined) void reply.header('content-length', image.size);
    // Os cabeçalhos do armazenamento (data, ETag) não seguem: identificariam a fotografia.
    return reply
      .header('cache-control', 'private, max-age=3600')
      .header('x-content-type-options', 'nosniff')
      .type(image.contentType)
      .send(Readable.fromWeb(image.body as Parameters<typeof Readable.fromWeb>[0]));
  };

  // As respostas são de quem joga: nenhum intermediário as pode guardar. As imagens têm a sua própria regra.
  app.addHook('onRequest', (_request, reply, done) => {
    void reply.header('cache-control', 'no-store');
    done();
  });

  const errors = {
    400: ApiErrorBodySchema,
    401: ApiErrorBodySchema,
    403: ApiErrorBodySchema,
    404: ApiErrorBodySchema,
    409: ApiErrorBodySchema,
    429: ApiErrorBodySchema,
  };
  const playerKeys = new WeakMap<FastifyRequest, string>();
  const createLimiters = [
    createCustomLimiter(
      app,
      'gamesPerPlayer',
      GAME_RATE_LIMITS.gamesPerPlayer,
      (request) => playerKeys.get(request) ?? '',
    ),
    createCustomLimiter(app, 'gamesPerIp', GAME_RATE_LIMITS.gamesPerIp, clientKey),
    createCustomLimiter(app, 'gamesPerNetwork', GAME_RATE_LIMITS.gamesPerNetwork, networkKey),
  ];

  app.post(
    '/games',
    {
      schema: {
        tags: ['games'],
        summary: 'Criar uma partida',
        body: StartGameRequestSchema,
        response: { 201: GameSchema, ...errors },
      },
    },
    async (request, reply) => {
      const player = await playerOf(request);
      playerKeys.set(request, 'userId' in player ? player.userId : player.guestSessionId);
      await consumeAll(createLimiters, request);
      void reply.status(201);
      return service.create(player, request.body.challengeId);
    },
  );

  app.get(
    '/games/:gameId',
    {
      schema: {
        tags: ['games'],
        summary: 'Estado da partida e, no fim, o seu resumo',
        params: GameParamsSchema,
        response: { 200: GameSchema, ...errors },
      },
    },
    async (request) => service.read(await playerOf(request), request.params.gameId),
  );

  app.get(
    '/games/:gameId/map',
    { schema: { tags: ['games'], summary: 'Imagem do mapa', params: GameParamsSchema } },
    async (request, reply) => {
      const key = await service.mapKey(await playerOf(request), request.params.gameId);
      return sendImage(request, reply, key);
    },
  );

  app.post(
    '/games/:gameId/rounds/:round/start',
    {
      schema: {
        tags: ['games'],
        summary: 'Iniciar uma ronda; repetir o pedido não reinicia o relógio',
        params: RoundParamsSchema,
        response: { 200: RoundSchema, ...errors },
      },
    },
    async (request) => {
      const { gameId } = request.params;
      const number = roundNumber(request.params.round);
      const elapsedSeconds = await service.startRound(await playerOf(request), gameId, number);
      return {
        number,
        photoPath: `/games/${gameId}/rounds/${String(number)}/photo`,
        elapsedSeconds,
      } satisfies Round;
    },
  );

  app.get(
    '/games/:gameId/rounds/:round/photo',
    {
      schema: {
        tags: ['games'],
        summary: 'Fotografia de uma ronda já iniciada',
        params: RoundParamsSchema,
      },
    },
    async (request, reply) => {
      const { gameId, round } = request.params;
      const player = await playerOf(request);
      const key = await service.photoKey(player, gameId, roundNumber(round));
      return sendImage(request, reply, key);
    },
  );

  app.post(
    '/games/:gameId/rounds/:round/guess',
    {
      schema: {
        tags: ['games'],
        summary: 'Terminar a ronda com um palpite, ou sem ele se o tempo acabou',
        params: RoundParamsSchema,
        body: GuessRequestSchema,
        response: { 200: RoundResultSchema, ...errors },
      },
    },
    async (request) => {
      const { gameId, round } = request.params;
      const player = await playerOf(request);
      return service.submitGuess(player, gameId, roundNumber(round), request.body.position);
    },
  );
};
