import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AppPolicy } from '@mathquest/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createGateApp, type Env } from '../src/app.js';
import { signAuthToken } from '../src/crypto.js';
import type { PublicUser } from '../src/db.js';
import { createInMemoryD1 } from './d1-shim.js';

interface RegisterResponse {
  token: string;
  recoveryCode: string;
  user: PublicUser;
}

interface LoginResponse {
  token: string;
  user: PublicUser;
}

interface VerifyResponse {
  valid: boolean;
  token: string;
  user: PublicUser;
}

interface ResetPasswordResponse {
  success: boolean;
  message: string;
  recoveryCode: string;
}

interface ErrorResponse {
  error: string;
}

const here = dirname(fileURLToPath(import.meta.url));
const migrationSql = readFileSync(resolve(here, '../migrations/0001_init.sql'), 'utf-8');

describe('Startup Gate Server V1', () => {
  let app: ReturnType<typeof createGateApp>;
  let env: Env;

  beforeEach(() => {
    app = createGateApp();
    env = {
      DB: createInMemoryD1(migrationSql),
      JWT_SECRET: 'test-jwt-secret-key-for-mathquest-v1',
      ADMIN_API_KEY: 'test-admin-api-key-super-secret',
      INVITE_CODE: 'KELAS-5A-2026',
    };
  });

  it('defaults policy to Opsi 1 (requireOnlineEveryLaunch: false) and lets admin toggle Opsi 2', async () => {
    const res1 = await app.request('/api/policy', {}, env);
    expect(res1.status).toBe(200);
    expect(((await res1.json()) as AppPolicy).requireOnlineEveryLaunch).toBe(false);

    const deny = await app.request('/api/admin/policy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requireOnlineEveryLaunch: true }),
    }, env);
    expect(deny.status).toBe(401);

    const ok = await app.request('/api/admin/policy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': env.ADMIN_API_KEY },
      body: JSON.stringify({ requireOnlineEveryLaunch: true, minSupportedVersionCode: 2 }),
    }, env);
    expect(ok.status).toBe(200);

    const res2 = await app.request('/api/policy', {}, env);
    const body2 = (await res2.json()) as AppPolicy;
    expect(body2.requireOnlineEveryLaunch).toBe(true);
    expect(body2.minSupportedVersionCode).toBe(2);
  });

  it('registers without email, returns recoveryCode, logs in, verifies, resets password, and revokes tokens', async () => {
    const reg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'sari5', password: 'rahasia123', displayName: 'Sari' }),
    }, env);
    expect(reg.status).toBe(201);
    const regJson = (await reg.json()) as RegisterResponse;
    expect(regJson.token).toBeTruthy();
    expect(regJson.recoveryCode).toMatch(/^[A-Z0-9-]{8,}$/);

    const verifyOk = await app.request('/api/auth/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${regJson.token}` },
    }, env);
    expect(verifyOk.status).toBe(200);

    // Login success & wrong password 401
    const loginOk = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'sari5', password: 'rahasia123' }),
    }, env);
    expect(loginOk.status).toBe(200);
    const loginJson = (await loginOk.json()) as LoginResponse;
    expect(loginJson.token).toBeTruthy();
    expect(loginJson.user.userId).toBe(regJson.user.userId);

    const loginFail = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'sari5', password: 'salahpassword' }),
    }, env);
    expect(loginFail.status).toBe(401);
    const loginFailJson = (await loginFail.json()) as ErrorResponse;
    expect(loginFailJson.error).toBeTruthy();

    // Invalid recovery code returns 403
    const resetBad = await app.request('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'sari5',
        recoveryCode: 'KODE-SALAH-0000',
        newPassword: 'passwordBaru123',
      }),
    }, env);
    expect(resetBad.status).toBe(403);

    // Valid recovery code resets password and rotates recoveryCode
    const resetOk = await app.request('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'sari5',
        recoveryCode: regJson.recoveryCode,
        newPassword: 'passwordBaru123',
      }),
    }, env);
    expect(resetOk.status).toBe(200);
    const resetJson = (await resetOk.json()) as ResetPasswordResponse;
    expect(resetJson.recoveryCode).toMatch(/^[A-Z0-9-]{8,}$/);
    expect(resetJson.recoveryCode).not.toBe(regJson.recoveryCode);

    // Login with new password succeeds
    const loginNewPw = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'sari5', password: 'passwordBaru123' }),
    }, env);
    expect(loginNewPw.status).toBe(200);

    // Admin ban revokes verify
    const ban = await app.request(`/api/admin/users/${regJson.user.userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': env.ADMIN_API_KEY },
      body: JSON.stringify({ isActive: false }),
    }, env);
    expect(ban.status).toBe(200);

    const verifyBanned = await app.request('/api/auth/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${regJson.token}` },
    }, env);
    expect(verifyBanned.status).toBe(403);
  });

  it('enforces invite code only when requireInviteCode is enabled', async () => {
    await app.request('/api/admin/policy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': env.ADMIN_API_KEY },
      body: JSON.stringify({ requireInviteCode: true }),
    }, env);
    const noCode = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'dani1', password: 'rahasia123', displayName: 'Dani' }),
    }, env);
    expect(noCode.status).toBe(403);

    const withCode = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'dani1', password: 'rahasia123', displayName: 'Dani', inviteCode: env.INVITE_CODE }),
    }, env);
    expect(withCode.status).toBe(201);
  });

  it('invalidates old JWT when admin bumps tokenVersion and allows email login', async () => {
    const reg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'budi9',
        email: 'budi9@sekolah.id',
        password: 'password123',
        displayName: 'Budi',
      }),
    }, env);
    expect(reg.status).toBe(201);
    const regJson = (await reg.json()) as RegisterResponse;

    // Login using email
    const loginEmail = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'budi9@sekolah.id', password: 'password123' }),
    }, env);
    expect(loginEmail.status).toBe(200);
    const loginJson = (await loginEmail.json()) as LoginResponse;

    // Bump tokenVersion via admin endpoint
    const bump = await app.request(`/api/admin/users/${regJson.user.userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': env.ADMIN_API_KEY },
      body: JSON.stringify({ bumpTokenVersion: true }),
    }, env);
    expect(bump.status).toBe(200);

    // Old JWT is now rejected on verify
    const verifyOld = await app.request('/api/auth/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${loginJson.token}` },
    }, env);
    expect(verifyOld.status).toBe(401);

    // New login issues token with bumped tokenVersion
    const loginAfterBump = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'budi9', password: 'password123' }),
    }, env);
    expect(loginAfterBump.status).toBe(200);
    const afterBumpJson = (await loginAfterBump.json()) as LoginResponse;

    const verifyNew = await app.request('/api/auth/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${afterBumpJson.token}` },
    }, env);
    expect(verifyNew.status).toBe(200);
  });

  it('auto-refreshes token on /api/auth/verify when remaining TTL is under 15 days', async () => {
    const reg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'rina7', password: 'password123', displayName: 'Rina' }),
    }, env);
    expect(reg.status).toBe(201);
    const regJson = (await reg.json()) as RegisterResponse;

    // Create a token with only 5 days remaining (< 15 days)
    const shortLivedToken = await signAuthToken(
      { sub: regJson.user.userId, username: 'rina7', tokenVersion: 1 },
      env.JWT_SECRET,
      5 * 24 * 60 * 60,
    );

    const verifyRes = await app.request('/api/auth/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${shortLivedToken}` },
    }, env);
    expect(verifyRes.status).toBe(200);
    const verifyJson = (await verifyRes.json()) as VerifyResponse;
    expect(verifyJson.valid).toBe(true);
    expect(verifyJson.token).toBeTruthy();
    expect(verifyJson.token).not.toBe(shortLivedToken);
  });

  it('returns CORS headers on policy endpoint', async () => {
    const res = await app.request('/api/policy', {
      headers: { Origin: 'http://localhost:5173' },
    }, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });
});
