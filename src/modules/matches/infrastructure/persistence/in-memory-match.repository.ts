import { Injectable } from '@nestjs/common';

import type { Match } from '@matches/domain/match.types.ts';

@Injectable()
export class InMemoryMatchRepository {
  private readonly matches = new Map<string, Match>();

  find = (id: string): Match | undefined => this.matches.get(id);

  save = (match: Match) => {
    this.matches.set(match.id, match);
  };
}
