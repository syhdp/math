import type { AppPolicy } from '@mathquest/shared';

const DEFAULT_API_BASE_URL = 'http://10.0.2.2:8787';
const DEFAULT_AUTH_TIMEOUT_MS = 8000;

export interface GatePublicUser {
  userId: string;
  username: string;
  displayName: string;
  email?: string | null;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: GatePublicUser;
}

export interface RegisterRequest {
  username: string;
  password: string;
  displayName: string;
  email?: string;
  inviteCode?: string;
}

export interface RegisterResponse {
  token: string;
  recoveryCode: string;
  user: GatePublicUser;
}

export interface VerifySessionResponse {
  valid: boolean;
  token: string;
  user: GatePublicUser;
}

export interface ResetPasswordRequest {
  username: string;
  recoveryCode: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  reset: boolean;
  newRecoveryCode: string;
  message: string;
}

export interface GateApiClient {
  fetchPolicy(timeoutMs: number): Promise<AppPolicy>;
  login(input: LoginRequest, timeoutMs?: number): Promise<LoginResponse>;
  register(input: RegisterRequest, timeoutMs?: number): Promise<RegisterResponse>;
  verifySession(token: string, timeoutMs: number): Promise<VerifySessionResponse>;
  resetPassword(input: ResetPasswordRequest, timeoutMs?: number): Promise<ResetPasswordResponse>;
}

/** Structured error raised by `GateApiClient` distinguishing auth rejections from network/timeouts. */
export class GateApiError extends Error {
  readonly status?: number;
  readonly isNetworkError: boolean;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    options: { status?: number; isNetworkError?: boolean; isTimeout?: boolean } = {},
  ) {
    super(message);
    this.name = 'GateApiError';
    this.status = options.status;
    this.isNetworkError = options.isNetworkError ?? false;
    this.isTimeout = options.isTimeout ?? false;
  }
}

function resolveDefaultBaseUrl(): string {
  const envUrl = import.meta.env?.VITE_API_BASE_URL;
  const raw = typeof envUrl === 'string' && envUrl.trim().length > 0 ? envUrl.trim() : DEFAULT_API_BASE_URL;
  return raw.replace(/\/+$/, '');
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: unknown; message?: unknown };
    if (typeof payload.error === 'string' && payload.error.trim().length > 0) {
      return payload.error;
    }
    if (typeof payload.message === 'string' && payload.message.trim().length > 0) {
      return payload.message;
    }
  } catch {
    // Fall back to generic Indonesian message when response body is not JSON
  }
  return `Permintaan gagal dengan status ${response.status}.`;
}

/**
 * Create an HTTP client for the MathQuest Startup Gate server with `AbortController` timeouts.
 */
export function createGateApiClient(
  baseUrl: string = resolveDefaultBaseUrl(),
  fetchImpl: typeof fetch = globalThis.fetch.bind(globalThis),
): GateApiClient {
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');

  async function requestJson<T>(
    path: string,
    init: RequestInit,
    timeoutMs: number,
  ): Promise<T> {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      const response = await fetchImpl(`${normalizedBaseUrl}${path}`, {
        ...init,
        signal: controller.signal,
      });

      if (!response.ok) {
        const message = await parseErrorMessage(response);
        throw new GateApiError(message, {
          status: response.status,
          isNetworkError: response.status >= 500,
          isTimeout: false,
        });
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof GateApiError) {
        throw error;
      }
      const isAbort = error instanceof Error && error.name === 'AbortError';
      throw new GateApiError(
        timedOut || isAbort
          ? 'Koneksi ke server melebihi batas waktu.'
          : 'Tidak dapat terhubung ke server. Periksa koneksi internet kamu.',
        {
          isNetworkError: true,
          isTimeout: timedOut || isAbort,
        },
      );
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    fetchPolicy(timeoutMs) {
      return requestJson<AppPolicy>('/api/policy', { method: 'GET' }, timeoutMs);
    },

    login(input, timeoutMs = DEFAULT_AUTH_TIMEOUT_MS) {
      return requestJson<LoginResponse>(
        '/api/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        },
        timeoutMs,
      );
    },

    register(input, timeoutMs = DEFAULT_AUTH_TIMEOUT_MS) {
      return requestJson<RegisterResponse>(
        '/api/auth/register',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        },
        timeoutMs,
      );
    },

    verifySession(token, timeoutMs) {
      return requestJson<VerifySessionResponse>(
        '/api/auth/verify',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
        timeoutMs,
      );
    },

    async resetPassword(input, timeoutMs = DEFAULT_AUTH_TIMEOUT_MS) {
      const raw = await requestJson<{
        reset?: boolean;
        success?: boolean;
        newRecoveryCode?: string;
        recoveryCode?: string;
        message?: string;
      }>(
        '/api/auth/reset-password',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        },
        timeoutMs,
      );

      return {
        reset: Boolean(raw.reset ?? raw.success),
        newRecoveryCode: raw.newRecoveryCode ?? raw.recoveryCode ?? '',
        message: raw.message ?? 'Kata sandi berhasil diperbarui.',
      };
    },
  };
}
