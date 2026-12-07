import { Module } from '@nestjs/common';

import { InMemoryMatchRepository } from '@matches/infrastructure/persistence/in-memory-match.repository.ts';
import { MatchesService } from '@matches/matches.service.ts';

@Module({
  providers: [InMemoryMatchRepository, MatchesService]
})
export class MatchesModule { }