import {
  ILLEGAL_CHESS_MOVE,
  INCORRECT_CHESS_BOARD,
} from '@matches/domain/chess/chess.error-codes.ts';

export class IllegalChessMoveError extends Error {
  constructor(cause: unknown) {
    super('The move is illegal in the current position.', { cause });

    this.name = ILLEGAL_CHESS_MOVE;
  }
}

export class IncorrectChessBoard extends Error {
  constructor(cause: unknown) {
    super('The board is incorrect.', { cause });

    this.name = INCORRECT_CHESS_BOARD;
  }
}
