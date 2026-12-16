import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppPolicy, AuthSession } from '@mathquest/shared';
import { createGateApiClient, GateApiError, type GateApiClient } from '../src/gate/gateApi';
import {
  evaluateStartupGate,
  MANDATORY_ONLINE_TIMEOUT_MS,
  OPSI_1_CHECK_TIMEOUT_MS,
  type GateLocalStore,
} from '../src/gate/startupGate';

function createMemoryGateStore(initial?: {
  session?: AuthSession | null;
  policy?: AppPolicy | null;
}): GateLocalStore {
  let session: AuthSession | null = initial?.session ?? null;
  let policy: AppPolicy | null = initial?.policy ?? null;

  return {
    getActiveSession: vi.fn(async () => session),
    saveSession: vi.fn(async (next) => {
      session = next;
    }),
    clearActiveSession: vi.fn(async () => {
      session = null;
    }),
    getCachedPolicy: vi.fn(async () => policy),
    saveCachedPolicy: vi.fn(async (next) => {
      policy = next;
    }),
  };
}

function makePolicy(overrides: Partial<AppPolicy> = {}): AppPolicy {
  return {
    minSupportedVersionCode: 1,
    latestVersionCode: 1,
    latestVersionName: '1.0.0',
    requireOnlineEveryLaunch: false,
    requireInviteCode: false,
    maintenanceMode: false,
    policyMessage: '',
    updateUrl: '',
    ...overrides,
  };
}

function makeSession(overrides: Partial<AuthSession> = {}): AuthSession {
  return {
    token: 'jwt-token-initial',
    userId: 'user-1',
    username: 'budi_santoso',
    displayName: 'Budi',
    activatedAt: '2026-12-01T00:00:00.000Z',
    lastVerifiedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function createAbortAwareFetch(options: {
  neverResolve?: boolean;
  rejectWith?: Error;
  response?: Response;
}): typeof fetch {
  return vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
    if (options.rejectWith) {
      return Promise.reject(options.rejectWith);
    }
    if (options.neverResolve) {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('The operation was aborted.');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    }
    return Promise.resolve(options.response ?? new Response('{}', { status: 200 }));
  }) as unknown as typeof fetch;
}

