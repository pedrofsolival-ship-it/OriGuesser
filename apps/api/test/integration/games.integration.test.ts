import { describe, expect, it } from 'vitest';
import {
  ApiErrorBodySchema,
  ChallengeListResponseSchema,
  GameSchema,
  haversineMeters,
  RoundResultSchema,
  RoundSchema,
  type LatLng,
} from '@origuesser/shared';
import { eq, sql } from 'drizzle-orm';
import { buildApp, type App } from '../../src/app';
import { challenges, gameRounds, games, photos, sessions } from '../../src/db/schema';
import type { ObjectStorage } from '../../src/infra/storage';
import { hashPassword } from '../../src/modules/auth/password';
import { CLEANUP_BATCH_SIZE } from '../../src/modules/auth/sessions';
import { GAME_RATE_LIMITS } from '../../src/modules/games';
import { createRecordingMailer, createTestConfig } from '../../src/testing';
import { createChallenge, userFactory, useTestDatabase } from '../support';
import { afterEach, beforeEach } from 'vitest';

const ORIGIN = createTestConfig().appOrigin;
const COOKIE = '__Host-og_session';
const NOWHERE = '00000000-0000-4000-8000-000000000000';

type Response = Awaited<ReturnType<App['inject']>>;

/** Armazenamento em memória: qualquer chave existe e o conteúdo não a revela. */
function createFakeStorage() {
  const requested: string[] = [];
  const state = { contentType: 'image/jpeg', failing: false };
  const storage: ObjectStorage = {
    get(key) {
      if (state.failing) return Promise.reject(new Error('storage down'));
      requested.push(key);
      const body = new Blob(['image']).stream();
      return Promise.resolve({ body, contentType: state.contentType, size: 5 });
    },
    put: () => Promise.resolve(),
    delete: () => Promise.resolve(),
  };
  return { storage, requested, state };
}

function expectError(response: Response, status: number, code: string): void {
  expect(response.statusCode).toBe(status);
  expect(ApiErrorBodySchema.parse(response.json()).error.code).toBe(code);
}

