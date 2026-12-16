import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppPolicy, AuthSession } from '@mathquest/shared';
import { GateApiError, type GateApiClient } from '../src/gate/gateApi';
import type { GateLocalStore } from '../src/gate/startupGate';
import { AutoCloseScreen } from '../src/gate/AutoCloseScreen';
import { StartupGateScreen } from '../src/gate/StartupGateScreen';
import { localStore } from '../src/storage/localStore';
import { useAppStore } from '../src/store/useAppStore';

const exitAppMock = vi.fn().mockResolvedValue(undefined);

vi.mock('@capacitor/app', () => ({
  App: {
    exitApp: () => exitAppMock(),
  },
}));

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

function createMockApi(overrides: Partial<GateApiClient> = {}): GateApiClient {
  return {
    fetchPolicy: vi.fn().mockResolvedValue(makePolicy()),
    login: vi.fn(),
    register: vi.fn(),
    verifySession: vi.fn(),
    resetPassword: vi.fn(),
    ...overrides,
  };
}

describe('AutoCloseScreen & StartupGateScreen UI', () => {
  beforeEach(() => {
    exitAppMock.mockReset();
    exitAppMock.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('AutoCloseScreen renders Indonesian message, counts down 3s, and invokes App.exitApp() once', async () => {
    vi.useFakeTimers();

    render(
      <AutoCloseScreen
        reasonCode="OFFLINE_REQUIRED"
        message="Koneksi internet diperlukan untuk membuka aplikasi."
      />,
    );

    expect(screen.getByText('Koneksi internet diperlukan untuk membuka aplikasi.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tutup Aplikasi Sekarang' })).toBeInTheDocument();
    expect(screen.getByText(/3 detik/i)).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(exitAppMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(exitAppMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(exitAppMock).toHaveBeenCalledTimes(1);
  });

  it('AutoCloseScreen exits immediately when "Tutup Aplikasi Sekarang" is clicked without double-firing', async () => {
    vi.useFakeTimers();

    render(
      <AutoCloseScreen
        reasonCode="MAINTENANCE"
        message="Server sedang dalam pemeliharaan."
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Tutup Aplikasi Sekarang' }));
    expect(exitAppMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(exitAppMock).toHaveBeenCalledTimes(1);
  });

  it('AutoCloseScreen VERSION_OUTDATED with updateUrl renders Unduh Pembaruan & Salin Tautan and uses 5s countdown', async () => {
    vi.useFakeTimers();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    render(
      <AutoCloseScreen
        reasonCode="VERSION_OUTDATED"
        message="Versi aplikasi sudah usang. Unduh versi terbaru."
        updateUrl="https://mathquest.id/apk/latest"
      />,
    );

    expect(screen.getByText(/5 detik/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Unduh Pembaruan/i })).toBeInTheDocument();
    const copyButton = screen.getByRole('button', { name: /Salin Tautan/i });
    expect(copyButton).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(copyButton);
    });
    expect(writeTextMock).toHaveBeenCalledWith('https://mathquest.id/apk/latest');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(exitAppMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(exitAppMock).toHaveBeenCalledTimes(1);
  });

  it('StartupGateScreen enforces max 5 failed password attempts before transitioning to AutoCloseScreen (LOGIN_MAX_RETRIES)', async () => {
    const store = createMemoryGateStore({ session: null, policy: null });
    const api = createMockApi({
      fetchPolicy: vi.fn().mockResolvedValue(makePolicy()),
      login: vi.fn().mockRejectedValue(
        new GateApiError('Username atau kata sandi salah.', {
          status: 401,
          isNetworkError: false,
          isTimeout: false,
        }),
      ),
    });
    const onAuthenticated = vi.fn();

    render(
      <StartupGateScreen
        onAuthenticated={onAuthenticated}
        gateApi={api}
        store={store}
      />,
    );

    const identifierInput = await screen.findByLabelText(/Username atau Email/i);
    const passwordInput = screen.getByLabelText(/Kata Sandi/i);
    const submitButton = screen.getByRole('button', { name: /^Masuk$/i });

    fireEvent.change(identifierInput, { target: { value: 'budi' } });
    fireEvent.change(passwordInput, { target: { value: 'salah123' } });

    for (let attempt = 1; attempt <= 4; attempt++) {
      await act(async () => {
        fireEvent.click(submitButton);
      });
      expect(await screen.findByText(/Username atau kata sandi salah\./i)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Tutup Aplikasi Sekarang' })).not.toBeInTheDocument();
    }

    await act(async () => {
      fireEvent.click(submitButton);
    });

    expect(await screen.findByRole('button', { name: 'Tutup Aplikasi Sekarang' })).toBeInTheDocument();
    expect(screen.getByText(/5 kali/i)).toBeInTheDocument();
    expect(onAuthenticated).not.toHaveBeenCalled();
  });

  it('StartupGateScreen registration shows invite code only when required, displays one-time recoveryCode modal, and gates onAuthenticated on confirmation', async () => {
    const store = createMemoryGateStore({ session: null, policy: null });
    const api = createMockApi({
      fetchPolicy: vi.fn().mockResolvedValue(makePolicy({ requireInviteCode: true })),
      register: vi.fn().mockResolvedValue({
        token: 'reg-jwt-123',
        recoveryCode: 'MQ-ABCD-EFGH-1234',
        user: {
          userId: 'user-reg-1',
          username: 'siti_pintar',
          displayName: 'Siti',
        },
      }),
    });
    const onAuthenticated = vi.fn();

    render(
      <StartupGateScreen
        onAuthenticated={onAuthenticated}
        gateApi={api}
        store={store}
      />,
    );

    const registerTab = await screen.findByRole('tab', { name: /Daftar/i });
    fireEvent.click(registerTab);

    expect(screen.getByLabelText(/Kode Undangan/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Username$/i), { target: { value: 'siti_pintar' } });
    fireEvent.change(screen.getByLabelText(/Nama Panggilan/i), { target: { value: 'Siti' } });
    fireEvent.change(screen.getByLabelText(/^Kata Sandi$/i), { target: { value: 'rahasia123' } });
    fireEvent.change(screen.getByLabelText(/Kode Undangan/i), { target: { value: 'KELAS-5A' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Daftar Akun/i }));
    });

    expect(api.register).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'siti_pintar',
        displayName: 'Siti',
        password: 'rahasia123',
        inviteCode: 'KELAS-5A',
      }),
    );

    expect(await screen.findByText('MQ-ABCD-EFGH-1234')).toBeInTheDocument();
    expect(onAuthenticated).not.toHaveBeenCalled();

    const confirmBtn = screen.getByRole('button', { name: 'Saya Sudah Simpan Kode' });
    await act(async () => {
      fireEvent.click(confirmBtn);
    });

    expect(store.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        token: 'reg-jwt-123',
        userId: 'user-reg-1',
        username: 'siti_pintar',
        displayName: 'Siti',
      }),
    );
    expect(onAuthenticated).toHaveBeenCalledTimes(1);
  });

  it('StartupGateScreen reset-password flow shows new recoveryCode modal and returns to login tab upon confirmation', async () => {
    const store = createMemoryGateStore({ session: null, policy: null });
    const api = createMockApi({
      fetchPolicy: vi.fn().mockResolvedValue(makePolicy({ requireInviteCode: false })),
      resetPassword: vi.fn().mockResolvedValue({
        reset: true,
        newRecoveryCode: 'MQ-NEW-9988-7766',
        message: 'Kata sandi berhasil diperbarui.',
      }),
    });
    const onAuthenticated = vi.fn();

    render(
      <StartupGateScreen
        onAuthenticated={onAuthenticated}
        gateApi={api}
        store={store}
      />,
    );

    const resetTab = await screen.findByRole('tab', { name: /Lupa Sandi/i });
    fireEvent.click(resetTab);

    fireEvent.change(screen.getByLabelText(/^Username$/i), { target: { value: 'siti_pintar' } });
    fireEvent.change(screen.getByLabelText(/Kode Pemulihan/i), { target: { value: 'MQ-OLD-1122-3344' } });
    fireEvent.change(screen.getByLabelText(/Kata Sandi Baru/i), { target: { value: 'sandibaru99' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Reset Kata Sandi/i }));
    });

    expect(await screen.findByText('MQ-NEW-9988-7766')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Saya Sudah Simpan Kode' }));
    });

    expect(screen.getByLabelText(/Username atau Email/i)).toHaveValue('siti_pintar');
    expect(onAuthenticated).not.toHaveBeenCalled();
  });

  it('StartupGateScreen does not reset gate or discard form state when parent re-renders with a new inline onAuthenticated callback', async () => {
    const store = createMemoryGateStore({ session: null, policy: null });
    const fetchPolicy = vi.fn().mockResolvedValue(makePolicy());
    const login = vi.fn().mockResolvedValue({
      token: 'jwt-re-render',
      user: {
        userId: 'user-1',
        username: 'budi',
        displayName: 'Budi',
      },
    });
    const api = createMockApi({ fetchPolicy, login });

    const firstCb = vi.fn();
    const secondCb = vi.fn();

    const { rerender } = render(
      <StartupGateScreen
        onAuthenticated={(session) => firstCb(session)}
        gateApi={api}
        store={store}
      />,
    );

    const identifierInput = await screen.findByLabelText(/Username atau Email/i);
    fireEvent.change(identifierInput, { target: { value: 'budi' } });
    expect(fetchPolicy).toHaveBeenCalledTimes(1);

    rerender(
      <StartupGateScreen
        onAuthenticated={(session) => secondCb(session)}
        gateApi={api}
        store={store}
      />,
    );

    expect(fetchPolicy).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/Username atau Email/i)).toHaveValue('budi');

    fireEvent.change(screen.getByLabelText(/Kata Sandi/i), { target: { value: 'rahasia123' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Masuk$/i }));
    });

    expect(firstCb).not.toHaveBeenCalled();
    expect(secondCb).toHaveBeenCalledTimes(1);
  });

  it('StartupGateScreen does not count network or timeout errors toward the 5-attempt password lockout', async () => {
    const store = createMemoryGateStore({ session: null, policy: null });
    const login = vi
      .fn()
      .mockRejectedValueOnce(new GateApiError('Gagal terhubung ke server.', { isNetworkError: true }))
      .mockRejectedValueOnce(new GateApiError('Permintaan melebihi batas waktu.', { isTimeout: true }))
      .mockRejectedValueOnce(new GateApiError('Gagal terhubung ke server.', { isNetworkError: true }))
      .mockRejectedValueOnce(new GateApiError('Permintaan melebihi batas waktu.', { isTimeout: true }))
      .mockRejectedValueOnce(new GateApiError('Gagal terhubung ke server.', { isNetworkError: true }))
      .mockRejectedValueOnce(
        new GateApiError('Username atau kata sandi salah.', {
          status: 401,
          isNetworkError: false,
          isTimeout: false,
        }),
      )
      .mockResolvedValueOnce({
        token: 'jwt-recovered',
        user: {
          userId: 'user-2',
          username: 'ani',
          displayName: 'Ani',
        },
      });
    const api = createMockApi({
      fetchPolicy: vi.fn().mockResolvedValue(makePolicy()),
      login,
    });
    const onAuthenticated = vi.fn();

    render(
      <StartupGateScreen
        onAuthenticated={onAuthenticated}
        gateApi={api}
        store={store}
      />,
    );

    const identifierInput = await screen.findByLabelText(/Username atau Email/i);
    const passwordInput = screen.getByLabelText(/Kata Sandi/i);
    const submitButton = screen.getByRole('button', { name: /^Masuk$/i });

    fireEvent.change(identifierInput, { target: { value: 'ani' } });
    fireEvent.change(passwordInput, { target: { value: 'sandi123' } });

    for (let i = 0; i < 5; i++) {
      await act(async () => {
        fireEvent.click(submitButton);
      });
      expect(screen.queryByRole('button', { name: 'Tutup Aplikasi Sekarang' })).not.toBeInTheDocument();
      expect(screen.queryByText(/Sisa percobaan/i)).not.toBeInTheDocument();
    }

    // 1st real auth error should still have 4 remaining attempts (5 - 1)
    await act(async () => {
      fireEvent.click(submitButton);
    });
    expect(await screen.findByText(/Sisa percobaan: 4 dari 5/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tutup Aplikasi Sekarang' })).not.toBeInTheDocument();

    // Retry once online & valid succeeds
    await act(async () => {
      fireEvent.click(submitButton);
    });
    expect(onAuthenticated).toHaveBeenCalledTimes(1);
  });

  it('StartupGateScreen transitions cleanly out of checking state when loadUserData fails in runGate', async () => {
    const existingSession: AuthSession = {
      token: 'tok-cached',
      userId: 'user-cached',
      username: 'cached_user',
      displayName: 'Cached User',
      activatedAt: '2026-12-16T01:00:00.000Z',
      lastVerifiedAt: '2026-12-16T01:00:00.000Z',
    };
    await localStore.saveSession(existingSession);

    const loadSpy = vi
      .spyOn(useAppStore.getState(), 'loadUserData')
      .mockRejectedValueOnce(new Error('Dexie read failed'));

    const api = createMockApi({
      fetchPolicy: vi.fn().mockResolvedValue(makePolicy()),
      verifySession: vi.fn().mockResolvedValue({
        valid: true,
        user: {
          userId: 'user-cached',
          username: 'cached_user',
          displayName: 'Cached User',
        },
      }),
    });
    const onAuthenticated = vi.fn();

    render(<StartupGateScreen onAuthenticated={onAuthenticated} gateApi={api} />);

    await waitFor(() => {
      expect(screen.queryByText(/Memeriksa akses/i)).not.toBeInTheDocument();
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/Dexie read failed/i);
    expect(onAuthenticated).not.toHaveBeenCalled();
    expect(loadSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        token: existingSession.token,
        userId: existingSession.userId,
        username: existingSession.username,
      }),
    );
  });

  it('StartupGateScreen keeps recoveryModal visible with error alert when saveSession fails and succeeds on retry', async () => {
    const store = createMemoryGateStore({ session: null, policy: null });
    vi.mocked(store.saveSession)
      .mockRejectedValueOnce(new Error('Gagal menulis ke penyimpanan lokal'))
      .mockResolvedValue(undefined);

    const api = createMockApi({
      fetchPolicy: vi.fn().mockResolvedValue(makePolicy()),
      register: vi.fn().mockResolvedValue({
        token: 'reg-jwt-retry',
        recoveryCode: 'MQ-RETRY-1111-2222',
        user: {
          userId: 'user-retry',
          username: 'retry_user',
          displayName: 'Retry User',
        },
      }),
    });
    const onAuthenticated = vi.fn();

    render(<StartupGateScreen onAuthenticated={onAuthenticated} gateApi={api} store={store} />);

    fireEvent.click(await screen.findByRole('tab', { name: /Daftar/i }));
    fireEvent.change(screen.getByLabelText(/^Username$/i), { target: { value: 'retry_user' } });
    fireEvent.change(screen.getByLabelText(/Nama Panggilan/i), { target: { value: 'Retry User' } });
    fireEvent.change(screen.getByLabelText(/^Kata Sandi$/i), { target: { value: 'rahasia123' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Daftar Akun/i }));
    });

    expect(await screen.findByText('MQ-RETRY-1111-2222')).toBeInTheDocument();

    // First confirmation fails in saveSession -> modal MUST stay visible with alert
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Saya Sudah Simpan Kode' }));
    });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('MQ-RETRY-1111-2222')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Gagal menulis ke penyimpanan lokal/i);
    expect(onAuthenticated).not.toHaveBeenCalled();

    // Retry succeeds -> modal closes and authenticates
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Saya Sudah Simpan Kode' }));
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(onAuthenticated).toHaveBeenCalledTimes(1);
  });
});
