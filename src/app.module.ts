import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AuthModule } from '@auth/auth.module.ts';
import { MatchesModule } from '@matches/matches.module.ts';
import { UsersModule } from '@users/users.module.ts';

@Module({
  imports: [
    ConfigModule.forRoot(),
    AuthenticationModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        accessToken: {
          key: configService.getOrThrow<string>('JWT_SECRET'),
          ttl: '1h',
        },
        refreshToken: {
          ttl: '30d',
          absoluteTtl: '90d',
        },
      }),
    }),
    AuthModule,
    UsersModule,
    MatchesModule,
  ],
})
export class AppModule {}
