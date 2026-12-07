export type Match = {
  id: string;
  whitePlayerId: string;
  blackPlayerId: string;
  status: 'active' | 'finished';
  fen: string;
  version: number;
};

type ChessPromotion = 'q' | 'r' | 'b' | 'n'

export type ChessMove = {
  from: string;
  to: string;
  promotion?: ChessPromotion;
};
