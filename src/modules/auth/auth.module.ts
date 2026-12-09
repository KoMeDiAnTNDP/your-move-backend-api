import { AuthenticationStorage } from '@nestjs/authentication';
import { Module } from '@nestjs/common';

import { AuthController } from '@auth/auth.controller.ts';
import { InMemoryAuthRepository } from '@auth/persistence/in-memory-auth.repository.ts';
import { AuthCredentialsService } from '@auth/services/auth.credentials-service.ts';
import { AuthJwtService } from '@auth/services/auth.jwt-service.ts';
import { UsersModule } from '@users/users.module.ts';

const AUTH_REFRESH_TOKEN_STORE_REGISTRATION = Symbol(
  'AUTH_REFRESH_TOKEN_STORE_REGISTRATION',
);

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [
    AuthCredentialsService,
    AuthJwtService,
    InMemoryAuthRepository,
    {
      provide: AUTH_REFRESH_TOKEN_STORE_REGISTRATION,
      inject: [AuthenticationStorage, InMemoryAuthRepository],
      useFactory: (
        storage: AuthenticationStorage,
        authRepository: InMemoryAuthRepository,
      ) => {
        storage.registerSource({ refreshTokens: authRepository });

        return authRepository;
      },
    },
  ],
})
export class AuthModule {}
