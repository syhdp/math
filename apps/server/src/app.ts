import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import type { AppPolicy } from '@mathquest/shared';
import {
  constantTimeEqual,
  generateRecoveryCode,
  hashPasswordPBKDF2,
  normalizeRecoveryCode,
  signAuthToken,
  verifyAuthToken,
  verifyPasswordPBKDF2,
} from './crypto.js';
import {
  adminUpdateUser,
  createUser,
  findUserByEmail,
  findUserById,
  findUserByIdentifier,
  findUserByUsername,
  getPolicy,
  mapPublicUser,
  updatePolicy,
  updateUserPasswordAndRecovery,
} from './db.js';

const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const REFRESH_THRESHOLD_SECONDS = 15 * 24 * 60 * 60;
const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Cloudflare Worker environment bindings for the Startup Gate Server. */
export interface Env {
  DB: D1Database;
  JWT_SECRET: string;
  ADMIN_API_KEY: string;
  INVITE_CODE?: string;
}

type AppContext = Context<{ Bindings: Env }>;

async function parseJsonObject(c: AppContext): Promise<Record<string, unknown> | null> {
  try {
    const body = await c.req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return null;
    }
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function isAuthorizedAdmin(c: AppContext): Promise<boolean> {
  const expectedKey = c.env.ADMIN_API_KEY;
  const providedKey = c.req.header('X-Admin-Key');
  if (!expectedKey || !providedKey) {
    return false;
  }
  return constantTimeEqual(providedKey, expectedKey);
}

function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }
  const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
  return match ? match[1] : null;
}

function validatePolicyPatch(body: Record<string, unknown>): Partial<AppPolicy> | null {
  const patch: Partial<AppPolicy> = {};

  if (body.minSupportedVersionCode !== undefined) {
    if (
      typeof body.minSupportedVersionCode !== 'number' ||
      !Number.isInteger(body.minSupportedVersionCode) ||
      body.minSupportedVersionCode < 1
    ) {
      return null;
    }
    patch.minSupportedVersionCode = body.minSupportedVersionCode;
  }

  if (body.latestVersionCode !== undefined) {
    if (
      typeof body.latestVersionCode !== 'number' ||
      !Number.isInteger(body.latestVersionCode) ||
      body.latestVersionCode < 1
    ) {
      return null;
    }
    patch.latestVersionCode = body.latestVersionCode;
  }

  if (body.latestVersionName !== undefined) {
    if (typeof body.latestVersionName !== 'string' || body.latestVersionName.trim().length === 0) {
      return null;
    }
    patch.latestVersionName = body.latestVersionName.trim();
  }

  if (body.requireOnlineEveryLaunch !== undefined) {
    if (typeof body.requireOnlineEveryLaunch !== 'boolean') {
      return null;
    }
    patch.requireOnlineEveryLaunch = body.requireOnlineEveryLaunch;
  }

  if (body.requireInviteCode !== undefined) {
    if (typeof body.requireInviteCode !== 'boolean') {
      return null;
    }
    patch.requireInviteCode = body.requireInviteCode;
  }

  if (body.maintenanceMode !== undefined) {
    if (typeof body.maintenanceMode !== 'boolean') {
      return null;
    }
    patch.maintenanceMode = body.maintenanceMode;
  }

  if (body.policyMessage !== undefined) {
    if (typeof body.policyMessage !== 'string') {
      return null;
    }
    patch.policyMessage = body.policyMessage;
  }

  if (body.updateUrl !== undefined) {
    if (typeof body.updateUrl !== 'string') {
      return null;
    }
    patch.updateUrl = body.updateUrl.trim();
  }

  return patch;
}

