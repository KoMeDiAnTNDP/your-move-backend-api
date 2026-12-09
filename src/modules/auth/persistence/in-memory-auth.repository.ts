import {
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';

@Injectable()
export class InMemoryAuthRepository implements RefreshTokenStore {
  private readonly refreshTokensRecords = new Map<string, RefreshTokenRecord>();
  private readonly revokedFamilies = new Set<string>();

  getRefreshToken = async (id: string) => this.refreshTokensRecords.get(id);

  saveRefreshToken = async (record: RefreshTokenRecord) => {
    this.refreshTokensRecords.set(record.id, record);
  };

  markRefreshTokenUsed = async (id: string, at: Date) => {
    const record = this.refreshTokensRecords.get(id);

    if (!record || record.usedAt !== undefined) {
      return false;
    }

    this.refreshTokensRecords.set(record.id, {...record, usedAt: at});

    return true;
  };

  revokeRefreshTokenFamily = async (familyId: string) => {
    this.revokedFamilies.add(familyId);
  };

  isRefreshTokenFamilyRevoked = async (familyId: string) =>
    this.revokedFamilies.has(familyId);

  revokeUserRefreshTokens = async (userId: string) => {
    for (const record of this.refreshTokensRecords.values()) {
      if (record.userId === userId) {
        this.revokedFamilies.add(record.familyId);
      }
    }
  };
}
