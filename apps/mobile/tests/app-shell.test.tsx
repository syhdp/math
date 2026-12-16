import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getInfoMock = vi.fn();
const exitAppMock = vi.fn().mockResolvedValue(undefined);
const isNativePlatformMock = vi.fn();

vi.mock('@capacitor/app', () => ({
  App: {
    getInfo: () => getInfoMock(),
    exitApp: () => exitAppMock(),
  },
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => isNativePlatformMock(),
  },
}));

import { App } from '../src/App';
import { AutoCloseScreen } from '../src/gate/AutoCloseScreen';
import { StartupGateScreen } from '../src/gate/StartupGateScreen';
import { ZoneProvider } from '../src/theme/ZoneProvider';
import { useAppStore } from '../src/store/useAppStore';

describe('App root shell native version resolution and safe-area classes', () => {
  beforeEach(async () => {
    getInfoMock.mockReset();
    exitAppMock.mockReset().mockResolvedValue(undefined);
    isNativePlatformMock.mockReset().mockReturnValue(false);
    await useAppStore.getState().switchAccount();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('waits for Capacitor App.getInfo().build when running natively without explicit appVersionCode prop', async () => {
    isNativePlatformMock.mockReturnValue(true);

    let resolveInfo!: (info: { build: string; version: string; id: string; name: string }) => void;
    getInfoMock.mockReturnValue(
      new Promise((resolve) => {
        resolveInfo = resolve;
      }),
    );

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          minSupportedVersionCode: 42,
          latestVersionCode: 42,
          latestVersionName: '1.4.2',
          requireOnlineEveryLaunch: false,
          requireInviteCode: false,
          maintenanceMode: false,
          policyMessage: '',
          updateUrl: '',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    // Must wait for App.getInfo() before calling StartupGate policy fetch
    expect(getInfoMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();

    resolveInfo({
      build: '42',
      version: '1.4.2',
      id: 'id.mathquest.app',
      name: 'MathQuest ID',
    });

    // With resolved appVersionCode=42 and minSupportedVersionCode=42, StartupGate reaches auth tabs (not VERSION_OUTDATED)
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Masuk/i })).toBeInTheDocument();
    });
    expect(screen.queryByText(/Pembaruan Aplikasi Diperlukan/i)).not.toBeInTheDocument();
  });

  it('uses explicit appVersionCode prop synchronously without calling App.getInfo()', async () => {
    isNativePlatformMock.mockReturnValue(true);

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          minSupportedVersionCode: 5,
          latestVersionCode: 5,
          latestVersionName: '1.0.5',
          requireOnlineEveryLaunch: false,
          requireInviteCode: false,
          maintenanceMode: false,
          policyMessage: 'Perlu pembaruan.',
          updateUrl: '',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<App appVersionCode={2} />);

    expect(getInfoMock).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByText(/Pembaruan Aplikasi Diperlukan/i)).toBeInTheDocument();
    });
  });

  it('applies safe-area padding classes on root header and bottom navigation', async () => {
    useAppStore.setState({
      session: {
        token: 'tok-safe',
        userId: 'u-safe',
        username: 'safe_user',
        displayName: 'Safe User',
        activatedAt: '2026-12-16T01:00:00.000Z',
        lastVerifiedAt: '2026-12-16T01:00:00.000Z',
      },
      profile: {
        userId: 'u-safe',
        displayName: 'Safe User',
        age: 11,
        activeZone: 'petualang',
        avatarConfig: { baseId: 'garuda', accessories: [] },
        totalXp: 0,
        level: 1,
        coins: 0,
        currentStreak: 0,
        streakFreezes: 0,
        lastStudyDate: null,
        updatedAt: '2026-12-16T01:00:00.000Z',
      },
      progressMap: {},
    });

    render(<App appVersionCode={1} />);

    const header = screen.getByTestId('app-top-header');
    const nav = screen.getByRole('navigation', { name: 'Navigasi Utama' });
    expect(header.className).toContain('pt-safe');
    expect(nav.className).toContain('pb-safe');

    cleanup();
    const { container: autoCloseContainer } = render(
      <ZoneProvider zone="petualang">
        <AutoCloseScreen reasonCode="MAINTENANCE" message="Pemeliharaan." />
      </ZoneProvider>,
    );
    const autoCloseMain = autoCloseContainer.querySelector('main');
    expect(autoCloseMain?.className).toContain('pt-safe');
    expect(autoCloseMain?.className).toContain('pb-safe');

    cleanup();
    const { container: gateContainer } = render(
      <ZoneProvider zone="petualang">
        <StartupGateScreen
          onAuthenticated={vi.fn()}
          gateApi={{
            fetchPolicy: vi.fn().mockResolvedValue({
              minSupportedVersionCode: 1,
              latestVersionCode: 1,
              latestVersionName: '1.0.0',
              requireOnlineEveryLaunch: false,
              requireInviteCode: false,
              maintenanceMode: false,
              policyMessage: '',
              updateUrl: '',
            }),
            login: vi.fn(),
            register: vi.fn(),
            verifySession: vi.fn(),
            resetPassword: vi.fn(),
          }}
        />
      </ZoneProvider>,
    );
    const gateMain = gateContainer.querySelector('main');
    expect(gateMain?.className).toContain('pt-safe');
    expect(gateMain?.className).toContain('pb-safe');
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Masuk/i })).toBeInTheDocument();
    });
  });
});
