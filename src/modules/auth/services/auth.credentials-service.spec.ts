import type { PasswordHasher } from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UserAlreadyExist } from '@users/errors/user.errors.ts';
import { InMemoryUsersRepository } from '@users/persistence/in-memory-users.repository.ts';
import { UserService } from '@users/users.services.ts';

import { AuthCredentialsService } from './auth.credentials-service.ts';

const createPasswordHasherMock = () => ({
  hash: vi.fn<PasswordHasher['hash']>().mockResolvedValue('new-password-hash'),
  verify: vi.fn<PasswordHasher['verify']>().mockResolvedValue(true),
  needsRehash: vi.fn<PasswordHasher['needsRehash']>().mockReturnValue(false),
});

describe('AuthCredentialsService', () => {
  let service: AuthCredentialsService;
  let users: UserService;
  let hasher: ReturnType<typeof createPasswordHasherMock>;

  const username = 'alice';
  const password = 'test-password';
  const storedHash = 'stored-password-hash';

  const createUser = () =>
    users.createNewUser({ username, passwordHash: storedHash });

  beforeEach(() => {
    users = new UserService(new InMemoryUsersRepository());
    hasher = createPasswordHasherMock();
    service = new AuthCredentialsService(
      users,
      hasher as unknown as PasswordHasher,
    );
  });

  describe('registry', () => {
    it('hashes the password before creating a user', async () => {
      const user = await service.registry(username, password);

      expect(hasher.hash).toHaveBeenCalledWith(password);
      expect(user).toMatchObject({
        username,
        passwordHash: 'new-password-hash',
      });
      expect(users.findUserById(user.id)).toEqual(user);
    });

    it('rejects a username that already exists', async () => {
      const existing = createUser();

      await expect(service.registry(username, password)).rejects.toBeInstanceOf(
        UserAlreadyExist,
      );

      expect(users.findUserByUsername(username)).toEqual(existing);
    });
  });

  describe('login', () => {
    it('returns the user without rehashing when the stored hash is current', async () => {
      const user = createUser();

      await expect(service.login(username, password)).resolves.toEqual(user);

      expect(hasher.verify).toHaveBeenCalledWith(password, storedHash);
      expect(hasher.needsRehash).toHaveBeenCalledWith(storedHash);
      expect(hasher.hash).not.toHaveBeenCalled();
    });

    it('rejects an incorrect password without updating the hash', async () => {
      const user = createUser();
      hasher.verify.mockResolvedValue(false);

      await expect(service.login(username, password)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(hasher.verify).toHaveBeenCalledWith(password, storedHash);
      expect(hasher.needsRehash).not.toHaveBeenCalled();
      expect(hasher.hash).not.toHaveBeenCalled();
      expect(users.findUserById(user.id)).toEqual(user);
    });

    it('still invokes password verification for an unknown username and rejects login', async () => {
      hasher.verify.mockResolvedValue(false);

      await expect(service.login('unknown', password)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(hasher.verify).toHaveBeenCalledWith(password, undefined);
      expect(hasher.needsRehash).not.toHaveBeenCalled();
    });

    it('updates an outdated password hash after successful verification', async () => {
      const user = createUser();
      hasher.needsRehash.mockReturnValue(true);

      const updated = await service.login(username, password);

      expect(hasher.needsRehash).toHaveBeenCalledWith(storedHash);
      expect(hasher.hash).toHaveBeenCalledWith(password);
      expect(updated).toEqual({ ...user, passwordHash: 'new-password-hash' });
      expect(users.findUserById(user.id)).toEqual(updated);
    });
  });
});
