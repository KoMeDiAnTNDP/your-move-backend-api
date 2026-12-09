import { Injectable } from '@nestjs/common';

import { UserAlreadyExist, UserNotExist } from '@users/errors/user.errors.ts';
import { UpdateUserDTO, User, UserDTO } from '@users/user.types.ts';

@Injectable()
export class InMemoryUsersRepository {
  private readonly users = new Map<string, User>();

  findById = (id: string) => this.users.get(id);

  findByUsername = (username: string) => {
    for (const user of this.users.values()) {
      if (user.username === username) {
        return user;
      }
    }

    return undefined;
  };

  save = (id: string, userDTO: UserDTO) => {
    const user = this.findById(id);

    if (user) {
      throw new UserAlreadyExist({});
    }

    const newUser: User = {
      ...userDTO,
      id,
      createdAt: new Date().toISOString(),
    };

    this.users.set(id, newUser);

    return newUser;
  };

  updateUser = (id: string, userDTO: UpdateUserDTO) => {
    let user = this.findById(id);

    if (!user) {
      throw new UserNotExist({});
    }

    const updatedUser: User = {
      ...user,
      ...userDTO,
    };

    this.users.set(id, updatedUser);

    return updatedUser;
  };

  updatePasswordHash = (id: string, passwordHash: string) => {
    const user = this.findById(id);

    if (!user) {
      throw new UserNotExist({})
    }

    const updatedUser: User = { ...user, passwordHash };

    this.users.set(id, updatedUser);

    return updatedUser;
  };
}
