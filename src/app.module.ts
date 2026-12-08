import { Module } from '@nestjs/common';

import { MatchesModule } from '@matches/matches.module.ts';

@Module({
  imports: [MatchesModule],
})
export class AppModule {}
