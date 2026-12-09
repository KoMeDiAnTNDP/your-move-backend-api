import { beforeEach, describe, expect, it } from 'vitest';

import { UserAlreadyExist, UserNotExist } from './errors/user.errors.ts';
import { InMemoryUsersRepository } from './persistence/in-memory-users.repository.ts';
import type { UserDTO } from './user.types.ts';
import { UserService } from './users.services.ts';

describe('UserService', () => {
  let service: UserService;

  const aliceDTO: UserDTO = {
    username: 'alice',
    firstName: 'Alice',
    passwordHash: 'alice-test-hash',
  };

  const bobDTO: UserDTO = {
    username: 'bob',
    firstName: 'Bob',
    passwordHash: 'bob-test-hash',
  };

  beforeEach(() => {
    service = new UserService(new InMemoryUsersRepository());
  });

  describe('createNewUser', () => {
    it('creates a user that can be found by ID and username', () => {
      const user = service.createNewUser(aliceDTO);

      expect(user).toMatchObject({
        ...aliceDTO,
        id: expect.any(String),
      });
      expect(service.findUserById(user.id)).toEqual(user);
      expect(service.findUserByUsername('alice')).toEqual(user);
    });

    it('rejects a duplicate username without changing the existing user', () => {
      const alice = service.createNewUser(aliceDTO);

      expect(() => {
        service.createNewUser({ ...aliceDTO, firstName: 'Alicia' });
      }).toThrow(UserAlreadyExist);

      expect(service.findUserByUsername('alice')).toEqual(alice);
    });
  });

  describe('findUserById and findUserByUsername', () => {
    it('returns undefined when the user does not exist', () => {
      expect(service.findUserById('missing-id')).toBeUndefined();
      expect(service.findUserByUsername('missing-user')).toBeUndefined();
    });
  });

  describe('updateUser', () => {
    it('updates profile fields without requiring a username', () => {
      const alice = service.createNewUser(aliceDTO);

      const updated = service.updateUser(alice.id, {
        firstName: 'Alicia',
      });

      expect(updated).toEqual({ ...alice, firstName: 'Alicia' });
      expect(service.findUserById(alice.id)).toEqual(updated);
    });

    it('allows keeping the current username while updating the profile', () => {
      const alice = service.createNewUser(aliceDTO);

      const updated = service.updateUser(alice.id, {
        username: 'alice',
        firstName: 'Alicia',
      });

      expect(updated).toEqual({ ...alice, firstName: 'Alicia' });
    });

    it('allows changing to an unused username', () => {
      const alice = service.createNewUser(aliceDTO);

      const updated = service.updateUser(alice.id, {
        username: 'alicia',
      });

      expect(updated).toEqual({ ...alice, username: 'alicia' });
      expect(service.findUserByUsername('alice')).toBeUndefined();
      expect(service.findUserByUsername('alicia')).toEqual(updated);
    });

    it('rejects a username used by another user without changing either user', () => {
      const alice = service.createNewUser(aliceDTO);
      const bob = service.createNewUser(bobDTO);

      expect(() => {
        service.updateUser(alice.id, {
          username: 'bob',
          firstName: 'Alicia',
        });
      }).toThrow(UserAlreadyExist);

      expect(service.findUserById(alice.id)).toEqual(alice);
      expect(service.findUserByUsername('bob')).toEqual(bob);
    });

    it('throws UserNotExist when updating an unknown user', () => {
      expect(() => {
        service.updateUser('missing-id', { firstName: 'Alicia' });
      }).toThrow(UserNotExist);
    });
  });

  describe('updateUserPasswordHash', () => {
    it('updates only the password hash', () => {
      const alice = service.createNewUser(aliceDTO);

      const updated = service.updateUserPasswordHash(alice.id, 'new-test-hash');

      expect(updated).toEqual({
        ...alice,
        passwordHash: 'new-test-hash',
      });
      expect(service.findUserById(alice.id)).toEqual(updated);
    });

    it('throws UserNotExist when updating the password hash of an unknown user', () => {
      expect(() => {
        service.updateUserPasswordHash('missing-id', 'new-test-hash');
      }).toThrow(UserNotExist);
    });
  });
});
