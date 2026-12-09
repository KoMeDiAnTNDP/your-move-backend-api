import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.ts';
import { ILLEGAL_MOVE } from '../src/modules/matches/matches.error-codes.ts';

describe('MatchesController (e2e)', () => {
  let app: INestApplication | undefined;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  const api = () => {
    if (!app) {
      throw new Error('Expected the test application to be initialized');
    }

    return request(app.getHttpServer());
  };

  const createPlayer = async (username: string) => {
    const { body: tokens } = await api()
      .post('/auth/sign-up')
      .send({
        username,
        password: 'Test-password-123!',
      })
      .expect(201);

    const accessToken: string = tokens.accessToken;
    expect(accessToken).toEqual(expect.any(String));
    expect(accessToken).not.toBe('');

    const { body: profile } = await api()
      .get('/user/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const id: string = profile.id;
    expect(id).toEqual(expect.any(String));

    return { id, accessToken };
  };

  const createMatch = async () => {
    const white = await createPlayer('white_player');
    const black = await createPlayer('black_player');

    const { body: match } = await api()
      .post('/matches/create')
      .set('Authorization', `Bearer ${white.accessToken}`)
      .send({
        whitePlayerId: white.id,
        blackPlayerId: black.id,
      })
      .expect(201);

    return { match, white, black };
  };

  const moveAs = (
    player: { accessToken: string },
    matchId: string,
    version: number,
    from: string,
    to: string,
  ) =>
    api()
      .post('/matches/move')
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        matchId,
        move: { from, to },
        version,
      });

  it('creates an active match with version zero', async () => {
    const { match, white, black } = await createMatch();

    expect(match).toMatchObject({
      id: expect.any(String),
      whitePlayerId: white.id,
      blackPlayerId: black.id,
      status: 'active',
      version: 0,
      state: { turn: 'w' },
    });
  });

  it('accepts a legal move and returns the updated match', async () => {
    const { match, white } = await createMatch();

    const response = await moveAs(
      white,
      match.id,
      match.version,
      'e2',
      'e4',
    ).expect(201);

    expect(response.body).toMatchObject({
      id: match.id,
      version: 1,
      state: { turn: 'b' },
    });
    expect(response.body.fen).not.toBe(match.fen);
  });

  it('returns ILLEGAL_MOVE when White tries to move a black piece', async () => {
    const { match, white } = await createMatch();

    const response = await moveAs(
      white,
      match.id,
      match.version,
      'e7',
      'e5',
    ).expect(400);

    expect(response.body).toMatchObject({
      code: ILLEGAL_MOVE,
    });
  });

  it('returns a conflict for a move with a stale version', async () => {
    const { match, white, black } = await createMatch();

    await moveAs(white, match.id, match.version, 'e2', 'e4').expect(201);

    await moveAs(black, match.id, match.version, 'e7', 'e5').expect(409);
  });

  it('rejects match creation without an access token', async () => {
    const white = await createPlayer('white_player');
    const black = await createPlayer('black_player');

    await api()
      .post('/matches/create')
      .send({
        whitePlayerId: white.id,
        blackPlayerId: black.id,
      })
      .expect(401);
  });
});