describe('playing against the server (JOG-03, JOG-04, JOG-05)', () => {
  const getDatabase = useTestDatabase();
  const orm = () => getDatabase().database.orm;
  let app: App;
  let fake: ReturnType<typeof createFakeStorage>;

  beforeEach(async () => {
    fake = createFakeStorage();
    app = await buildApp({
      config: createTestConfig({ databaseUrl: getDatabase().url }),
      mailer: createRecordingMailer(),
      storage: fake.storage,
    });
  });
  afterEach(() => app.close());

  /** Quem joga: guarda o cookie e todas as respostas recebidas. */
  function createPlayer(token?: string) {
    const responses: Response[] = [];
    let cookie = token;
    const request = async (method: 'GET' | 'POST', path: string, payload?: object) => {
      const response = await app.inject({
        method,
        url: `/api${path}`,
        headers: method === 'POST' ? { origin: ORIGIN } : {},
        ...(payload === undefined ? {} : { payload }),
        ...(cookie === undefined ? {} : { cookies: { [COOKIE]: cookie } }),
      });
      const set = response.cookies.find(({ name }) => name === COOKIE);
      if (set !== undefined) cookie = set.value;
      responses.push(response);
      return response;
    };
    return {
      responses,
      get: (path: string) => request('GET', path),
      post: (path: string, payload?: object) => request('POST', path, payload),
      start: (game: string, round: number) =>
        request('POST', `/games/${game}/rounds/${String(round)}/start`),
      photo: (game: string, round: number) =>
        request('GET', `/games/${game}/rounds/${String(round)}/photo`),
      guess: (game: string, round: number, position: LatLng | null) =>
        request('POST', `/games/${game}/rounds/${String(round)}/guess`, { position }),
    };
  }

  async function guestPlayer() {
    const player = createPlayer();
    expect((await player.post('/auth/guest')).statusCode).toBe(204);
    return player;
  }

  async function startedGame(overrides: Partial<typeof challenges.$inferInsert> = {}) {
    const created = await createChallenge(getDatabase(), overrides);
    const player = await guestPlayer();
    const response = await player.post('/games', { challengeId: created.challenge.id });
    expect(response.statusCode).toBe(201);
    return { ...created, player, game: GameSchema.parse(response.json()) };
  }

  /** Local correto de uma ronda, lido diretamente da base de dados. */
  async function targetOf(gameId: string, round: number): Promise<LatLng> {
    const rows = await orm()
      .select({ number: gameRounds.number, position: photos.position })
      .from(gameRounds)
      .innerJoin(photos, eq(photos.id, gameRounds.photoId))
      .where(eq(gameRounds.gameId, gameId));
    const row = rows.find(({ number }) => number === round);
    if (row === undefined) throw new Error('missing round');
    return row.position;
  }

  /** Recua o início de uma ronda, como se tivesse passado este tempo. */
  async function rewind(gameId: string, seconds: number) {
    await orm()
      .update(gameRounds)
      .set({ startedAt: sql`${gameRounds.startedAt} - make_interval(secs => ${seconds})` })
      .where(eq(gameRounds.gameId, gameId));
  }

  describe('challenges', () => {
    it('lists only public challenges that can be played', async () => {
      const playable = await createChallenge(getDatabase(), { title: 'Playable' });
      const hidden = await createChallenge(getDatabase(), { visibility: 'private' });
      const incomplete = await createChallenge(getDatabase(), { roundCount: 3 }, 2);
      const response = await createPlayer().get('/challenges');
      expect(response.statusCode).toBe(200);
      const listed = ChallengeListResponseSchema.parse(response.json()).challenges;
      expect(listed).toContainEqual({
        id: playable.challenge.id,
        title: 'Playable',
        description: null,
        roundCount: 2,
        timeLimitSeconds: null,
      });

      const player = await guestPlayer();
      for (const { challenge } of [hidden, incomplete]) {
        expect(listed.map(({ id }) => id)).not.toContain(challenge.id);
        const start = await player.post('/games', { challengeId: challenge.id });
        expectError(start, 404, 'not_found');
      }
    });

    it('stops offering a challenge when one of its photos is rejected', async () => {
      const { challenge, photos: created } = await createChallenge(getDatabase());
      await orm()
        .update(photos)
        .set({ status: 'rejected' })
        .where(eq(photos.id, created[0]?.id ?? ''));
      const player = await guestPlayer();
      const start = await player.post('/games', { challengeId: challenge.id });
      expectError(start, 404, 'not_found');
    });
  });

  describe('guest sessions', () => {
    it('requires a session, and creates one without personal data for 24 hours', async () => {
      const { challenge } = await createChallenge(getDatabase());
      const player = createPlayer();
      expectError(await player.post('/games', { challengeId: challenge.id }), 401, 'unauthorized');

      const guest = await player.post('/auth/guest');
      expect(guest.cookies).toHaveLength(1);
      expect(guest.cookies[0]).toMatchObject({ httpOnly: true, secure: true, maxAge: 86_400 });
      expect((await player.post('/games', { challengeId: challenge.id })).statusCode).toBe(201);

      // Repetir não substitui a sessão, que guarda as partidas.
      expect((await player.post('/auth/guest')).cookies).toEqual([]);
      expectError(await player.get('/auth/me'), 401, 'unauthorized');
    });

    it('deletes expired sessions with their games', async () => {
      const { game, player } = await startedGame();
      const [row] = await orm().select().from(games).where(eq(games.id, game.id));
      const sessionId = row?.guestSessionId ?? '';
      await orm()
        .update(sessions)
        .set({
          createdAt: sql`now() - interval '2 days'`,
          expiresAt: sql`now() - interval '1 day'`,
        })
        .where(eq(sessions.id, sessionId));
      expectError(await player.get(`/games/${game.id}`), 401, 'unauthorized');

      await guestPlayer();
      await expect.poll(() => orm().select().from(games).where(eq(games.id, game.id))).toEqual([]);
    });

    it('deletes many expired games in batches, with several guests arriving at once', async () => {
      const { game, challenge } = await startedGame();
      const [row] = await orm().select().from(games).where(eq(games.id, game.id));
      const sessionId = row?.guestSessionId ?? '';
      await orm().execute(sql`
        insert into games (challenge_id, guest_session_id, scoring_config_id)
        select ${challenge.id}, ${sessionId}, ${challenge.scoringConfigId}
        from generate_series(1, ${CLEANUP_BATCH_SIZE * 2 + 1}::int)`);
      await orm()
        .update(sessions)
        .set({
          createdAt: sql`now() - interval '2 days'`,
          expiresAt: sql`now() - interval '1 day'`,
        })
        .where(eq(sessions.id, sessionId));

      await Promise.all(Array.from({ length: 12 }, () => guestPlayer()));
      expect((await createPlayer().get('/challenges')).statusCode).toBe(200);
      await expect
        .poll(() => orm().select().from(sessions).where(eq(sessions.id, sessionId)))
        .toEqual([]);
      expect(await orm().select().from(games).where(eq(games.guestSessionId, sessionId))).toEqual(
        [],
      );
    });

    it('keeps the games of an account under the account', async () => {
      const password = 'mapa bússola baliza';
      const user = await userFactory.create(getDatabase(), {
        passwordHash: await hashPassword(password),
        emailVerifiedAt: new Date(),
      });
      const { challenge } = await createChallenge(getDatabase());
      const player = createPlayer();
      await player.post('/auth/login', { email: user.email, password });
      const response = await player.post('/games', { challengeId: challenge.id });
      const [row] = await orm()
        .select()
        .from(games)
        .where(eq(games.id, GameSchema.parse(response.json()).id));
      expect(row).toMatchObject({ userId: user.id, guestSessionId: null });
    });
  });

  it('plays a whole game, with the time, the distance and the points of the server', async () => {
    const { player, game, map, challenge } = await startedGame();
    expect(game).toMatchObject({
      challenge: { id: challenge.id, roundCount: 2 },
      results: [],
      totalPoints: 0,
      finished: false,
    });
    expect(game.map.corners[3].lat).toBeCloseTo(38, 6);
    const image = await player.get(game.map.imagePath);
    expect(image.statusCode).toBe(200);
    expect(fake.requested).toEqual([map.imageKey]);

    const first = RoundSchema.parse((await player.start(game.id, 1)).json());
    expect(first.elapsedSeconds).toBeLessThan(5);
    const photo = await player.get(first.photoPath);
    expect(photo.body).toBe('image');
    expect(photo.headers['content-type']).toBe('image/jpeg');
    await rewind(game.id, 60);

    const exact = await targetOf(game.id, 1);
    const hit = RoundResultSchema.parse((await player.guess(game.id, 1, exact)).json());
    expect(hit).toMatchObject({ round: 1, guess: exact, target: exact, points: 5000 });
    expect(hit.distanceMeters).toBeCloseTo(0, 6);
    expect(hit.elapsedSeconds).toBeGreaterThanOrEqual(60);
    expect(hit.elapsedSeconds).toBeLessThan(70);

    await player.start(game.id, 2);
    const target = await targetOf(game.id, 2);
    const position = { lat: target.lat + 0.00045, lng: target.lng };
    const near = RoundResultSchema.parse((await player.guess(game.id, 2, position)).json());
    expect(near.distanceMeters).toBeCloseTo(haversineMeters(position, target), 6);
    // Cerca de 50 m: metade dos pontos.
    expect(near.points).toBeGreaterThan(2400);
    expect(near.points).toBeLessThan(2600);

    const summary = GameSchema.parse((await player.get(`/games/${game.id}`)).json());
    expect(summary.finished).toBe(true);
    expect(summary.totalPoints).toBe(hit.points + near.points);
    expect(summary.results.map(({ round }) => round)).toEqual([1, 2]);
    expect(summary.results[1]?.points).toBe(near.points);
    expect(summary.results[1]?.elapsedSeconds).toBeCloseTo(near.elapsedSeconds, 3);
  });

  it('draws different photos in each round and varies the order between games', async () => {
    const { challenge } = await createChallenge(getDatabase(), { roundCount: 3 }, 6);
    const orders = new Set<string>();
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const player = await guestPlayer();
      const response = await player.post('/games', { challengeId: challenge.id });
      const { id } = GameSchema.parse(response.json());
      const rounds = await orm()
        .select()
        .from(gameRounds)
        .where(eq(gameRounds.gameId, id))
        .orderBy(gameRounds.number);
      expect(new Set(rounds.map(({ photoId }) => photoId)).size).toBe(3);
      orders.add(rounds.map(({ photoId }) => photoId).join());
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  describe('round order and clock', () => {
    it('refuses to skip a round, to guess before the start and to replay a round', async () => {
      const { player, game } = await startedGame();
      const position = { lat: 38, lng: -40 };
      expectError(await player.guess(game.id, 1, position), 409, 'conflict');
      expectError(await player.start(game.id, 2), 409, 'conflict');
      await player.start(game.id, 1);
      expectError(await player.start(game.id, 2), 409, 'conflict');

      expect((await player.guess(game.id, 1, position)).statusCode).toBe(200);
      expectError(await player.guess(game.id, 1, position), 409, 'conflict');
      expectError(await player.start(game.id, 1), 409, 'conflict');
      expect((await player.start(game.id, 2)).statusCode).toBe(200);
      expectError(await player.start(game.id, 3), 404, 'not_found');
      expectError(await player.start(game.id, 99), 404, 'not_found');
    });

    it('does not restart the clock when the round is requested again', async () => {
      const { player, game } = await startedGame();
      await player.start(game.id, 1);
      await rewind(game.id, 30);
      const again = RoundSchema.parse((await player.start(game.id, 1)).json());
      expect(again.elapsedSeconds).toBeGreaterThanOrEqual(30);
    });

    it('accepts a guess within the network tolerance, with the time cut at the limit', async () => {
      const { player, game } = await startedGame({ timeLimitSeconds: 60 });
      expect(game.challenge.timeLimitSeconds).toBe(60);
      await player.start(game.id, 1);
      await rewind(game.id, 60.5);
      const position = await targetOf(game.id, 1);
      const result = RoundResultSchema.parse((await player.guess(game.id, 1, position)).json());
      expect(result).toMatchObject({ points: 5000, elapsedSeconds: 60 });
    });

    it('ends the round without points when the guess is late or missing', async () => {
      const { player, game } = await startedGame({ timeLimitSeconds: 60 });
      await player.start(game.id, 1);
      await rewind(game.id, 63);
      const target = await targetOf(game.id, 1);
      const late = RoundResultSchema.parse((await player.guess(game.id, 1, target)).json());
      const nothing = { guess: null, distanceMeters: null, points: 0 };
      expect(late).toMatchObject({ ...nothing, target, elapsedSeconds: 60 });

      await player.start(game.id, 2);
      const missing = await player.guess(game.id, 2, null);
      expect(RoundResultSchema.parse(missing.json())).toMatchObject(nothing);
      const summary = GameSchema.parse((await player.get(`/games/${game.id}`)).json());
      expect(summary).toMatchObject({ finished: true, totalPoints: 0 });
    });

    it('keeps the rules with which the game started', async () => {
      const { player, game, challenge } = await startedGame({ timeLimitSeconds: 60 });
      await orm()
        .update(challenges)
        .set({ timeLimitSeconds: 5, roundCount: 1 })
        .where(eq(challenges.id, challenge.id));
      const current = GameSchema.parse((await player.get(`/games/${game.id}`)).json());
      expect(current.challenge).toMatchObject({ timeLimitSeconds: 60, roundCount: 2 });
    });
  });

  describe('concurrent requests', () => {
    it('accepts exactly one of several simultaneous guesses', async () => {
      const { player, game } = await startedGame();
      await player.start(game.id, 1);
      const responses = await Promise.all(
        Array.from({ length: 10 }, (_, index) =>
          player.guess(game.id, 1, { lat: 38 + index / 1000, lng: -40 }),
        ),
      );
      expect(responses.map(({ statusCode }) => statusCode).sort()).toEqual([
        200,
        ...Array.from({ length: 9 }, () => 409),
      ]);
    });

    it('starts the clock once for simultaneous starts and never fails with a guess in between', async () => {
      const { player, game } = await startedGame();
      const responses = await Promise.all([
        ...Array.from({ length: 5 }, () => player.start(game.id, 1)),
        ...Array.from({ length: 5 }, () => player.guess(game.id, 1, { lat: 38, lng: -40 })),
      ]);
      for (const { statusCode } of responses) expect([200, 409]).toContain(statusCode);
      const guessed = responses.slice(5).filter(({ statusCode }) => statusCode === 200);
      expect(guessed.length).toBeLessThanOrEqual(1);
    });
  });

  describe('protection against cheating', () => {
    it('reveals nothing about the place in any response before the guess', async () => {
      const { player, game, photos: created } = await startedGame();
      await player.get('/challenges');
      await player.start(game.id, 1);
      await player.photo(game.id, 1);
      await player.start(game.id, 2);
      await player.photo(game.id, 2);
      await player.get(`/games/${game.id}`);
      await player.guess(game.id, 2, { lat: 38, lng: -40 });

      const secrets = created.flatMap(({ id, position, headingDegrees }) => [
        id,
        String(position.lat),
        String(headingDegrees),
      ]);
      for (const response of player.responses) {
        const everything = JSON.stringify(response.headers) + response.body;
        for (const secret of [...secrets, 'secret-photo', 'target', 'photoId']) {
          expect(everything).not.toContain(secret);
        }
      }
    });

    it('serves the photo of a round only after it starts and only to its player', async () => {
      const { player, game } = await startedGame();
      expectError(await player.photo(game.id, 1), 404, 'not_found');
      await player.start(game.id, 1);
      const photo = await player.photo(game.id, 1);
      expect(photo.statusCode).toBe(200);
      expect(photo.headers).toMatchObject({
        'cache-control': 'private, max-age=3600',
        'x-content-type-options': 'nosniff',
      });
      expect(photo.headers).not.toHaveProperty('etag');
      expect(photo.headers).not.toHaveProperty('last-modified');
      expectError(await player.photo(game.id, 2), 404, 'not_found');

      expectError(await createPlayer().photo(game.id, 1), 401, 'unauthorized');
      const other = await guestPlayer();
      const position = { lat: 38, lng: -40 };
      expectError(await other.photo(game.id, 1), 404, 'not_found');
      expectError(await other.get(`/games/${game.id}`), 404, 'not_found');
      expectError(await other.get(`/games/${game.id}/map`), 404, 'not_found');
      expectError(await other.start(game.id, 1), 404, 'not_found');
      expectError(await other.guess(game.id, 1, position), 404, 'not_found');
      expect((await player.guess(game.id, 1, position)).statusCode).toBe(200);
    });

    it('stops serving a photo that is rejected during the game', async () => {
      const { player, game, map } = await startedGame();
      await player.start(game.id, 1);
      await orm().update(photos).set({ status: 'rejected' }).where(eq(photos.mapId, map.id));
      expectError(await player.photo(game.id, 1), 404, 'not_found');
    });

    it('limits the games started by the same player, without affecting others', async () => {
      const { player, challenge } = await startedGame();
      const start = () => player.post('/games', { challengeId: challenge.id });
      for (let index = 1; index < GAME_RATE_LIMITS.gamesPerPlayer.max; index += 1) {
        expect((await start()).statusCode).toBe(201);
      }
      const refused = await start();
      expectError(refused, 429, 'rate_limited');
      expect(Number(refused.headers['retry-after'])).toBeGreaterThan(0);
      const other = await guestPlayer();
      expect((await other.post('/games', { challengeId: challenge.id })).statusCode).toBe(201);
    });
  });

  it('answers in the common format when the storage fails or holds something else', async () => {
    const { player, game } = await startedGame();
    fake.state.failing = true;
    expectError(await player.get(`/games/${game.id}/map`), 503, 'service_unavailable');
    fake.state.failing = false;
    fake.state.contentType = 'text/html';
    expectError(await player.get(`/games/${game.id}/map`), 500, 'internal_error');
  });

  it('offers only guest sessions when accounts are disabled', async () => {
    await app.close();
    app = await buildApp({
      config: createTestConfig({
        databaseUrl: getDatabase().url,
        accountsEnabled: false,
        smtpUrl: undefined,
        mailFrom: undefined,
      }),
      storage: fake.storage,
    });
    const player = createPlayer();
    const credentials = { email: 'ana@example.test', password: 'mapa bússola baliza' };
    for (const path of ['register', 'login', 'password-reset/request']) {
      expectError(await player.post(`/auth/${path}`, credentials), 404, 'not_found');
    }
    expect((await player.post('/auth/guest')).statusCode).toBe(204);
    expect((await player.post('/auth/logout')).statusCode).toBe(204);
  });

  it('rejects invalid requests and unknown games', async () => {
    const { player, game } = await startedGame();
    await player.start(game.id, 1);
    expectError(await player.post('/games', { challengeId: 'demo' }), 400, 'validation_error');
    expectError(await player.post('/games', { challengeId: NOWHERE }), 404, 'not_found');
    expectError(await player.get(`/games/${NOWHERE}`), 404, 'not_found');
    const url = `/games/${game.id}/rounds/1/guess`;
    for (const body of [{}, { position: { lat: 91, lng: 0 } }, { position: null, points: 5000 }]) {
      expectError(await player.post(url, body), 400, 'validation_error');
    }
  });
});
