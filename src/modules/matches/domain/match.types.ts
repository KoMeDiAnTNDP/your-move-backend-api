import { Color, Square } from 'chess.js';

export type MatchState = {
  isDraw: boolean;
  canClaimDraw: boolean;
  isCheck: boolean;
  isCheckmate: boolean;
  turn: Color;
};

export type Match = {
  id: string;
  whitePlayerId: string;
  blackPlayerId: string;
  status: 'active' | 'finished';
  fen: string;
  version: number;
};

export type MatchWitchState = Match & {
  state: MatchState;
};

type ChessPromotion = 'q' | 'r' | 'b' | 'n';

export type ChessMove = {
  from: Square;
  to: Square;
  promotion?: ChessPromotion;
};


