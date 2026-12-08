import { describe, expect, it } from 'vitest';

import type { Match } from '@matches/domain/match.types.ts';

import { InMemoryMatchRepository } from './in-memory-match.repository.ts';

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FEN_AFTER_E4 =
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

function makeMatch(id = 'match-1'): Match {
  return {
    id,
    whitePlayerId: 'white-player',
    blackPlayerId: 'black-player',
    status: 'active',
    fen: INITIAL_FEN,
    version: 0,
  };
}

describe('InMemoryMatchRepository', () => {
  it('returns undefined for an unknown match and its history', () => {
    const repository = new InMemoryMatchRepository();

    expect(repository.find('missing-match')).toBeUndefined();
    expect(repository.getMatchHistory('missing-match')).toBeUndefined();
  });

  it('saves and retrieves a match by id', () => {
    const repository = new InMemoryMatchRepository();
    const match = makeMatch();

    repository.save(match);

    expect(repository.find(match.id)).toEqual(match);
  });

  it('replaces the saved match without changing its position history', () => {
    const repository = new InMemoryMatchRepository();
    const match = makeMatch();
    const updated = { ...match, fen: FEN_AFTER_E4, version: 1 };

    repository.save(match);
    repository.appendPosition(match.id, match.fen);
    repository.save(updated);
    repository.save(updated);

    expect(repository.find(match.id)).toEqual(updated);
    expect(repository.getMatchHistory(match.id)).toEqual([INITIAL_FEN]);
  });

  it('appends positions in the order they were recorded', () => {
    const repository = new InMemoryMatchRepository();
    const match = makeMatch();
    const updated = { ...match, fen: FEN_AFTER_E4, version: 1 };

    repository.appendPosition(match.id, match.fen);
    repository.appendPosition(updated.id, updated.fen);

    expect(repository.getMatchHistory(match.id)).toEqual([
      INITIAL_FEN,
      FEN_AFTER_E4,
    ]);
  });

  it('keeps position histories separate for different matches', () => {
    const repository = new InMemoryMatchRepository();
    const first = makeMatch('match-1');
    const second = makeMatch('match-2');

    repository.appendPosition(first.id, first.fen);
    repository.appendPosition(second.id, second.fen);
    repository.appendPosition(first.id, FEN_AFTER_E4);

    expect(repository.getMatchHistory(first.id)).toEqual([
      INITIAL_FEN,
      FEN_AFTER_E4,
    ]);
    expect(repository.getMatchHistory(second.id)).toEqual([INITIAL_FEN]);
  });

  it('appends positions in order and leaves history unchanged on save', () => {
    const repository = new InMemoryMatchRepository();
    const match = makeMatch();
    const updated = { ...match, fen: FEN_AFTER_E4, version: 1 };

    repository.save(match);
    expect(repository.getMatchHistory(match.id)).toBeUndefined();

    repository.appendPosition(match.id, match.fen);
    repository.save(updated);
    expect(repository.getMatchHistory(match.id)).toEqual([INITIAL_FEN]);

    repository.appendPosition(updated.id, updated.fen);
    repository.save(updated);

    expect(repository.find(match.id)).toEqual(updated);
    expect(repository.getMatchHistory(match.id)).toEqual([
      INITIAL_FEN,
      FEN_AFTER_E4,
    ]);
  });
});
