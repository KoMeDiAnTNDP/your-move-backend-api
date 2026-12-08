import { BadRequestException, ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';

import type {
  ChessMove,
  MatchWitchState,
} from '@matches/domain/match.types.ts';
import { InMemoryMatchRepository } from '@matches/infrastructure/persistence/in-memory-match.repository.ts';
import { ILLEGAL_MOVE } from '@matches/matches.error-codes.ts';
import { MatchesService } from '@matches/matches.service.ts';

const KNIGHT_CYCLE: readonly ChessMove[] = [
  { from: 'g1', to: 'f3' },
  { from: 'g8', to: 'f6' },
  { from: 'f3', to: 'g1' },
  { from: 'f6', to: 'g8' },
];

describe('MatchesService', () => {
  let matchesRepository: InMemoryMatchRepository;
  let service: MatchesService;
  let match: MatchWitchState;

  beforeEach(() => {
    matchesRepository = new InMemoryMatchRepository();
    service = new MatchesService(matchesRepository);
    match = service.createMatch('white-player-id', 'black-player-id');
  });

  const playKnightCycles = (cycles: number): MatchWitchState => {
    let currentMatch = match;

    for (let cycle = 0; cycle < cycles; cycle += 1) {
      for (const move of KNIGHT_CYCLE) {
        currentMatch = service.makeMove(
          currentMatch.id,
          move,
          currentMatch.version,
        );
      }
    }

    return currentMatch;
  };

  const snapshotMatch = () => {
    const savedMatch = matchesRepository.find(match.id);
    const history = matchesRepository.getMatchHistory(match.id);

    if (!savedMatch || !history) {
      throw new Error('Expected a saved match and its position history');
    }

    return {
      match: { ...savedMatch },
      history: [...history],
    };
  };

  it('creates an active match with version zero and saves the initial position', () => {
    const { state, ...expectedMatch } = match;

    expect(match.status).toBe('active');
    expect(match.version).toBe(0);
    expect(state).toMatchObject({
      turn: 'w',
      isCheck: false,
      isCheckmate: false,
      isDraw: false,
      canClaimDraw: false,
    });
    expect(matchesRepository.find(match.id)).toEqual(expectedMatch);
    expect(matchesRepository.getMatchHistory(match.id)).toEqual([match.fen]);
  });

  it('saves the new position and increments the version after a legal move', () => {
    const initialFen = match.fen;

    const updatedMatch = service.makeMove(
      match.id,
      { from: 'e2', to: 'e4' },
      match.version,
    );

    expect(updatedMatch.version).toBe(1);
    expect(updatedMatch.fen).not.toBe(initialFen);
    expect(updatedMatch.status).toBe('active');
    expect(updatedMatch.state.turn).toBe('b');
    expect(matchesRepository.find(match.id)).toMatchObject({
      fen: updatedMatch.fen,
      version: updatedMatch.version,
      status: updatedMatch.status,
    });
    expect(matchesRepository.getMatchHistory(match.id)).toEqual([
      initialFen,
      updatedMatch.fen,
    ]);
  });

  it('rejects a move with a stale version without changing the match or history', () => {
    const staleVersion = match.version;

    service.makeMove(match.id, { from: 'e2', to: 'e4' }, staleVersion);

    const before = snapshotMatch();

    expect(() =>
      service.makeMove(match.id, { from: 'e7', to: 'e5' }, staleVersion),
    ).toThrow(ConflictException);

    expect(snapshotMatch()).toEqual(before);
  });

  it('rejects an illegal move with ILLEGAL_MOVE without changing the match or history', () => {
    const updatedMatch = service.makeMove(
      match.id,
      { from: 'e2', to: 'e4' },
      match.version,
    );

    const before = snapshotMatch();
    let thrownError: unknown;

    try {
      service.makeMove(
        updatedMatch.id,
        { from: 'a8', to: 'a7' },
        updatedMatch.version,
      );
    } catch (error) {
      thrownError = error;
    }

    expect(thrownError).toBeInstanceOf(BadRequestException);

    if (thrownError instanceof BadRequestException) {
      expect(thrownError.getResponse()).toMatchObject({
        code: ILLEGAL_MOVE,
      });
    }

    expect(snapshotMatch()).toEqual(before);
  });

  it.each([
    { cycles: 1, status: 'active', isDraw: false, canClaimDraw: false },
    { cycles: 2, status: 'active', isDraw: false, canClaimDraw: true },
    { cycles: 3, status: 'active', isDraw: false, canClaimDraw: true },
    { cycles: 4, status: 'finished', isDraw: true, canClaimDraw: false },
  ])(
    'evaluates repetition after $cycles knight cycles',
    ({ cycles, status, isDraw, canClaimDraw }) => {
      const updatedMatch = playKnightCycles(cycles);
      const expectedVersion = cycles * KNIGHT_CYCLE.length;
      const saved = snapshotMatch();

      expect(updatedMatch).toMatchObject({
        status,
        version: expectedVersion,
        state: { isDraw, canClaimDraw, isCheckmate: false },
      });
      expect(saved.history).toHaveLength(expectedVersion + 1);
      expect(saved.history[expectedVersion]).toBe(updatedMatch.fen);
      expect(saved.match).toMatchObject({
        status,
        version: expectedVersion,
        fen: updatedMatch.fen,
      });
    },
  );

  it('rejects a legal move after an automatic draw without changing the match or history', () => {
    const finishedMatch = playKnightCycles(4);
    const before = snapshotMatch();

    expect(finishedMatch.status).toBe('finished');

    expect(() =>
      service.makeMove(
        finishedMatch.id,
        { from: 'g1', to: 'f3' },
        finishedMatch.version,
      ),
    ).toThrow(ConflictException);

    expect(snapshotMatch()).toEqual(before);
  });
});
