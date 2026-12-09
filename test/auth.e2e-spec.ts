import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module.ts';

type Tokens = {
  accessToken: string;
  refreshToken: string;
};

const createCredentials = () => ({
  username: `e2e_${randomUUID().replaceAll('-', '').slice(0, 12)}`,
  password: 'Test-password-123!',
});

describe('Auth and user profile (e2e)', () => {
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

  const readTokens = async (
    response: Response,
    expectedStatus: number,
  ): Promise<Tokens> => {
    const text = await response.text();
    expect(response.status, text).toBe(expectedStatus);

    const tokens = JSON.parse(text) as Tokens;
    expect(tokens.accessToken).toEqual(expect.any(String));
    expect(tokens.accessToken).not.toBe('');
    expect(tokens.refreshToken).toEqual(expect.any(String));
    expect(tokens.refreshToken).not.toBe('');

    return tokens;
  };

  const signUp = async (credentials = createCredentials()) =>
    readTokens(await post('/auth/sign-up', credentials), 201);

  it('creates an account and returns tokens that can access the profile', async () => {
    const credentials = createCredentials();
    const { accessToken } = await signUp(credentials);

    const response = await getProfile(accessToken);

    expect(response.status).toBe(200);
    const profile = await response.json();
    expect(profile).toMatchObject({
      id: expect.any(String),
      username: credentials.username,
    });
    expect(profile).not.toHaveProperty('passwordHash');
  });

  it('rejects profile requests without an access token', async () => {
    const response = await getProfile();

    expect(response.status).toBe(401);
  });

  it('rejects registration with an existing username', async () => {
    const credentials = createCredentials();
    await signUp(credentials);

    const response = await post('/auth/sign-up', credentials);

    expect(response.status).toBe(409);
  });

  it('returns tokens when logging in with valid credentials', async () => {
    const credentials = createCredentials();
    await signUp(credentials);

    const { accessToken } = await readTokens(
      await post('/auth/login', credentials),
      200,
    );

    expect((await getProfile(accessToken)).status).toBe(200);
  });

  it('rejects login with an incorrect password', async () => {
    const credentials = createCredentials();
    await signUp(credentials);

    const response = await post('/auth/login', {
      ...credentials,
      password: 'Wrong-password-123!',
    });

    expect(response.status).toBe(401);
  });

  it('rejects a login request without a password', async () => {
    const { username } = createCredentials();

    const response = await post('/auth/login', { username });

    expect(response.status).toBe(400);
  });

  it('rotates the refresh token and returns a usable access token', async () => {
    const { refreshToken } = await signUp();

    const rotated = await readTokens(
      await post('/auth/token/refresh', { refreshToken }),
      200,
    );

    expect(rotated.refreshToken).not.toBe(refreshToken);
    expect((await getProfile(rotated.accessToken)).status).toBe(200);
  });

  it('revokes a refresh token and returns an empty response', async () => {
    const { refreshToken } = await signUp();

    const revoked = await post('/auth/token/revoke', { refreshToken });

    expect(revoked.status).toBe(204);
    expect(await revoked.text()).toBe('');

    const refresh = await post('/auth/token/refresh', { refreshToken });
    expect(refresh.status).toBe(401);
  });

  it('updates the profile without returning the password hash', async () => {
    const credentials = createCredentials();
    const { accessToken } = await signUp(credentials);

    const updated = await post(
      '/user/update',
      { username: credentials.username, firstName: 'Alice' },
      accessToken,
    );

    expect(updated.status).toBe(200);
    const profile = await updated.json();
    expect(profile).toMatchObject({
      username: credentials.username,
      firstName: 'Alice',
    });
    expect(profile).not.toHaveProperty('passwordHash');

    const current = await getProfile(accessToken);
    expect(current.status).toBe(200);
    expect(await current.json()).toMatchObject({ firstName: 'Alice' });
  });

  it('rejects passwordHash in a profile update request', async () => {
    const { accessToken } = await signUp();

    const response = await post(
      '/user/update',
      { passwordHash: 'unexpected-field' },
      accessToken,
    );

    expect(response.status).toBe(400);
  });
});
