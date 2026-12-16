import type { AppPolicy } from '@mathquest/shared';

interface AppPolicyRow {
  id: number;
  min_supported_version_code: number;
  latest_version_code: number;
  latest_version_name: string;
  require_online_every_launch: number;
  require_invite_code: number;
  maintenance_mode: number;
  policy_message: string;
  update_url: string;
}

/** Database row representation of a MathQuest learner account. */
export interface UserRow {
  id: string;
  username: string;
  email: string | null;
  display_name: string;
  password_hash: string;
  recovery_code_hash: string;
  is_active: number;
  token_version: number;
  created_at: string;
}

/** Public user summary returned in auth API responses. */
export interface PublicUser {
  userId: string;
  username: string;
  displayName: string;
  email: string | null;
}

/** Map a snake_case `app_policy` row to the shared `AppPolicy` contract. */
export function mapPolicyRow(row: AppPolicyRow): AppPolicy {
  return {
    minSupportedVersionCode: row.min_supported_version_code,
    latestVersionCode: row.latest_version_code,
    latestVersionName: row.latest_version_name,
    requireOnlineEveryLaunch: row.require_online_every_launch === 1,
    requireInviteCode: row.require_invite_code === 1,
    maintenanceMode: row.maintenance_mode === 1,
    policyMessage: row.policy_message,
    updateUrl: row.update_url,
  };
}

/** Map a database `users` row to the safe public user summary. */
export function mapPublicUser(row: UserRow): PublicUser {
  return {
    userId: row.id,
    username: row.username,
    displayName: row.display_name,
    email: row.email,
  };
}

/** Fetch the singleton remote policy row (`id = 1`), seeding defaults if missing. */
export async function getPolicy(db: D1Database): Promise<AppPolicy> {
  const row = await db
    .prepare('SELECT * FROM app_policy WHERE id = 1')
    .first<AppPolicyRow>();

  if (row) {
    return mapPolicyRow(row);
  }

  await db
    .prepare(
      `INSERT OR IGNORE INTO app_policy (
        id, min_supported_version_code, latest_version_code, latest_version_name,
        require_online_every_launch, require_invite_code, maintenance_mode, policy_message, update_url
      ) VALUES (1, 1, 1, '1.0.0', 0, 0, 0, '', '')`,
    )
    .run();

  const seeded = await db
    .prepare('SELECT * FROM app_policy WHERE id = 1')
    .first<AppPolicyRow>();

  return seeded
    ? mapPolicyRow(seeded)
    : {
        minSupportedVersionCode: 1,
        latestVersionCode: 1,
        latestVersionName: '1.0.0',
        requireOnlineEveryLaunch: false,
        requireInviteCode: false,
        maintenanceMode: false,
        policyMessage: '',
        updateUrl: '',
      };
}

/** Update selected fields of the singleton `app_policy` row and return the updated policy. */
export async function updatePolicy(db: D1Database, patch: Partial<AppPolicy>): Promise<AppPolicy> {
  await getPolicy(db);

  const assignments: string[] = [];
  const values: unknown[] = [];

  if (patch.minSupportedVersionCode !== undefined) {
    assignments.push('min_supported_version_code = ?');
    values.push(patch.minSupportedVersionCode);
  }
  if (patch.latestVersionCode !== undefined) {
    assignments.push('latest_version_code = ?');
    values.push(patch.latestVersionCode);
  }
  if (patch.latestVersionName !== undefined) {
    assignments.push('latest_version_name = ?');
    values.push(patch.latestVersionName);
  }
  if (patch.requireOnlineEveryLaunch !== undefined) {
    assignments.push('require_online_every_launch = ?');
    values.push(patch.requireOnlineEveryLaunch ? 1 : 0);
  }
  if (patch.requireInviteCode !== undefined) {
    assignments.push('require_invite_code = ?');
    values.push(patch.requireInviteCode ? 1 : 0);
  }
  if (patch.maintenanceMode !== undefined) {
    assignments.push('maintenance_mode = ?');
    values.push(patch.maintenanceMode ? 1 : 0);
  }
  if (patch.policyMessage !== undefined) {
    assignments.push('policy_message = ?');
    values.push(patch.policyMessage);
  }
  if (patch.updateUrl !== undefined) {
    assignments.push('update_url = ?');
    values.push(patch.updateUrl);
  }

  if (assignments.length > 0) {
    await db
      .prepare(`UPDATE app_policy SET ${assignments.join(', ')} WHERE id = 1`)
      .bind(...values)
      .run();
  }

  return getPolicy(db);
}

/** Find a user by primary key `id`. */
export async function findUserById(db: D1Database, id: string): Promise<UserRow | null> {
  return db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>();
}

/** Find a user by normalized lowercase `username`. */
export async function findUserByUsername(db: D1Database, username: string): Promise<UserRow | null> {
  return db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first<UserRow>();
}

/** Find a user by normalized lowercase `email`. */
export async function findUserByEmail(db: D1Database, email: string): Promise<UserRow | null> {
  return db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<UserRow>();
}

/** Find a user by normalized `username` or `email` identifier. */
export async function findUserByIdentifier(db: D1Database, identifier: string): Promise<UserRow | null> {
  return db
    .prepare('SELECT * FROM users WHERE username = ? OR email = ?')
    .bind(identifier, identifier)
    .first<UserRow>();
}

/** Insert a new user account and return the persisted row. */
export async function createUser(
  db: D1Database,
  input: {
    id: string;
    username: string;
    email: string | null;
    displayName: string;
    passwordHash: string;
    recoveryCodeHash: string;
  },
): Promise<UserRow> {
  await db
    .prepare(
      `INSERT INTO users (id, username, email, display_name, password_hash, recovery_code_hash)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      input.id,
      input.username,
      input.email,
      input.displayName,
      input.passwordHash,
      input.recoveryCodeHash,
    )
    .run();

  const created = await findUserById(db, input.id);
  if (!created) {
    throw new Error('Failed to retrieve newly created user');
  }
  return created;
}

/** Update a user's password hash, rotate recovery code hash, and bump token_version. */
export async function updateUserPasswordAndRecovery(
  db: D1Database,
  userId: string,
  passwordHash: string,
  recoveryCodeHash: string,
): Promise<UserRow | null> {
  await db
    .prepare(
      `UPDATE users
       SET password_hash = ?, recovery_code_hash = ?, token_version = token_version + 1
       WHERE id = ?`,
    )
    .bind(passwordHash, recoveryCodeHash, userId)
    .run();

  return findUserById(db, userId);
}

/** Apply administrative account updates (`isActive`, `bumpTokenVersion`, `passwordHash`). */
export async function adminUpdateUser(
  db: D1Database,
  userId: string,
  patch: {
    isActive?: boolean;
    bumpTokenVersion?: boolean;
    passwordHash?: string;
  },
): Promise<UserRow | null> {
  const existing = await findUserById(db, userId);
  if (!existing) {
    return null;
  }

  const assignments: string[] = [];
  const values: unknown[] = [];

  if (patch.isActive !== undefined) {
    assignments.push('is_active = ?');
    values.push(patch.isActive ? 1 : 0);
  }
  if (patch.bumpTokenVersion) {
    assignments.push('token_version = token_version + 1');
  }
  if (patch.passwordHash !== undefined) {
    assignments.push('password_hash = ?');
    values.push(patch.passwordHash);
  }

  if (assignments.length > 0) {
    values.push(userId);
    await db
      .prepare(`UPDATE users SET ${assignments.join(', ')} WHERE id = ?`)
      .bind(...values)
      .run();
  }

  return findUserById(db, userId);
}
