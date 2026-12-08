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

  const createMatch = () =>
    api()
      .post('/matches/create')
      .send({
        whitePlayerId: 'white-player-id',
        blackPlayerId: 'black-player-id',
      })
      .expect(201);

  it('creates an active match with version zero', async () => {
    const response = await createMatch();

    expect(response.body).toMatchObject({
      id: expect.any(String),
      whitePlayerId: 'white-player-id',
      blackPlayerId: 'black-player-id',
      status: 'active',
      version: 0,
      state: { turn: 'w' },
    });
  });

  it('accepts a legal move and returns the updated match', async () => {
    const { body: match } = await createMatch();

    const response = await api()
      .post('/matches/move')
      .send({
        matchId: match.id,
        move: { from: 'e2', to: 'e4' },
        version: match.version,
      })
      .expect(201);

    expect(response.body).toMatchObject({
      id: match.id,
      version: 1,
      state: { turn: 'b' },
    });
    expect(response.body.fen).not.toBe(match.fen);
  });

  it('returns ILLEGAL_MOVE when Black attempts to move on White’s turn', async () => {
    const { body: match } = await createMatch();

    const response = await api()
      .post('/matches/move')
      .send({
        matchId: match.id,
        move: { from: 'e7', to: 'e5' },
        version: match.version,
      })
      .expect(400);

    expect(response.body).toMatchObject({
      code: ILLEGAL_MOVE,
    });
  });

  it('returns a conflict for a move with a stale version', async () => {
    const { body: match } = await createMatch();

    await api()
      .post('/matches/move')
      .send({
        matchId: match.id,
        move: { from: 'e2', to: 'e4' },
        version: match.version,
      })
      .expect(201);

    await api()
      .post('/matches/move')
      .send({
        matchId: match.id,
        move: { from: 'e7', to: 'e5' },
        version: match.version,
      })
      .expect(409);
  });
});
