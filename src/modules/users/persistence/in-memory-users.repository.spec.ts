import { beforeEach, describe, expect, it } from 'vitest';

import { UserAlreadyExist, UserNotExist } from '@users/errors/user.errors.ts';
import type { UserDTO } from '@users/user.types.ts';

import { InMemoryUsersRepository } from './in-memory-users.repository.ts';

describe('InMemoryUsersRepository', () => {
  let repository: InMemoryUsersRepository;

  const userId = 'user-1';
  const userDTO: UserDTO = {
    username: 'alice',
    firstName: 'Alice',
    passwordHash: 'test-password-hash',
  };

  beforeEach(() => {
    repository = new InMemoryUsersRepository();
  });

  describe('save and findById', () => {
    it('saves a user with the given ID and an ISO-formatted creation timestamp', () => {
      const user = repository.save(userId, userDTO);

      expect(user).toEqual({
        ...userDTO,
        id: userId,
        createdAt: expect.any(String),
      });
      expect(new Date(user.createdAt).toISOString()).toBe(user.createdAt);
      expect(repository.findById(userId)).toEqual(user);
    });

    it('returns undefined for an unknown ID', () => {
      expect(repository.findById('missing-id')).toBeUndefined();
    });

    it('rejects a duplicate ID without overwriting the existing user', () => {
      const original = repository.save(userId, userDTO);

      expect(() =>
        repository.save(userId, { ...userDTO, username: 'bob' }),
      ).toThrow(UserAlreadyExist);

      expect(repository.findById(userId)).toEqual(original);
      expect(repository.findByUsername('bob')).toBeUndefined();
    });
  });

  describe('findByUsername', () => {
    it('returns the user with the matching username', () => {
      repository.save(userId, userDTO);
      const bob = repository.save('user-2', {
        ...userDTO,
        username: 'bob',
      });

      expect(repository.findByUsername('bob')).toEqual(bob);
    });

    it('returns undefined when no username matches', () => {
      repository.save(userId, userDTO);

      expect(repository.findByUsername('unknown')).toBeUndefined();
    });

    it('matches usernames case-sensitively', () => {
      repository.save(userId, userDTO);

      expect(repository.findByUsername('Alice')).toBeUndefined();
    });
  });

  describe('updateUser', () => {
    it('updates the provided fields and preserves the remaining fields', () => {
      const original = repository.save(userId, userDTO);

      const updated = repository.updateUser(userId, {
        firstName: 'Alicia',
        secondName: 'Smith',
      });

      expect(updated).toEqual({
        ...original,
        firstName: 'Alicia',
        secondName: 'Smith',
      });
      expect(repository.findById(userId)).toEqual(updated);
    });

    it('finds the user only by the new username after a rename', () => {
      repository.save(userId, userDTO);

      const updated = repository.updateUser(userId, { username: 'alicia' });

      expect(repository.findByUsername('alice')).toBeUndefined();
      expect(repository.findByUsername('alicia')).toEqual(updated);
    });

    it('throws UserNotExist for an unknown ID', () => {
      expect(() =>
        repository.updateUser('missing-id', { firstName: 'Bob' }),
      ).toThrow(UserNotExist);
    });
  });

  describe('updatePasswordHash', () => {
    it('updates only the password hash and persists the change', () => {
      const original = repository.save(userId, userDTO);

      const updated = repository.updatePasswordHash(userId, 'new-test-hash');

      expect(updated).toEqual({
        ...original,
        passwordHash: 'new-test-hash',
      });
      expect(repository.findById(userId)).toEqual(updated);
    });

    it('throws UserNotExist for an unknown ID without creating a user', () => {
      expect(() =>
        repository.updatePasswordHash('missing-id', 'new-test-hash'),
      ).toThrow(UserNotExist);

      expect(repository.findById('missing-id')).toBeUndefined();
    });
  });
});
