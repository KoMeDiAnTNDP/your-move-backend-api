import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.ts';

describe('Users (e2e)', () => {
  let app: INestApplication | undefined;
  let baseUrl: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
  }, 30_000);

  afterAll(async () => {
    await app?.close();
  });

  const post = (path: string, body: object, accessToken?: string) =>
    fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(body),
    });

  const getProfile = (accessToken?: string) =>
    fetch(`${baseUrl}/user/me`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    });

  const createSignedInUser = async () => {
    const username = `e2e_${randomUUID().replaceAll('-', '').slice(0, 12)}`;

    const response = await post('/auth/sign-up', {
      username,
      password: 'Test-password-123!',
    });

    const text = await response.text();
    expect(response.status, text).toBe(201);

    const { accessToken } = JSON.parse(text) as { accessToken: string };
    expect(accessToken).toEqual(expect.any(String));

    return { username, accessToken };
  };

  it('returns the authenticated user profile without the password hash', async () => {
    const { username, accessToken } = await createSignedInUser();

    const response = await getProfile(accessToken);

    expect(response.status).toBe(200);
    const profile = await response.json();

    expect(profile).toMatchObject({
      id: expect.any(String),
      username,
      createdAt: expect.any(String),
    });
    expect(profile).not.toHaveProperty('passwordHash');
  });

  it('rejects profile reads and updates without an access token', async () => {
    expect((await getProfile()).status).toBe(401);

    const response = await post('/user/update', { firstName: 'Alice' });
    expect(response.status).toBe(401);
  });

  it('updates the profile while keeping the current username', async () => {
    const { username, accessToken } = await createSignedInUser();

    const response = await post(
      '/user/update',
      { username, firstName: 'Alice' },
      accessToken,
    );

    expect(response.status).toBe(200);
    const profile = await response.json();

    expect(profile).toMatchObject({ username, firstName: 'Alice' });
    expect(profile).not.toHaveProperty('passwordHash');

    const current = await getProfile(accessToken);
    expect(current.status).toBe(200);
    expect(await current.json()).toMatchObject({
      username,
      firstName: 'Alice',
    });
  });

  it('rejects a username already used by another user', async () => {
    const alice = await createSignedInUser();
    const bob = await createSignedInUser();

    const response = await post(
      '/user/update',
      { username: bob.username },
      alice.accessToken,
    );

    expect(response.status).toBe(409);

    const current = await getProfile(alice.accessToken);
    expect(current.status).toBe(200);
    expect(await current.json()).toMatchObject({ username: alice.username });
  });

  it('rejects passwordHash in a profile update without applying other fields', async () => {
    const { accessToken } = await createSignedInUser();

    const response = await post(
      '/user/update',
      { firstName: 'Should not be saved', passwordHash: 'unexpected-field' },
      accessToken,
    );

    expect(response.status).toBe(400);

    const current = await getProfile(accessToken);
    expect(current.status).toBe(200);
    expect(await current.json()).not.toHaveProperty(
      'firstName',
      'Should not be saved',
    );
  });
});
