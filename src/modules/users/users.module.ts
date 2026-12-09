import { Module } from '@nestjs/common';

import { InMemoryUsersRepository } from '@users/persistence/in-memory-users.repository.ts';
import { UsersController } from '@users/users.controller.ts';
import { UserService } from '@users/users.services.ts';

@Module({
  controllers: [UsersController],
  providers: [InMemoryUsersRepository, UserService],
  exports: [UserService]
})
export class UsersModule {}
