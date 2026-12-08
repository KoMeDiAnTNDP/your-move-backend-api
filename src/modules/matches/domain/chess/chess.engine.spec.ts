import { describe, expect, it } from 'vitest';

import {
  applyChessMove,
  getMatchState,
} from '@matches/domain/chess/chess.engine.ts';
import { IllegalChessMoveError } from '@matches/domain/chess/chess.errors.ts';

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FEN_AFTER_E4 =
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

const FEN_AFTER_E4_E5 =
  'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

describe('applyChessMove', () => {
  it('returns the exact FEN after a legal move', () => {
    const fen = applyChessMove(INITIAL_FEN, { from: 'e2', to: 'e4' });

    expect(fen).toBe(FEN_AFTER_E4);
  });

  it('applies a move to the supplied position instead of resetting the board', () => {
    const fen = applyChessMove(FEN_AFTER_E4, { from: 'e7', to: 'e5' });

    expect(fen).toBe(FEN_AFTER_E4_E5);
  });

  it('throws IllegalChessMoveError for an illegal move', () => {
    expect(() => applyChessMove(INITIAL_FEN, { from: 'e1', to: 'e2' })).toThrow(
      IllegalChessMoveError,
    );
  });

  it('rejects invalid FEN without treating it as an illegal move', () => {
    const applyMoveWithInvalidFEN = () => applyChessMove('not-a-fen', { from: 'e2', to: 'e4' });

    expect(applyMoveWithInvalidFEN).toThrow();
    expect(applyMoveWithInvalidFEN).not.toThrow(IllegalChessMoveError);
  });
});

describe('getMatchState', () => {
  it.each([
    { halfMoveClock: 99, isDraw: false, canClaimDraw: false },
    { halfMoveClock: 100, isDraw: false, canClaimDraw: true },
    { halfMoveClock: 149, isDraw: false, canClaimDraw: true },
    { halfMoveClock: 150, isDraw: true, canClaimDraw: false },
  ])(
    'evaluates the draw rules at $halfMoveClock half-moves',
    ({ halfMoveClock, isDraw, canClaimDraw }) => {
      const fen = `4k3/8/8/8/8/8/8/R3K3 w - - ${halfMoveClock} 80`;

      expect(getMatchState(fen, [fen])).toMatchObject({
        isDraw,
        canClaimDraw,
        isCheckmate: false,
      });
    },
  );

  it('gives checkmate priority over both move-count draw rules', () => {
    const fen = '7k/6Q1/6K1/8/8/8/8/8 b - - 150 80';

    expect(getMatchState(fen, [fen])).toMatchObject({
      isCheckmate: true,
      isDraw: false,
      canClaimDraw: false,
    });
  });
});
