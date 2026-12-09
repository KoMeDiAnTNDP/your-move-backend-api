import type { RefreshTokenRecord } from '@nestjs/authentication';
import { beforeEach, describe, expect, it } from 'vitest';

import { InMemoryAuthRepository } from './in-memory-auth.repository.ts';

const createRecord = (
  overrides: Partial<RefreshTokenRecord> = {},
): RefreshTokenRecord => ({
  id: 'token-1',
  userId: 'user-1',
  familyId: 'family-1',
  createdAt: new Date('2026-12-09T10:00:00Z'),
  expiresAt: new Date('2026-12-10T10:00:00Z'),
  familyExpiresAt: new Date('2026-12-16T10:00:00Z'),
  ...overrides,
});

describe('InMemoryAuthRepository', () => {
  let repository: InMemoryAuthRepository;

  beforeEach(() => {
    repository = new InMemoryAuthRepository();
  });

  it('saves and retrieves a refresh token record by ID', async () => {
    const record = createRecord();

    await repository.saveRefreshToken(record);

    expect(await repository.getRefreshToken(record.id)).toEqual(record);
  });

  it('returns undefined for an unknown token ID', async () => {
    expect(await repository.getRefreshToken('missing-token')).toBeUndefined();
  });

  it('marks a token as used only once and preserves the original timestamp', async () => {
    const record = createRecord();
    const firstUse = new Date('2026-12-09T11:00:00Z');
    const secondUse = new Date('2026-12-09T12:00:00Z');

    await repository.saveRefreshToken(record);

    expect(await repository.markRefreshTokenUsed(record.id, firstUse)).toBe(
      true,
    );
    expect(await repository.markRefreshTokenUsed(record.id, secondUse)).toBe(
      false,
    );
    expect(await repository.getRefreshToken(record.id)).toEqual({
      ...record,
      usedAt: firstUse,
    });
  });

  it('returns false when marking an unknown token as used', async () => {
    expect(
      await repository.markRefreshTokenUsed('missing-token', new Date()),
    ).toBe(false);
    expect(await repository.getRefreshToken('missing-token')).toBeUndefined();
  });

  it('marks a revoked family without affecting other families', async () => {
    await repository.revokeRefreshTokenFamily('family-1');

    expect(await repository.isRefreshTokenFamilyRevoked('family-1')).toBe(true);
    expect(await repository.isRefreshTokenFamilyRevoked('family-2')).toBe(
      false,
    );
  });

  it('revokes all families belonging to the specified user only', async () => {
    await repository.saveRefreshToken(createRecord());
    await repository.saveRefreshToken(
      createRecord({ id: 'token-2', familyId: 'family-2' }),
    );
    await repository.saveRefreshToken(
      createRecord({
        id: 'token-3',
        familyId: 'family-3',
        userId: 'user-2',
      }),
    );

    await repository.revokeUserRefreshTokens('user-1');

    expect(await repository.isRefreshTokenFamilyRevoked('family-1')).toBe(true);
    expect(await repository.isRefreshTokenFamilyRevoked('family-2')).toBe(true);
    expect(await repository.isRefreshTokenFamilyRevoked('family-3')).toBe(
      false,
    );
  });
});
