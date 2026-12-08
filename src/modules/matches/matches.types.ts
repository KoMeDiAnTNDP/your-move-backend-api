import { ChessMove, MatchWitchState } from '@matches/domain/match.types.ts';

export type CreateMatchRequest = {
  whitePlayerId: string;
  blackPlayerId: string;
};

export type CreateMatchResponse = MatchWitchState;

export type MakeMoveMatchRequest = {
  matchId: string;
  move: ChessMove;
  version: number;
};

export type MakeMoveMatchResponse = CreateMatchResponse;
