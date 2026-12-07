import { Module } from '@nestjs/common';

import { InMemoryMatchRepository } from '@matches/infrastructure/persistence/in-memory-match.repository.ts';

@Module({
  imports: [InMemoryMatchRepository],
})
export class AppModule {}
