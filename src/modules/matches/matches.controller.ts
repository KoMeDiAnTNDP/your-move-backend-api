import { Body, Controller, Post } from '@nestjs/common';

import { MatchesService } from '@matches/matches.service.ts';
import {
  type CreateMatchRequest,
  type MakeMoveMatchRequest,
} from './matches.types.ts';

@Controller('matches')
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Post('create')
  createMatch(@Body() body: CreateMatchRequest) {
    return this.matchesService.createMatch(
      body.whitePlayerId,
      body.blackPlayerId,
    );
  }

  @Post('move')
  makeMove(@Body() { matchId, move, version }: MakeMoveMatchRequest) {
    return this.matchesService.makeMove(matchId, move, version);
  }
}
