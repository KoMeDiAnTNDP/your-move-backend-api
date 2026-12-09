import { ConflictException } from '@nestjs/common';

import {
  USER_ALREADY_EXIST,
  USER_NOT_EXIST,
} from '@users/errors/user.error-codes.ts';

export class UserAlreadyExist extends ConflictException {
  constructor(cause: unknown) {
    super('User with this username already exist.', { cause });

    this.name = USER_ALREADY_EXIST;
  }
}

export class UserNotExist extends ConflictException {
  constructor(cause: unknown) {
    super('User with this credentials does not exist', { cause });

    this.name = USER_NOT_EXIST;
  }
}
