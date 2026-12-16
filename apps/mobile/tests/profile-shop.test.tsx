import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthSession, TopicProgress, UserProfile } from '@mathquest/shared';
import { ZoneProvider } from '../src/theme/ZoneProvider';
import { localStore } from '../src/storage/localStore';
import { useAppStore } from '../src/store/useAppStore';
import { SHOP_ITEMS, getAvatarTier } from '../src/features/profile/avatarCatalog';
import { ProfileHubScreen } from '../src/features/profile/ProfileHubScreen';
import { AvatarShopScreen } from '../src/features/profile/AvatarShopScreen';
import { SettingsScreen } from '../src/features/profile/SettingsScreen';
import { DailyReviewBanner } from '../src/features/map/DailyReviewBanner';

function makeSession(userId = 'u-profile-test'): AuthSession {
  return {
    token: `tok-${userId}`,
    userId,
    username: userId,
    displayName: 'Bintang Pelajar',
    activatedAt: '2026-12-16T01:00:00.000Z',
    lastVerifiedAt: '2026-12-16T01:00:00.000Z',
  };
}

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    userId: 'u-profile-test',
    displayName: 'Bintang Pelajar',
    age: 12,
    activeZone: 'petualang',
    avatarConfig: { baseId: 'garuda', accessories: [] },
    totalXp: 150,
    level: 3,
    coins: 120,
    currentStreak: 4,
    streakFreezes: 0,
    lastStudyDate: '2026-12-16',
    updatedAt: '2026-12-16T01:00:00.000Z',
    ...overrides,
  };
}

function makeProgress(
  topicId: string,
  chapterId: string,
  nextReviewAt: number | null,
  overrides: Partial<TopicProgress> = {},
): TopicProgress {
  return {
    userId: 'u-profile-test',
    chapterId,
    topicId,
    status: 'mastered',
    exploreDone: true,
    learnDone: true,
    masteryScore: 85,
    bestStars: 3,
    nextReviewAt,
    updatedAt: '2026-12-16T01:00:00.000Z',
    ...overrides,
  };
}

