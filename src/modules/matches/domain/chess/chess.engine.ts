import { Chess } from 'chess.js';

import { IllegalChessMoveError } from '@matches/domain/chess/chess.errors.ts';
import type { ChessMove, MatchState } from '@matches/domain/match.types.ts';

export const getInitFen = () => new Chess().fen();

export const applyChessMove = (fen: string, move: ChessMove) => {
  const chess = new Chess(fen);

  try {
    chess.move(move);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Invalid move:')) {
      throw new IllegalChessMoveError(error);
    }

    throw error;
  }

  return chess.fen();
};

const getPositionKey = (fen: string): string =>
  fen.trim().split(/\s+/).slice(0, 4).join(' ');

const countPositionOccurrences = (
  fen: string,
  positionHistory: readonly string[],
): number => {
  const key = getPositionKey(fen);

  return positionHistory.reduce(
    (count, position) => count + (getPositionKey(position) === key ? 1 : 0),
    0,
  );
};

export const getMatchState = (fen: string, history: string[]): MatchState => {
  const chess = new Chess(fen);
  const turn = chess.turn();

  const repetitionCount = countPositionOccurrences(fen, history);

  const isCheckmate = chess.isCheckmate();
  const halfMoveClock = Number(chess.fen().split(' ')[4]);
  const isSeventyFiveMoveThresholdReached = halfMoveClock >= 150;
  const isDraw =
    !isCheckmate &&
    (chess.isStalemate() ||
      chess.isInsufficientMaterial() ||
      isSeventyFiveMoveThresholdReached ||
      repetitionCount >= 5);
  const canClaimDraw =
    !isCheckmate &&
    !isDraw &&
    (chess.isDrawByFiftyMoves() || repetitionCount >= 3);

  return {
    isDraw,
    canClaimDraw,
    isCheck: chess.isCheck(),
    isCheckmate,
    turn,
  };
};
