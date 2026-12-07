import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { applyChessMove, getInitFen } from '@matches/domain/chess/chess.engine.ts';
import { IllegalChessMoveError } from '@matches/domain/chess/chess.errors.ts';
import { ChessMove, Match } from '@matches/domain/match.types.ts';
import { InMemoryMatchRepository } from '@matches/infrastructure/persistence/in-memory-match.repository.ts';
import { ILLEGAL_MOVE } from '@matches/matches.error-codes.ts';

@Injectable()
export class MatchesService {
  constructor(private readonly matchesRepository: InMemoryMatchRepository) { }

  createMatch = (whitePlayerId: string, blackPlayerId: string) => {
    const match: Match = {
      id: randomUUID(),
      whitePlayerId,
      blackPlayerId,
      status: 'active',
      fen: getInitFen(),
      version: 0
    };

    this.matchesRepository.save(match);

    return match;
  };

  makeMove = (matchId: string, move: ChessMove, expectedVersion: number) => {
    const match = this.matchesRepository.find(matchId);

    if (!match) {
      throw new NotFoundException('Match not found');
    }

    if (match.version !== expectedVersion) {
      throw new ConflictException('Match does not correspond to the version');
    }

    let newFen: string;
    try {
      newFen = applyChessMove(match.fen, move);
    } catch (error) {
      if (error instanceof IllegalChessMoveError) {
        throw new BadRequestException({
          code: ILLEGAL_MOVE,
          message: error.message,
        })
      }

      throw error;
    }

    const updatedMatch: Match = {
      ...match,
      fen: newFen,
      version: match.version + 1,
    };

    this.matchesRepository.save(updatedMatch);

    return updatedMatch;
  };
}
