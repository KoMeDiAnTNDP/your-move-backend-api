import type { AuthenticationRegistry } from '@nestjs/authentication';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InMemoryUsersRepository } from '@users/persistence/in-memory-users.repository.ts';
import { UserService } from '@users/users.services.ts';

import { AuthJwtService } from './auth.jwt-service.ts';

describe('AuthJwtService', () => {
  let users: UserService;
  let service: AuthJwtService;
  let registerProvider: ReturnType<
    typeof vi.fn<AuthenticationRegistry['registerProvider']>
  >;

  beforeEach(() => {
    users = new UserService(new InMemoryUsersRepository());
    registerProvider = vi.fn<AuthenticationRegistry['registerProvider']>();

    const registry = {
      registerProvider,
    } satisfies Pick<AuthenticationRegistry, 'registerProvider'>;

    service = new AuthJwtService(
      users,
      registry as unknown as AuthenticationRegistry,
    );
  });

  it('registers itself with the authentication registry', () => {
    expect(registerProvider).toHaveBeenCalledTimes(1);
    expect(registerProvider).toHaveBeenCalledWith(service);
  });

  it('returns the user identified by the token subject', async () => {
    const user = users.createNewUser({
      username: 'alice',
      passwordHash: 'test-password-hash',
    });

    expect(await service.validate({ sub: user.id })).toEqual(user);
  });

  it('returns null when the token subject is missing', async () => {
    expect(await service.validate({})).toBeNull();
  });

  it('returns undefined when the token subject does not match a user', async () => {
    expect(await service.validate({ sub: 'missing-user' })).toBeUndefined();
  });
});
