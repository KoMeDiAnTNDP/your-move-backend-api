import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { UserAlreadyExist } from '@users/errors/user.errors.ts';
import { InMemoryUsersRepository } from '@users/persistence/in-memory-users.repository.ts';
import { UpdateUserDTO, UserDTO } from '@users/user.types.ts';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: InMemoryUsersRepository) {}

  findUserById = (id: string) => this.userRepository.findById(id);

  findUserByUsername = (username: string) =>
    this.userRepository.findByUsername(username);

  createNewUser = (userDTO: UserDTO) => {
    const userWithSameUsername = this.findUserByUsername(userDTO.username);

    if (userWithSameUsername) {
      throw new UserAlreadyExist({});
    }

    return this.userRepository.save(randomUUID(), userDTO);
  };

  updateUser = (id: string, updateUserDTO: UpdateUserDTO) => {
    if (updateUserDTO.username) {
      const userWithSameUsername = this.findUserByUsername(
        updateUserDTO.username,
      );

      if (userWithSameUsername && userWithSameUsername.id !== id) {
        throw new UserAlreadyExist({});
      }
    }

    return this.userRepository.updateUser(id, updateUserDTO);
  };

  updateUserPasswordHash = (id: string, passwordHash: string) => {
    return this.userRepository.updatePasswordHash(id, passwordHash);
  };
}