describe('Startup Gate state machine & gateApi timeouts', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('Review Focus #1: no local session + 8000ms AbortController timeout returns AUTO_CLOSE OFFLINE_REQUIRED with Indonesian message', async () => {
    vi.useFakeTimers();
    const store = createMemoryGateStore({ session: null, policy: null });
    const fetchMock = createAbortAwareFetch({ neverResolve: true });
    const api = createGateApiClient('https://gate.example.test', fetchMock);
    const fetchPolicySpy = vi.spyOn(api, 'fetchPolicy');

    const decisionPromise = evaluateStartupGate({
      localStore: store,
      api,
      appVersionCode: 1,
    });

    await vi.advanceTimersByTimeAsync(MANDATORY_ONLINE_TIMEOUT_MS);
    const decision = await decisionPromise;

    expect(MANDATORY_ONLINE_TIMEOUT_MS).toBe(8000);
    expect(fetchPolicySpy).toHaveBeenCalledWith(8000);
    expect(decision.outcome).toBe('AUTO_CLOSE');
    expect(decision.reasonCode).toBe('OFFLINE_REQUIRED');
    expect(decision.message).toMatch(/internet|koneksi/i);
  });

  it('no local session + rejected network error returns AUTO_CLOSE OFFLINE_REQUIRED', async () => {
    const store = createMemoryGateStore({ session: null, policy: null });
    const fetchMock = createAbortAwareFetch({ rejectWith: new TypeError('Failed to fetch') });
    const api = createGateApiClient('https://gate.example.test', fetchMock);

    const decision = await evaluateStartupGate({
      localStore: store,
      api,
      appVersionCode: 1,
    });

    expect(decision.outcome).toBe('AUTO_CLOSE');
    expect(decision.reasonCode).toBe('OFFLINE_REQUIRED');
    expect(decision.message).toMatch(/internet|koneksi/i);
  });

  it('Opsi 1 offline launch: valid local session + requireOnlineEveryLaunch=false + offline uses 3000ms check and returns ALLOW_OFFLINE', async () => {
    const session = makeSession();
    const cachedPolicy = makePolicy({ requireOnlineEveryLaunch: false });
    const store = createMemoryGateStore({ session, policy: cachedPolicy });
    const api: Pick<GateApiClient, 'fetchPolicy' | 'verifySession'> = {
      fetchPolicy: vi.fn().mockRejectedValue(new GateApiError('Timeout', { isTimeout: true, isNetworkError: true })),
      verifySession: vi.fn(),
    };

    const decision = await evaluateStartupGate({
      localStore: store,
      api,
      appVersionCode: 1,
    });

    expect(OPSI_1_CHECK_TIMEOUT_MS).toBe(3000);
    expect(api.fetchPolicy).toHaveBeenCalledWith(3000);
    expect(api.verifySession).not.toHaveBeenCalled();
    expect(decision.outcome).toBe('ALLOW_OFFLINE');
    expect(decision.session).toEqual(session);
  });

  it('Review Focus #2: Opsi 1 online check receives requireOnlineEveryLaunch=true, persists it, and subsequent offline launch returns AUTO_CLOSE OFFLINE_REQUIRED', async () => {
    const session = makeSession();
    const initialPolicy = makePolicy({ requireOnlineEveryLaunch: false });
    const toggledPolicy = makePolicy({ requireOnlineEveryLaunch: true });
    const store = createMemoryGateStore({ session, policy: initialPolicy });

    const onlineApi: Pick<GateApiClient, 'fetchPolicy' | 'verifySession'> = {
      fetchPolicy: vi.fn().mockResolvedValue(toggledPolicy),
      verifySession: vi.fn().mockResolvedValue({
        valid: true,
        token: 'jwt-token-refreshed',
        user: {
          userId: session.userId,
          username: session.username,
          displayName: session.displayName ?? 'Budi',
        },
      }),
    };

    const firstDecision = await evaluateStartupGate({
      localStore: store,
      api: onlineApi,
      appVersionCode: 1,
      now: () => '2026-12-16T12:00:00.000Z',
    });

    expect(onlineApi.fetchPolicy).toHaveBeenCalledWith(3000);
    expect(onlineApi.verifySession).toHaveBeenCalledWith(session.token, 3000);
    expect(store.saveCachedPolicy).toHaveBeenCalledWith(toggledPolicy);
    expect(firstDecision.outcome).toBe('ALLOW_ONLINE');
    expect(firstDecision.session?.token).toBe('jwt-token-refreshed');

    // Second launch while offline must enforce persisted Opsi 2 (8000ms mandatory online)
    const offlineApi: Pick<GateApiClient, 'fetchPolicy' | 'verifySession'> = {
      fetchPolicy: vi.fn().mockRejectedValue(new GateApiError('Offline', { isNetworkError: true })),
      verifySession: vi.fn(),
    };

    const secondDecision = await evaluateStartupGate({
      localStore: store,
      api: offlineApi,
      appVersionCode: 1,
    });

    expect(offlineApi.fetchPolicy).toHaveBeenCalledWith(8000);
    expect(secondDecision.outcome).toBe('AUTO_CLOSE');
    expect(secondDecision.reasonCode).toBe('OFFLINE_REQUIRED');
  });

  it('returns VERSION_OUTDATED with updateUrl when appVersionCode < minSupportedVersionCode', async () => {
    const store = createMemoryGateStore({ session: makeSession(), policy: makePolicy() });
    const outdatedPolicy = makePolicy({
      minSupportedVersionCode: 3,
      latestVersionCode: 4,
      latestVersionName: '1.3.0',
      updateUrl: 'https://mathquest.id/unduh',
      policyMessage: 'Silakan perbarui ke versi 1.3.0.',
    });
    const api: Pick<GateApiClient, 'fetchPolicy' | 'verifySession'> = {
      fetchPolicy: vi.fn().mockResolvedValue(outdatedPolicy),
      verifySession: vi.fn(),
    };

    const decision = await evaluateStartupGate({
      localStore: store,
      api,
      appVersionCode: 2,
    });

    expect(decision.outcome).toBe('AUTO_CLOSE');
    expect(decision.reasonCode).toBe('VERSION_OUTDATED');
    expect(decision.updateUrl).toBe('https://mathquest.id/unduh');
    expect(decision.message).toBe('Silakan perbarui ke versi 1.3.0.');
  });

  it('returns MAINTENANCE when policy.maintenanceMode is true', async () => {
    const store = createMemoryGateStore({ session: null, policy: null });
    const maintenancePolicy = makePolicy({
      maintenanceMode: true,
      policyMessage: 'Server sedang dalam pemeliharaan rutin hingga pukul 21.00 WIB.',
    });
    const api: Pick<GateApiClient, 'fetchPolicy' | 'verifySession'> = {
      fetchPolicy: vi.fn().mockResolvedValue(maintenancePolicy),
      verifySession: vi.fn(),
    };

    const decision = await evaluateStartupGate({
      localStore: store,
      api,
      appVersionCode: 1,
    });

    expect(decision.outcome).toBe('AUTO_CLOSE');
    expect(decision.reasonCode).toBe('MAINTENANCE');
    expect(decision.message).toContain('pemeliharaan');
  });

  it('clears stale session and returns AUTH_REVOKED when /api/auth/verify rejects with 401 or 403', async () => {
    const session = makeSession();
    const store = createMemoryGateStore({ session, policy: makePolicy() });
    const api: Pick<GateApiClient, 'fetchPolicy' | 'verifySession'> = {
      fetchPolicy: vi.fn().mockResolvedValue(makePolicy()),
      verifySession: vi
        .fn()
        .mockRejectedValue(
          new GateApiError('Akun kamu sedang dinonaktifkan oleh admin.', {
            status: 403,
            isNetworkError: false,
            isTimeout: false,
          }),
        ),
    };

    const decision = await evaluateStartupGate({
      localStore: store,
      api,
      appVersionCode: 1,
    });

    expect(store.clearActiveSession).toHaveBeenCalledTimes(1);
    expect(await store.getActiveSession()).toBeNull();
    expect(decision.outcome).toBe('AUTO_CLOSE');
    expect(decision.reasonCode).toBe('AUTH_REVOKED');
    expect(decision.message).toContain('dinonaktifkan');
  });

  it('first-time launch with valid online policy returns REQUIRE_LOGIN', async () => {
    const store = createMemoryGateStore({ session: null, policy: null });
    const policy = makePolicy({ requireInviteCode: true });
    const api: Pick<GateApiClient, 'fetchPolicy' | 'verifySession'> = {
      fetchPolicy: vi.fn().mockResolvedValue(policy),
      verifySession: vi.fn(),
    };

    const decision = await evaluateStartupGate({
      localStore: store,
      api,
      appVersionCode: 1,
    });

    expect(api.fetchPolicy).toHaveBeenCalledWith(8000);
    expect(store.saveCachedPolicy).toHaveBeenCalledWith(policy);
    expect(decision.outcome).toBe('REQUIRE_LOGIN');
    expect(decision.policy).toEqual(policy);
  });

  it('gateApi handles verifySession Authorization header and resetPassword server shape', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            valid: true,
            token: 'fresh-tok',
            user: { userId: 'u1', username: 'ani', displayName: 'Ani' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            recoveryCode: 'NEW-RECOV-9999',
            message: 'Kata sandi berhasil diperbarui.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const api = createGateApiClient('https://gate.example.test/', fetchMock as unknown as typeof fetch);

    const verified = await api.verifySession('old-tok', 3000);
    expect(verified.token).toBe('fresh-tok');
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://gate.example.test/api/auth/verify',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer old-tok',
        }),
      }),
    );

    const resetRes = await api.resetPassword({
      username: 'ani',
      recoveryCode: 'OLD-CODE-1234',
      newPassword: 'password123',
    });
    expect(resetRes.reset).toBe(true);
    expect(resetRes.newRecoveryCode).toBe('NEW-RECOV-9999');
  });
});
