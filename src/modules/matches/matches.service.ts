import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import {
  applyChessMove,
  getInitFen,
  getMatchState,
} from '@matches/domain/chess/chess.engine.ts';
import { IllegalChessMoveError } from '@matches/domain/chess/chess.errors.ts';
import {
  ChessMove,
  Match,
  MatchWitchState,
} from '@matches/domain/match.types.ts';
import { InMemoryMatchRepository } from '@matches/infrastructure/persistence/in-memory-match.repository.ts';
import { ILLEGAL_MOVE, INCORRECT_MATCH } from '@matches/matches.error-codes.ts';

@Injectable()
export class MatchesService {
  constructor(private readonly matchesRepository: InMemoryMatchRepository) {}

  createMatch = (
    whitePlayerId: string,
    blackPlayerId: string,
  ): MatchWitchState => {
    const match: Match = {
      id: randomUUID(),
      whitePlayerId,
      blackPlayerId,
      status: 'active',
      fen: getInitFen(),
      version: 0,
    };

    this.matchesRepository.save(match);
    this.matchesRepository.appendPosition(match.id, match.fen);

    const state = getMatchState(match.fen, [match.fen]);

    return { ...match, state };
  };

  makeMove = (
    matchId: string,
    move: ChessMove,
    expectedVersion: number,
  ): MatchWitchState => {
    const match = this.matchesRepository.find(matchId);

    if (!match) {
      throw new NotFoundException('Match not found');
    }

    if (match.version !== expectedVersion) {
      throw new ConflictException('Match does not correspond to the version');
    }

    if (match.status !== 'active') {
      throw new ConflictException('Match is not active');
    }

    const history = this.matchesRepository.getMatchHistory(matchId);

    if (!history || history.length === 0) {
      throw new BadRequestException({
        code: INCORRECT_MATCH,
      });
    }

    let newFen: string;
    try {
      newFen = applyChessMove(match.fen, move);
    } catch (error) {
      if (error instanceof IllegalChessMoveError) {
        throw new BadRequestException({
          code: ILLEGAL_MOVE,
          message: error.message,
        });
      }

      throw error;
    }

    const state = getMatchState(newFen, [...history, newFen]);

    const updatedMatch: Match = {
      ...match,
      fen: newFen,
      status: state.isCheckmate || state.isDraw ? 'finished' : 'active',
      version: match.version + 1,
    };

    this.matchesRepository.save(updatedMatch);
    this.matchesRepository.appendPosition(updatedMatch.id, updatedMatch.fen);

    return { ...updatedMatch, state };
  };
}
