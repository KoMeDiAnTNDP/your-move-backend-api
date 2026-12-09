import {
  AuthenticationRegistry,
  JwtBearerProvider,
  JwtClaims,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';

import { User } from '@/modules/users/user.types.ts';
import { UserService } from '@users/users.services.ts';

@Injectable()
export class AuthJwtService extends JwtBearerProvider<User> {
  constructor(
    private readonly userService: UserService,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: 'store' });

    registry.registerProvider(this);
  }

  validate = ({ sub }: JwtClaims) => {
    return sub ? this.userService.findUserById(sub) : null;
  };
}