describe('Task 9: RPG Progression Hub, Avatar Shop, Daily Streak & Spaced-Repetition Reviews', () => {
  beforeEach(async () => {
    await useAppStore.getState().switchAccount();
    useAppStore.getState().setTtsEnabled(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('buys Streak Freeze for 50 coins (120 -> 70, streakFreezes 0 -> 1) and disables purchase when coins === 20', async () => {
    const session = makeSession('u-freeze-rich');
    const richProfile = makeProfile({
      userId: 'u-freeze-rich',
      coins: 120,
      streakFreezes: 0,
    });
    await localStore.saveSession(session);
    await localStore.saveProfile(richProfile);
    useAppStore.setState({ session, profile: richProfile, progressMap: {} });

    const { rerender } = render(
      <ZoneProvider zone="petualang">
        <AvatarShopScreen onBack={vi.fn()} />
      </ZoneProvider>,
    );

    const freezeCard = screen.getByTestId('shop-item-streak-freeze');
    const buyFreezeBtn = within(freezeCard).getByRole('button', { name: /Beli/i });
    expect(buyFreezeBtn).toBeEnabled();

    await act(async () => {
      fireEvent.click(buyFreezeBtn);
    });

    await waitFor(() => {
      expect(useAppStore.getState().profile?.coins).toBe(70);
      expect(useAppStore.getState().profile?.streakFreezes).toBe(1);
    });

    const persistedProfile = await localStore.getProfile('u-freeze-rich');
    expect(persistedProfile?.coins).toBe(70);
    expect(persistedProfile?.streakFreezes).toBe(1);

    await waitFor(async () => {
      const events = await localStore.getActivityEvents('u-freeze-rich');
      expect(
        events.some((e) => e.type === 'shop_purchase' && e.payload?.itemId === 'streak-freeze'),
      ).toBe(true);
    });

    // Now test insufficient coins (coins === 20)
    const poorProfile = makeProfile({
      userId: 'u-freeze-poor',
      coins: 20,
      streakFreezes: 0,
    });
    await localStore.saveProfile(poorProfile);
    act(() => {
      useAppStore.setState({
        session: makeSession('u-freeze-poor'),
        profile: poorProfile,
        progressMap: {},
      });
    });

    rerender(
      <ZoneProvider zone="petualang">
        <AvatarShopScreen onBack={vi.fn()} />
      </ZoneProvider>,
    );

    const poorFreezeCard = screen.getByTestId('shop-item-streak-freeze');
    const disabledBuyBtn = within(poorFreezeCard).getByRole('button', { name: /Beli/i });
    expect(disabledBuyBtn).toBeDisabled();

    fireEvent.click(disabledBuyBtn);
    expect(useAppStore.getState().profile?.coins).toBe(20);
    expect(useAppStore.getState().profile?.streakFreezes).toBe(0);
  });

  it('buys an avatar cosmetic accessory once, appends to avatarConfig.accessories, and toggles equip without recharging coins', async () => {
    const accessory = SHOP_ITEMS.find((item) => item.kind === 'accessory');
    expect(accessory).toBeDefined();
    if (!accessory) return;

    const session = makeSession('u-cosmetic');
    const profile = makeProfile({
      userId: 'u-cosmetic',
      coins: 200,
      avatarConfig: { baseId: 'garuda', accessories: [] },
    });
    await localStore.saveSession(session);
    await localStore.saveProfile(profile);
    useAppStore.setState({ session, profile, progressMap: {} });

    render(
      <ZoneProvider zone="petualang">
        <AvatarShopScreen onBack={vi.fn()} />
      </ZoneProvider>,
    );

    const card = screen.getByTestId(`shop-item-${accessory.id}`);
    const buyBtn = within(card).getByRole('button', { name: /Beli/i });
    expect(buyBtn).toBeEnabled();

    await act(async () => {
      fireEvent.click(buyBtn);
    });

    const expectedCoinsAfterBuy = 200 - accessory.priceCoins;
    await waitFor(() => {
      expect(useAppStore.getState().profile?.coins).toBe(expectedCoinsAfterBuy);
      expect(useAppStore.getState().profile?.avatarConfig.accessories).toContain(accessory.id);
    });

    // Toggle unequip ("Lepas") -> should NOT recharge or refund coins
    const unequipBtn = within(card).getByRole('button', { name: /Lepas/i });
    await act(async () => {
      fireEvent.click(unequipBtn);
    });

    await waitFor(() => {
      expect(useAppStore.getState().profile?.avatarConfig.accessories).not.toContain(accessory.id);
    });
    expect(useAppStore.getState().profile?.coins).toBe(expectedCoinsAfterBuy);

    // Toggle equip ("Pakai") -> should NOT recharge coins
    const equipBtn = within(card).getByRole('button', { name: /Pakai/i });
    await act(async () => {
      fireEvent.click(equipBtn);
    });

    await waitFor(() => {
      expect(useAppStore.getState().profile?.avatarConfig.accessories).toContain(accessory.id);
    });
    expect(useAppStore.getState().profile?.coins).toBe(expectedCoinsAfterBuy);

    const events = await localStore.getActivityEvents('u-cosmetic');
    const accessoryPurchases = events.filter(
      (e) => e.type === 'shop_purchase' && e.payload?.itemId === accessory.id,
    );
    expect(accessoryPurchases).toHaveLength(1);
  });

  it('switches zone from petualang to master in SettingsScreen without altering XP, coins, or progressMap, toggles TTS, and handles Keluar / Ganti Akun', async () => {
    const session = makeSession('u-settings');
    const profile = makeProfile({
      userId: 'u-settings',
      activeZone: 'petualang',
      totalXp: 420,
      coins: 95,
    });
    const initialProgress: Record<string, TopicProgress> = {
      'w1-c1-t1': makeProgress('w1-c1-t1', 'w1-c1', null, { userId: 'u-settings' }),
    };

    await localStore.saveSession(session);
    await localStore.saveProfile(profile);
    useAppStore.setState({
      session,
      profile,
      progressMap: initialProgress,
      ttsEnabled: true,
    });

    const onSwitchedAccount = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <SettingsScreen onSwitchedAccount={onSwitchedAccount} />
      </ZoneProvider>,
    );

    const masterBtn = screen.getByRole('button', { name: /Zona Master/i });
    await act(async () => {
      fireEvent.click(masterBtn);
    });

    await waitFor(() => {
      expect(useAppStore.getState().profile?.activeZone).toBe('master');
    });
    expect(useAppStore.getState().profile?.totalXp).toBe(420);
    expect(useAppStore.getState().profile?.coins).toBe(95);
    expect(useAppStore.getState().progressMap).toEqual(initialProgress);

    // TTS toggle
    const ttsSwitch = screen.getByRole('switch');
    expect(ttsSwitch).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(ttsSwitch);
    expect(useAppStore.getState().ttsEnabled).toBe(false);

    // Switch Account
    const switchBtn = screen.getByRole('button', { name: /Keluar \/ Ganti Akun/i });
    await act(async () => {
      fireEvent.click(switchBtn);
    });

    await waitFor(() => {
      expect(useAppStore.getState().session).toBeNull();
      expect(useAppStore.getState().profile).toBeNull();
      expect(onSwitchedAccount).toHaveBeenCalledTimes(1);
    });
  });

  it('renders DailyReviewBanner only for topics with nextReviewAt <= nowMs sorted oldest-due first and triggers onStartReview', () => {
    const nowMs = 1_700_000_000_000;
    const progressMap: Record<string, TopicProgress> = {
      'w1-c1-t1': makeProgress('w1-c1-t1', 'w1-c1', nowMs - 10_000), // older due
      'w2-c1-t1': makeProgress('w2-c1-t1', 'w2-c1', nowMs), // due exactly at nowMs
      'w3-c1-t1': makeProgress('w3-c1-t1', 'w3-c1', nowMs + 60_000), // future -> excluded
      'w4-c1-t1': makeProgress('w4-c1-t1', 'w4-c1', null), // null -> excluded
    };

    useAppStore.setState({
      session: makeSession(),
      profile: makeProfile(),
      progressMap,
    });

    const onStartReview = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <DailyReviewBanner nowMs={nowMs} onStartReview={onStartReview} />
      </ZoneProvider>,
    );

    const banner = screen.getByTestId('daily-review-banner');
    const items = within(banner).getAllByTestId('due-review-item');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveAttribute('data-topic-id', 'w1-c1-t1');
    expect(items[1]).toHaveAttribute('data-topic-id', 'w2-c1-t1');

    const reviewButtons = within(banner).getAllByRole('button', { name: /Ulas Sekarang/i });
    fireEvent.click(reviewButtons[0]);
    expect(onStartReview).toHaveBeenCalledWith('w1-c1-t1', 'w1-c1');
  });

  it('renders ProfileHubScreen with evolving SVG avatar, rank, XP bar, stats, cilik >=56px targets, and opens shop', () => {
    expect(getAvatarTier(1).tier).toBe(1);
    expect(getAvatarTier(20).tier).toBe(2);
    expect(getAvatarTier(50).tier).toBe(3);
    expect(getAvatarTier(80).tier).toBe(4);
    expect(getAvatarTier(100).tier).toBe(5);

    const profile = makeProfile({
      activeZone: 'cilik',
      age: 7,
      level: 22,
      totalXp: 11_500,
      coins: 340,
      currentStreak: 9,
      streakFreezes: 2,
      avatarConfig: { baseId: 'garuda', accessories: ['crown-nusantara'] },
    });

    useAppStore.setState({
      session: makeSession(),
      profile,
      progressMap: {
        'w1-c1-t1': makeProgress('w1-c1-t1', 'w1-c1', null),
        'w1-c1-t2': makeProgress('w1-c1-t2', 'w1-c1', null, { status: 'placed_out' }),
        'w1-c1-t3': makeProgress('w1-c1-t3', 'w1-c1', null, { status: 'in_progress' }),
      },
    });

    const onOpenShop = vi.fn();

    render(
      <ZoneProvider zone="cilik">
        <ProfileHubScreen onOpenShop={onOpenShop} />
      </ZoneProvider>,
    );

    expect(screen.getByTestId('avatar-svg')).toBeInTheDocument();
    expect(screen.getByText(/Level 22/i)).toBeInTheDocument();
    expect(screen.getByText(/Penjelajah Pola/i)).toBeInTheDocument();
    expect(screen.getByText(/340/)).toBeInTheDocument();
    expect(screen.getByText(/9 Hari/i)).toBeInTheDocument();

    const shopBtn = screen.getByRole('button', { name: /Buka Toko/i });
    expect(shopBtn.className).toContain('min-h-[56px]');
    expect(shopBtn.className).toContain('min-w-[56px]');

    fireEvent.click(shopBtn);
    expect(onOpenShop).toHaveBeenCalledTimes(1);
  });

  it('locks all buy and toggle buttons while an async shop mutation is in flight and prevents stale-closure overwrites', async () => {
    const session = makeSession('u-concurrent');
    const initialProfile = makeProfile({
      userId: 'u-concurrent',
      coins: 200,
      streakFreezes: 0,
      avatarConfig: { baseId: 'garuda', accessories: ['crown-nusantara'] },
    });
    await localStore.saveSession(session);
    await localStore.saveProfile(initialProfile);

    const originalCreateOrUpdateProfile = useAppStore.getState().createOrUpdateProfile;
    const pendingResolvers: Array<() => void> = [];
    const createOrUpdateSpy = vi.fn((updated: UserProfile) => {
      return new Promise<void>((resolve) => {
        pendingResolvers.push(() => {
          void originalCreateOrUpdateProfile(updated).then(resolve);
        });
      });
    });

    useAppStore.setState({
      session,
      profile: initialProfile,
      progressMap: {},
      createOrUpdateProfile: createOrUpdateSpy,
    });

    try {
      render(
        <ZoneProvider zone="petualang">
          <AvatarShopScreen onBack={vi.fn()} />
        </ZoneProvider>,
      );

      const crownCard = screen.getByTestId('shop-item-crown-nusantara');
      const glassesCard = screen.getByTestId('shop-item-glasses-nexus');
      const freezeCard = screen.getByTestId('shop-item-streak-freeze');

      const toggleCrownBtn = within(crownCard).getByRole('button', { name: /Lepas/i });
      const buyGlassesBtn = within(glassesCard).getByRole('button', { name: /Beli/i });
      const buyFreezeBtn = within(freezeCard).getByRole('button', { name: /Beli/i });

      // 1. Start buying glasses-nexus (price 60); keep createOrUpdateProfile in flight
      fireEvent.click(buyGlassesBtn);

      await waitFor(() => {
        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
      });

      // Purchase event is persisted before/with the profile update
      const eventsInFlight = await localStore.getActivityEvents('u-concurrent');
      expect(
        eventsInFlight.some(
          (e) => e.type === 'shop_purchase' && e.payload?.itemId === 'glasses-nexus',
        ),
      ).toBe(true);

      // While buy is in flight, toggle and other buy buttons must be disabled
      expect(toggleCrownBtn).toBeDisabled();
      expect(buyFreezeBtn).toBeDisabled();

      // Attempt concurrent clicks while mutation is in flight
      fireEvent.click(toggleCrownBtn);
      fireEvent.click(buyFreezeBtn);
      expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);

      // Resolve the buy mutation
      await act(async () => {
        pendingResolvers.shift()?.();
      });

      await waitFor(() => {
        expect(useAppStore.getState().profile?.coins).toBe(140);
        expect(useAppStore.getState().profile?.avatarConfig.accessories).toEqual([
          'crown-nusantara',
          'glasses-nexus',
        ]);
      });

      // 2. Now start toggling crown-nusantara ("Lepas"); keep createOrUpdateProfile in flight
      await waitFor(() => {
        expect(within(crownCard).getByRole('button', { name: /Lepas/i })).toBeEnabled();
      });

      fireEvent.click(within(crownCard).getByRole('button', { name: /Lepas/i }));

      await waitFor(() => {
        expect(createOrUpdateSpy).toHaveBeenCalledTimes(2);
      });

      const toggleGlassesBtn = within(glassesCard).getByRole('button', { name: /Lepas/i });
      const freezeBtnDuringToggle = within(freezeCard).getByRole('button', { name: /Beli/i });

      // While toggle is in flight, other toggles and buy buttons must be disabled
      expect(toggleGlassesBtn).toBeDisabled();
      expect(freezeBtnDuringToggle).toBeDisabled();

      // Attempt concurrent clicks while toggle is in flight
      fireEvent.click(toggleGlassesBtn);
      fireEvent.click(freezeBtnDuringToggle);
      expect(createOrUpdateSpy).toHaveBeenCalledTimes(2);

      // Resolve the toggle mutation
      await act(async () => {
        pendingResolvers.shift()?.();
      });

      await waitFor(() => {
        expect(useAppStore.getState().profile?.avatarConfig.accessories).toEqual(['glasses-nexus']);
      });
      expect(useAppStore.getState().profile?.coins).toBe(140);
      expect(useAppStore.getState().profile?.streakFreezes).toBe(0);
    } finally {
      useAppStore.setState({ createOrUpdateProfile: originalCreateOrUpdateProfile });
    }
  });
});
