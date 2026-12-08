import { Injectable } from '@nestjs/common';

import type { Match } from '@matches/domain/match.types.ts';

@Injectable()
export class InMemoryMatchRepository {
  private readonly matches = new Map<string, Match>();
  private readonly matchHistory = new Map<string, string[]>();

  find = (id: string) => this.matches.get(id);

  getMatchHistory = (matchId: string) => this.matchHistory.get(matchId);

  save = (match: Match) => {
    this.matches.set(match.id, match);
  };

  appendPosition = (matchId: string, fen: string) => {
    const history = this.getMatchHistory(matchId);

    if (!history) {
      this.matchHistory.set(matchId, [fen]);

      return;
    }

    this.matchHistory.set(matchId, [...history, fen]);
  };
}
