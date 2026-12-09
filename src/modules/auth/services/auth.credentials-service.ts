import { PasswordHasher } from '@nestjs/authentication';
import { Injectable, UnauthorizedException } from '@nestjs/common';

import { UserService } from '@users/users.services.ts';

@Injectable()
export class AuthCredentialsService {
  constructor(
    private readonly userService: UserService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  registry = async (username: string, password: string) => {
    const passwordHash = await this.passwordHasher.hash(password);

    return this.userService.createNewUser({ username, passwordHash });
  };

  login = async (username: string, password: string) => {
    const user = this.userService.findUserByUsername(username);
    const valid = await this.passwordHasher.verify(password, user?.passwordHash);

    if (!user || !valid) {
      throw new UnauthorizedException(
        'User with this credentials does not exist',
      );
    }

    const needToUpdate = this.passwordHasher.needsRehash(user.passwordHash);

    let resUser = user;

    if (needToUpdate) {
      const newPasswordHash = await this.passwordHasher.hash(password);

      resUser = this.userService.updateUserPasswordHash(
        user.id,
        newPasswordHash,
      );
    }

    return resUser;
  };
}
