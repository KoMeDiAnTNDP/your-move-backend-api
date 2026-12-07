import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { InMemoryMatchRepository } from '@matches/infrastructure/persistence/in-memory-match.repository.ts';
import { ILLEGAL_MOVE } from '@matches/matches.error-codes.ts';
import { MatchesService } from '@matches/matches.service.ts';

describe('MatchesService', () => {
  const setup = () => {
    const matchesRepository = new InMemoryMatchRepository();
    const service = new MatchesService(matchesRepository);
    const match = service.createMatch('white-player-id', 'black-player-id');

    return { match, service, matchesRepository };
  };

  it('creates and saves a match with version zero', () => {
    const { match, matchesRepository } = setup();

    expect(match.version).toBe(0);
    expect(matchesRepository.find(match.id)).toEqual(match);
  });

  it('saves the new position and increments the version after a legal move', () => {
    const { match, service, matchesRepository } = setup();
    const initFen = match.fen;

    const updatedMatch = service.makeMove(
      match.id,
      { from: 'e2', to: 'e4' },
      match.version,
    );

    expect(updatedMatch.version).toBe(1);
    expect(updatedMatch.fen).not.toBe(initFen);
    expect(matchesRepository.find(match.id)).toEqual(updatedMatch);
  });

  it('rejects a move with a stale version without changing the saved match', () => {
    const { match, service, matchesRepository } = setup();
    const staleVersion = match.version;

    const updatedMatch = service.makeMove(
      match.id,
      { from: 'e2', to: 'e4' },
      staleVersion,
    );
    const staleMatch = updatedMatch;

    expect(() =>
      service.makeMove(match.id, { from: 'e7', to: 'e5' }, staleVersion),
    ).toThrow(ConflictException);

    expect(matchesRepository.find(match.id)).toEqual(staleMatch);
  });

  it('rejects an illegal move with ILLEGAL_MOVE and preserves the saved state', () => {
    const { match, service, matchesRepository } = setup();

    const updatedMatch = service.makeMove(
      match.id,
      { from: 'e2', to: 'e4' },
      match.version,
    );
    const staleMatch = updatedMatch;
    let throwError: unknown;

    try {
      const newMatch = service.makeMove(updatedMatch.id, {from: 'a1', to: 'a2'}, updatedMatch.version)
    } catch (error) {
      throwError = error
    }

    expect(throwError).toBeInstanceOf(BadRequestException);

    if (throwError instanceof BadRequestException) {
      expect(throwError.getResponse()).toMatchObject({
        code: ILLEGAL_MOVE
      })
    }

    expect(matchesRepository.find(match.id)).toEqual(staleMatch);
  });
});
