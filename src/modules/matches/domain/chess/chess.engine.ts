import { Chess } from 'chess.js';

import { IllegalChessMoveError } from '@matches/domain/chess/chess.errors.ts';
import type { ChessMove } from '@matches/domain/match.types.ts';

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