/** Create and configure the Hono application for MathQuest Startup Gate V1. */
export function createGateApp(): Hono<{ Bindings: Env }> {
  const app = new Hono<{ Bindings: Env }>();

  app.use(
    '*',
    cors({
      origin: '*',
      allowMethods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Admin-Key'],
    }),
  );

  app.onError((err, c) => {
    console.error('Gate server unhandled error:', err);
    return c.json({ error: 'Terjadi kesalahan pada server. Silakan coba lagi.' }, 500);
  });

  app.get('/api/policy', async (c) => {
    const policy = await getPolicy(c.env.DB);
    return c.json(policy, 200);
  });

  app.post('/api/auth/register', async (c) => {
    const body = await parseJsonObject(c);
    if (!body) {
      return c.json({ error: 'Format data permintaan tidak valid.' }, 400);
    }

    const rawUsername = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const email = rawEmail.length > 0 ? rawEmail : null;
    const inviteCode = typeof body.inviteCode === 'string' ? body.inviteCode.trim() : '';

    if (!USERNAME_PATTERN.test(rawUsername)) {
      return c.json(
        { error: 'Username wajib 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).' },
        400,
      );
    }

    if (password.length < 6) {
      return c.json({ error: 'Kata sandi minimal 6 karakter.' }, 400);
    }

    if (displayName.length < 1 || displayName.length > 60) {
      return c.json({ error: 'Nama panggilan wajib diisi (maksimal 60 karakter).' }, 400);
    }

    if (email !== null && !EMAIL_PATTERN.test(email)) {
      return c.json({ error: 'Format alamat email tidak valid.' }, 400);
    }

    const policy = await getPolicy(c.env.DB);
    if (policy.requireInviteCode) {
      const configuredInvite = c.env.INVITE_CODE ?? '';
      const validInvite =
        configuredInvite.length > 0 &&
        inviteCode.length > 0 &&
        (await constantTimeEqual(inviteCode, configuredInvite));
      if (!validInvite) {
        return c.json({ error: 'Kode undangan tidak valid atau wajib diisi.' }, 403);
      }
    }

    const existingUsername = await findUserByUsername(c.env.DB, rawUsername);
    if (existingUsername) {
      return c.json({ error: 'Username sudah terdaftar. Silakan gunakan username lain.' }, 409);
    }

    if (email !== null) {
      const existingEmail = await findUserByEmail(c.env.DB, email);
      if (existingEmail) {
        return c.json({ error: 'Alamat email sudah terdaftar.' }, 409);
      }
    }

    const userId = crypto.randomUUID();
    const recoveryCode = generateRecoveryCode();
    const [passwordHash, recoveryCodeHash] = await Promise.all([
      hashPasswordPBKDF2(password),
      hashPasswordPBKDF2(normalizeRecoveryCode(recoveryCode)),
    ]);

    const user = await createUser(c.env.DB, {
      id: userId,
      username: rawUsername,
      email,
      displayName,
      passwordHash,
      recoveryCodeHash,
    });

    const token = await signAuthToken(
      { sub: user.id, username: user.username, tokenVersion: user.token_version },
      c.env.JWT_SECRET,
      SESSION_TTL_SECONDS,
    );

    return c.json(
      {
        token,
        recoveryCode,
        user: mapPublicUser(user),
      },
      201,
    );
  });

  app.post('/api/auth/login', async (c) => {
    const body = await parseJsonObject(c);
    if (!body) {
      return c.json({ error: 'Format data permintaan tidak valid.' }, 400);
    }

    const rawIdentifier =
      typeof body.identifier === 'string'
        ? body.identifier
        : typeof body.username === 'string'
          ? body.username
          : typeof body.email === 'string'
            ? body.email
            : '';
    const identifier = rawIdentifier.trim().toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (identifier.length === 0 || password.length === 0) {
      return c.json({ error: 'Username/email dan kata sandi wajib diisi.' }, 400);
    }

    const user = await findUserByIdentifier(c.env.DB, identifier);
    if (!user) {
      return c.json({ error: 'Username atau kata sandi salah.' }, 401);
    }

    const passwordValid = await verifyPasswordPBKDF2(password, user.password_hash);
    if (!passwordValid) {
      return c.json({ error: 'Username atau kata sandi salah.' }, 401);
    }

    if (user.is_active !== 1) {
      return c.json({ error: 'Akun kamu sedang dinonaktifkan. Hubungi guru atau admin.' }, 403);
    }

    const token = await signAuthToken(
      { sub: user.id, username: user.username, tokenVersion: user.token_version },
      c.env.JWT_SECRET,
      SESSION_TTL_SECONDS,
    );

    return c.json(
      {
        token,
        user: mapPublicUser(user),
      },
      200,
    );
  });

  app.post('/api/auth/verify', async (c) => {
    const token = extractBearerToken(c.req.header('Authorization'));
    if (!token) {
      return c.json({ error: 'Token otentikasi tidak ditemukan.' }, 401);
    }

    const payload = await verifyAuthToken(token, c.env.JWT_SECRET);
    if (!payload) {
      return c.json({ error: 'Sesi sudah berakhir atau token tidak valid.' }, 401);
    }

    const user = await findUserById(c.env.DB, payload.sub);
    if (!user) {
      return c.json({ error: 'Akun tidak ditemukan.' }, 401);
    }

    if (user.is_active !== 1) {
      return c.json({ error: 'Akun kamu sedang dinonaktifkan oleh admin.' }, 403);
    }

    if (payload.tokenVersion !== user.token_version) {
      return c.json({ error: 'Sesi telah dicabut. Silakan login kembali.' }, 401);
    }

    const now = Math.floor(Date.now() / 1000);
    const remainingSeconds = (payload.exp ?? 0) - now;
    const finalToken =
      remainingSeconds < REFRESH_THRESHOLD_SECONDS
        ? await signAuthToken(
            { sub: user.id, username: user.username, tokenVersion: user.token_version },
            c.env.JWT_SECRET,
            SESSION_TTL_SECONDS,
          )
        : token;

    return c.json(
      {
        valid: true,
        token: finalToken,
        user: mapPublicUser(user),
      },
      200,
    );
  });

  app.post('/api/auth/reset-password', async (c) => {
    const body = await parseJsonObject(c);
    if (!body) {
      return c.json({ error: 'Format data permintaan tidak valid.' }, 400);
    }

    const rawUsername = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const recoveryCode = typeof body.recoveryCode === 'string' ? body.recoveryCode : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (rawUsername.length === 0 || recoveryCode.trim().length === 0) {
      return c.json({ error: 'Username dan kode pemulihan wajib diisi.' }, 400);
    }

    if (newPassword.length < 6) {
      return c.json({ error: 'Kata sandi baru minimal 6 karakter.' }, 400);
    }

    const user = await findUserByUsername(c.env.DB, rawUsername);
    if (!user) {
      return c.json({ error: 'Username atau kode pemulihan tidak cocok.' }, 403);
    }

    if (user.is_active !== 1) {
      return c.json({ error: 'Akun kamu sedang dinonaktifkan.' }, 403);
    }

    const recoveryValid = await verifyPasswordPBKDF2(
      normalizeRecoveryCode(recoveryCode),
      user.recovery_code_hash,
    );
    if (!recoveryValid) {
      return c.json({ error: 'Kode pemulihan tidak valid.' }, 403);
    }

    const nextRecoveryCode = generateRecoveryCode();
    const [newPasswordHash, newRecoveryCodeHash] = await Promise.all([
      hashPasswordPBKDF2(newPassword),
      hashPasswordPBKDF2(normalizeRecoveryCode(nextRecoveryCode)),
    ]);

    await updateUserPasswordAndRecovery(c.env.DB, user.id, newPasswordHash, newRecoveryCodeHash);

    return c.json(
      {
        success: true,
        message: 'Kata sandi berhasil diperbarui. Simpan kode pemulihan barumu.',
        recoveryCode: nextRecoveryCode,
      },
      200,
    );
  });

  app.patch('/api/admin/policy', async (c) => {
    if (!(await isAuthorizedAdmin(c))) {
      return c.json({ error: 'Akses ditolak. Kunci admin tidak valid.' }, 401);
    }

    const body = await parseJsonObject(c);
    if (!body) {
      return c.json({ error: 'Format data kebijakan tidak valid.' }, 400);
    }

    const patch = validatePolicyPatch(body);
    if (!patch) {
      return c.json({ error: 'Nilai kebijakan tidak valid.' }, 400);
    }

    const updated = await updatePolicy(c.env.DB, patch);
    return c.json(updated, 200);
  });

  app.patch('/api/admin/users/:id', async (c) => {
    if (!(await isAuthorizedAdmin(c))) {
      return c.json({ error: 'Akses ditolak. Kunci admin tidak valid.' }, 401);
    }

    const body = await parseJsonObject(c);
    if (!body) {
      return c.json({ error: 'Format data pengguna tidak valid.' }, 400);
    }

    if (body.isActive !== undefined && typeof body.isActive !== 'boolean') {
      return c.json({ error: 'Nilai isActive harus berupa boolean.' }, 400);
    }
    if (body.bumpTokenVersion !== undefined && typeof body.bumpTokenVersion !== 'boolean') {
      return c.json({ error: 'Nilai bumpTokenVersion harus berupa boolean.' }, 400);
    }
    if (body.newPassword !== undefined && (typeof body.newPassword !== 'string' || body.newPassword.length < 6)) {
      return c.json({ error: 'Kata sandi baru minimal 6 karakter.' }, 400);
    }

    const userId = c.req.param('id');
    const passwordHash =
      typeof body.newPassword === 'string' ? await hashPasswordPBKDF2(body.newPassword) : undefined;

    const updated = await adminUpdateUser(c.env.DB, userId, {
      isActive: body.isActive as boolean | undefined,
      bumpTokenVersion: body.bumpTokenVersion as boolean | undefined,
      passwordHash,
    });

    if (!updated) {
      return c.json({ error: 'Pengguna tidak ditemukan.' }, 404);
    }

    return c.json(
      {
        user: {
          ...mapPublicUser(updated),
          isActive: updated.is_active === 1,
          tokenVersion: updated.token_version,
        },
      },
      200,
    );
  });

  return app;
}
