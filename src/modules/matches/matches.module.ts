import { Module } from '@nestjs/common';

import { InMemoryMatchRepository } from '@matches/infrastructure/persistence/in-memory-match.repository.ts';
import { MatchesController } from '@matches/matches.controller.ts';
import { MatchesService } from '@matches/matches.service.ts';

@Module({
  controllers: [MatchesController],
  providers: [InMemoryMatchRepository, MatchesService],
})
export class MatchesModule {}
