import type { AppPolicy, AuthSession } from '@mathquest/shared';
import type { LocalStore } from '../storage/localStore';
import { GateApiError, type GateApiClient } from './gateApi';

export const MANDATORY_ONLINE_TIMEOUT_MS = 8000;
export const OPSI_1_CHECK_TIMEOUT_MS = 3000;

export type GateOutcome = 'ALLOW_ONLINE' | 'ALLOW_OFFLINE' | 'REQUIRE_LOGIN' | 'AUTO_CLOSE';

export type GateReasonCode =
  | 'OFFLINE_REQUIRED'
  | 'VERSION_OUTDATED'
  | 'MAINTENANCE'
  | 'AUTH_REVOKED'
  | 'LOGIN_MAX_RETRIES';

export interface GateDecision {
  outcome: GateOutcome;
  reasonCode?: GateReasonCode;
  message?: string;
  policy?: AppPolicy;
  session?: AuthSession;
  updateUrl?: string;
}

export type GateLocalStore = Pick<
  LocalStore,
  'getActiveSession' | 'saveSession' | 'clearActiveSession' | 'getCachedPolicy' | 'saveCachedPolicy'
>;

export interface GateDeps {
  localStore: GateLocalStore;
  api: Pick<GateApiClient, 'fetchPolicy' | 'verifySession'>;
  appVersionCode?: number;
  now?: () => string;
}

function checkPolicyBlocks(policy: AppPolicy, appVersionCode: number): GateDecision | null {
  if (appVersionCode < policy.minSupportedVersionCode) {
    return {
      outcome: 'AUTO_CLOSE',
      reasonCode: 'VERSION_OUTDATED',
      message:
        policy.policyMessage.trim() ||
        'Versi aplikasi kamu sudah usang. Silakan perbarui aplikasi ke versi terbaru.',
      policy,
      updateUrl: policy.updateUrl,
    };
  }

  if (policy.maintenanceMode) {
    return {
      outcome: 'AUTO_CLOSE',
      reasonCode: 'MAINTENANCE',
      message:
        policy.policyMessage.trim() ||
        'Server sedang dalam pemeliharaan. Silakan coba beberapa saat lagi.',
      policy,
    };
  }

  return null;
}

function isAuthRejectedError(error: unknown): boolean {
  return error instanceof GateApiError && (error.status === 401 || error.status === 403);
}

/**
 * Evaluate the Startup Gate state machine (Opsi 1 offline-tolerant vs Opsi 2 mandatory online).
 * Persists remote `AppPolicy` immediately upon fetch so Opsi 1 ↔ Opsi 2 flips take effect on next launch.
 */
export async function evaluateStartupGate(deps: GateDeps): Promise<GateDecision> {
  const { localStore, api, appVersionCode = 1, now = () => new Date().toISOString() } = deps;

  const [session, cachedPolicy] = await Promise.all([
    localStore.getActiveSession(),
    localStore.getCachedPolicy(),
  ]);

  const mustBeOnline = !session || cachedPolicy?.requireOnlineEveryLaunch === true;
  const timeoutMs = mustBeOnline ? MANDATORY_ONLINE_TIMEOUT_MS : OPSI_1_CHECK_TIMEOUT_MS;

  let policy: AppPolicy;
  try {
    policy = await api.fetchPolicy(timeoutMs);
  } catch {
    if (mustBeOnline) {
      return {
        outcome: 'AUTO_CLOSE',
        reasonCode: 'OFFLINE_REQUIRED',
        message: !session
          ? 'Koneksi internet diperlukan untuk aktivasi awal atau masuk ke akun MathQuest ID.'
          : 'Koneksi internet wajib tersedia sesuai kebijakan terbaru untuk membuka aplikasi.',
      };
    }

    if (cachedPolicy) {
      const cachedBlock = checkPolicyBlocks(cachedPolicy, appVersionCode);
      if (cachedBlock) {
        return cachedBlock;
      }
    }

    return {
      outcome: 'ALLOW_OFFLINE',
      session,
      policy: cachedPolicy ?? undefined,
    };
  }

  await localStore.saveCachedPolicy(policy);

  const policyBlock = checkPolicyBlocks(policy, appVersionCode);
  if (policyBlock) {
    return policyBlock;
  }

  if (!session) {
    return {
      outcome: 'REQUIRE_LOGIN',
      policy,
    };
  }

  try {
    const verified = await api.verifySession(session.token, timeoutMs);
    const updatedSession: AuthSession = {
      ...session,
      token: verified.token || session.token,
      username: verified.user.username || session.username,
      displayName: verified.user.displayName ?? session.displayName,
      lastVerifiedAt: now(),
    };
    await localStore.saveSession(updatedSession);

    return {
      outcome: 'ALLOW_ONLINE',
      policy,
      session: updatedSession,
    };
  } catch (error) {
    if (isAuthRejectedError(error)) {
      await localStore.clearActiveSession();
      return {
        outcome: 'AUTO_CLOSE',
        reasonCode: 'AUTH_REVOKED',
        message:
          error instanceof Error && error.message
            ? error.message
            : 'Sesi akun kamu sudah berakhir atau dinonaktifkan. Silakan masuk kembali.',
        policy,
      };
    }

    if (policy.requireOnlineEveryLaunch) {
      return {
        outcome: 'AUTO_CLOSE',
        reasonCode: 'OFFLINE_REQUIRED',
        message: 'Kebijakan terbaru mewajibkan verifikasi online, tetapi server tidak merespons.',
        policy,
      };
    }

    return {
      outcome: 'ALLOW_OFFLINE',
      policy,
      session,
    };
  }
}
