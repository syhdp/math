import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOPICS } from '@mathquest/curriculum';
import { generateQuestion } from '@mathquest/math-engine';
import type { AuthSession, PlacementResult, TopicProgress, UserProfile } from '@mathquest/shared';
import { App } from '../src/App';
import {
  generateErrorHunterChallenge,
  generateMatchPairs,
  recordArenaRewards,
  selectArenaTopics,
} from '../src/features/arena/arenaPool';
import { ArenaHubScreen } from '../src/features/arena/ArenaHubScreen';
import { ErrorHunterGame } from '../src/features/arena/ErrorHunterGame';
import { MathMatchGame } from '../src/features/arena/MathMatchGame';
import { SpeedRushGame } from '../src/features/arena/SpeedRushGame';
import { VisualPuzzleGame } from '../src/features/arena/VisualPuzzleGame';
import { buildPlacementProgressRecords } from '../src/features/map/progressionRules';
import { resetTtsAdapter } from '../src/services/tts';
import { localStore } from '../src/storage/localStore';
import { useAppStore } from '../src/store/useAppStore';
import { ZoneProvider } from '../src/theme/ZoneProvider';

function makeSession(userId = 'u-arena-test'): AuthSession {
  return {
    token: `tok-${userId}`,
    userId,
    username: userId,
    displayName: 'Pejuang Arena',
    activatedAt: '2026-12-16T01:00:00.000Z',
    lastVerifiedAt: '2026-12-16T01:00:00.000Z',
  };
}

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    userId: 'u-arena-test',
    displayName: 'Pejuang Arena',
    age: 7,
    activeZone: 'cilik',
    avatarConfig: { baseId: 'garuda', accessories: [] },
    totalXp: 40,
    level: 2,
    coins: 25,
    currentStreak: 2,
    streakFreezes: 0,
    lastStudyDate: '2026-12-16',
    updatedAt: '2026-12-16T01:00:00.000Z',
    ...overrides,
  };
}

describe('Task 10: Mode Arena Mini-Games & Root Application Shell', () => {
  beforeEach(async () => {
    resetTtsAdapter();
    await useAppStore.getState().switchAccount();
    useAppStore.getState().setTtsEnabled(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    resetTtsAdapter();
    vi.restoreAllMocks();
  });

  it('selectArenaTopics returns Dunia 1 starter topics when progressMap is empty and includes placed_out Dunia 1..4 topics after placement at Dunia 5', () => {
    const starterPool = selectArenaTopics({});
    const w1Topics = TOPICS.filter((t) => t.worldId === 'w1');
    expect(starterPool.length).toBe(w1Topics.length);
    expect(starterPool.every((t) => t.worldId === 'w1')).toBe(true);

    const placementResult: PlacementResult = {
      targetWorldNumber: 5,
      recommendedZone: 'petualang',
      placedOutTopicIds: TOPICS.filter((t) =>
        ['w1', 'w2', 'w3', 'w4'].includes(t.worldId),
      ).map((t) => t.id),
      remedialTopicIds: ['w3-c1-t1'],
    };

    const records = buildPlacementProgressRecords('u-arena-place', placementResult);
    const progressMap: Record<string, TopicProgress> = {};
    for (const rec of records) {
      progressMap[rec.topicId] = rec;
    }

    const placedPool = selectArenaTopics(progressMap);
    expect(placedPool.some((t) => t.worldId === 'w1')).toBe(true);
    expect(placedPool.some((t) => t.worldId === 'w2')).toBe(true);
    expect(placedPool.some((t) => t.worldId === 'w4')).toBe(true);
    expect(placedPool.some((t) => t.id === 'w3-c1-t1')).toBe(false);
    expect(placedPool.some((t) => t.worldId === 'w5')).toBe(false);
  });

  it('SpeedRushGame increments combo multiplier on consecutive correct answers and calls onComplete when 60s timer completes', () => {
    vi.useFakeTimers();
    const w1Topics = TOPICS.filter((t) => t.worldId === 'w1');
    const onComplete = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <SpeedRushGame
          topics={w1Topics}
          zone="petualang"
          durationSeconds={60}
          seed={7}
          onComplete={onComplete}
          onExit={vi.fn()}
        />
      </ZoneProvider>,
    );

    expect(screen.getByTestId('speed-timer')).toHaveTextContent('60');
    expect(screen.getByTestId('speed-combo')).toHaveTextContent('1x');

    for (let i = 0; i < 3; i += 1) {
      const stage = screen.getByTestId('speed-rush-game');
      const topicId = stage.getAttribute('data-topic-id')!;
      const difficulty = Number(stage.getAttribute('data-difficulty')) as 1 | 2 | 3;
      const qSeed = Number(stage.getAttribute('data-question-seed'));
      const expected = generateQuestion(topicId, difficulty, qSeed);

      const choiceButtons = screen.getAllByTestId('speed-choice');
      const correctBtn = choiceButtons.find(
        (btn) => btn.getAttribute('data-choice-value') === expected.correctAnswer,
      );
      expect(correctBtn).toBeDefined();
      fireEvent.click(correctBtn!);
    }

    expect(screen.getByTestId('speed-combo')).toHaveTextContent('3x');

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    const summary = onComplete.mock.calls[0][0];
    expect(summary.mode).toBe('speed-rush');
    expect(summary.correctCount).toBe(3);
    expect(summary.maxCombo).toBe(3);
    expect(summary.earnedXp).toBeGreaterThan(0);
    expect(summary.earnedCoins).toBeGreaterThan(0);
  });

  it('MathMatchGame renders equivalent card pairs, clears matched cards on match, and completes when all pairs are matched', () => {
    const w3Topics = TOPICS.filter((t) => t.worldId === 'w3');
    const pairs = generateMatchPairs(w3Topics, 11);
    expect(pairs).toHaveLength(4);
    expect(new Set(pairs.map((p) => p.answer.trim().toLowerCase())).size).toBe(4);

    const onComplete = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <MathMatchGame
          topics={w3Topics}
          zone="petualang"
          seed={11}
          onComplete={onComplete}
          onExit={vi.fn()}
        />
      </ZoneProvider>,
    );

    expect(screen.getAllByTestId(/^match-card-/)).toHaveLength(8);

    for (let idx = 0; idx < pairs.length; idx += 1) {
      const pair = pairs[idx];
      const promptCard = screen.getByTestId(`match-card-prompt-${pair.id}`);
      const answerCard = screen.getByTestId(`match-card-answer-${pair.id}`);

      fireEvent.click(promptCard);
      fireEvent.click(answerCard);

      expect(screen.queryByTestId(`match-card-prompt-${pair.id}`)).not.toBeInTheDocument();
      expect(screen.queryByTestId(`match-card-answer-${pair.id}`)).not.toBeInTheDocument();
      expect(screen.queryAllByTestId(/^match-card-/)).toHaveLength(
        (pairs.length - idx - 1) * 2,
      );
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'math-match',
        correctCount: 4,
        earnedXp: expect.any(Number),
        earnedCoins: expect.any(Number),
      }),
    );
  });

  it('ErrorHunterGame displays a 3-5 step Indonesian worked solution and distinguishes Benar vs Kurang tepat before advancing/completing', () => {
    const w7Topics = TOPICS.filter((t) => t.worldId === 'w7');
    const challenge0 = generateErrorHunterChallenge(w7Topics, 21);
    expect(challenge0.steps.length).toBeGreaterThanOrEqual(3);
    expect(challenge0.steps.length).toBeLessThanOrEqual(5);

    const onComplete = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <ErrorHunterGame
          topics={w7Topics}
          zone="petualang"
          seed={21}
          roundsCount={2}
          onComplete={onComplete}
          onExit={vi.fn()}
        />
      </ZoneProvider>,
    );

    const stepButtons = screen.getAllByTestId(/^error-step-/);
    expect(stepButtons.length).toBeGreaterThanOrEqual(3);
    expect(stepButtons.length).toBeLessThanOrEqual(5);

    // Tap a non-buggy step first -> Kurang tepat
    const wrongIdx = challenge0.buggyStepIndex === 0 ? 1 : 0;
    fireEvent.click(screen.getByTestId(`error-step-${wrongIdx}`));
    expect(screen.getByTestId('error-hunter-feedback')).toHaveTextContent(/Kurang tepat/i);

    // Tap the exact buggy step -> Benar
    fireEvent.click(screen.getByTestId(`error-step-${challenge0.buggyStepIndex}`));
    expect(screen.getByTestId('error-hunter-feedback')).toHaveTextContent(/Benar/i);

    // Advance to round 2
    fireEvent.click(screen.getByRole('button', { name: /Lanjut/i }));
    const challenge1 = generateErrorHunterChallenge(w7Topics, 22);
    fireEvent.click(screen.getByTestId(`error-step-${challenge1.buggyStepIndex}`));
    expect(screen.getByTestId('error-hunter-feedback')).toHaveTextContent(/Benar/i);

    fireEvent.click(screen.getByRole('button', { name: /Selesai/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'error-hunter',
        totalCount: 2,
        earnedXp: expect.any(Number),
        earnedCoins: expect.any(Number),
      }),
    );
  });

  it('VisualPuzzleGame renders interactive SimulatorHost and completes round on goal interaction', () => {
    const w1Topics = TOPICS.filter((t) => t.worldId === 'w1').slice(0, 1);
    const onComplete = vi.fn();

    render(
      <ZoneProvider zone="cilik">
        <VisualPuzzleGame
          topics={w1Topics}
          zone="cilik"
          seed={3}
          onComplete={onComplete}
          onExit={vi.fn()}
        />
      </ZoneProvider>,
    );

    expect(screen.getByTestId('simulator-host')).toBeInTheDocument();
    const finishBtn = screen.getByRole('button', { name: /Lanjut ke Materi/i });
    expect(finishBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Tambah balok|\+/i }));
    expect(finishBtn).toBeEnabled();

    fireEvent.click(finishBtn);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'visual-puzzle',
        earnedXp: expect.any(Number),
        earnedCoins: expect.any(Number),
      }),
    );
  });

  it('recordArenaRewards persists XP/coins and appends an unsynced arena_complete ActivityEvent', async () => {
    const session = makeSession('u-arena-save');
    const profile = makeProfile({ userId: 'u-arena-save', totalXp: 20, coins: 10 });
    await localStore.saveSession(session);
    await localStore.saveProfile(profile);
    useAppStore.setState({ session, profile, progressMap: {} });

    await recordArenaRewards('math-match', {
      mode: 'math-match',
      correctCount: 4,
      totalCount: 4,
      earnedXp: 24,
      earnedCoins: 8,
    });

    expect(useAppStore.getState().profile?.totalXp).toBe(44);
    expect(useAppStore.getState().profile?.coins).toBe(18);

    const persisted = await localStore.getProfile('u-arena-save');
    expect(persisted?.totalXp).toBe(44);
    expect(persisted?.coins).toBe(18);

    const events = await localStore.getActivityEvents('u-arena-save');
    const arenaEvent = events.find((e) => e.type === 'arena_complete');
    expect(arenaEvent).toBeDefined();
    expect(arenaEvent?.synced).toBe(false);
    expect(arenaEvent?.xpEarned).toBe(24);
    expect(arenaEvent?.coinsEarned).toBe(8);
  });

  it('App shell routes authenticated user without profile to OnboardingFlow, and authenticated cilik user with profile to 4-tab navigation with >=56px buttons and Arena tab', () => {
    const session = makeSession('u-shell-1');

    // 1. Authenticated user without profile -> OnboardingFlow
    useAppStore.setState({ session, profile: null, progressMap: {} });
    const { unmount } = render(<App />);

    expect(screen.getByText(/Atur Profil Belajarmu|Ayo Kenalan Dulu!/i)).toBeInTheDocument();

    // 2. Authenticated cilik user with pre-seeded profile -> 4-tab shell immediately
    unmount();
    const cilikProfile = makeProfile({
      userId: 'u-shell-1',
      age: 7,
      activeZone: 'cilik',
    });
    useAppStore.setState({ session, profile: cilikProfile, progressMap: {} });
    render(<App />);

    const nav = screen.getByRole('navigation', { name: /Navigasi Utama/i });
    const tabLabels = ['Peta', 'Arena', 'Profil', 'Pengaturan'];
    for (const label of tabLabels) {
      const tabBtn = within(nav).getByRole('button', { name: new RegExp(label, 'i') });
      expect(tabBtn).toBeInTheDocument();
      expect(tabBtn.className).toContain('min-h-[56px]');
    }

    // Switch to Arena tab
    fireEvent.click(within(nav).getByRole('button', { name: /Arena/i }));
    expect(screen.getByText(/Kilat Hitung/i)).toBeInTheDocument();
    expect(screen.getByText(/Cocokkan Pasangan/i)).toBeInTheDocument();
    expect(screen.getByText(/Detektif Salah Hitung/i)).toBeInTheDocument();
    expect(screen.getByText(/Teka-Teki Visual/i)).toBeInTheDocument();

    // Switch to Profil -> open AvatarShopScreen -> back, then Pengaturan
    fireEvent.click(
      within(screen.getByRole('navigation', { name: /Navigasi Utama/i })).getByRole('button', {
        name: /Profil/i,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Buka Toko Avatar/i }));
    expect(screen.getByText(/Toko Avatar/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Kembali/i }));
    expect(screen.getByText(/Pejuang Arena/i)).toBeInTheDocument();

    fireEvent.click(
      within(screen.getByRole('navigation', { name: /Navigasi Utama/i })).getByRole('button', {
        name: /Pengaturan/i,
      }),
    );
    expect(screen.getByText(/Zona Tampilan Belajar/i)).toBeInTheDocument();
  });

  it('App keeps OnboardingFlow mounted through PlacementTestScreen after profile creation until placement completes', async () => {
    const session = makeSession('u-onboarding-placement');
    await localStore.saveSession(session);
    useAppStore.setState({ session, profile: null, progressMap: {} });

    render(<App />);

    expect(screen.getByText(/Atur Profil Belajarmu/i)).toBeInTheDocument();

    const ageInput = screen.getByLabelText(/Usia \(5–20 tahun\)/i);
    fireEvent.change(ageInput, { target: { value: '14' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Ikuti Tes Penempatan/i }));
    });

    await waitFor(() => {
      expect(useAppStore.getState().profile).toMatchObject({
        userId: 'u-onboarding-placement',
        age: 14,
        activeZone: 'petualang',
      });
    });

    expect(
      await screen.findByRole('heading', { name: /Tes Penempatan Adaptif/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: /Navigasi Utama/i })).not.toBeInTheDocument();

    // Cancelling placement returns to OnboardingFlow setup, not prematurely to WorldMapScreen
    fireEvent.click(screen.getByRole('button', { name: /Kembali/i }));
    expect(screen.getByText(/Atur Profil Belajarmu/i)).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: /Navigasi Utama/i })).not.toBeInTheDocument();

    // Re-enter placement and complete all adaptive questions
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Ikuti Tes Penempatan/i }));
    });
    expect(
      await screen.findByRole('heading', { name: /Tes Penempatan Adaptif/i }),
    ).toBeInTheDocument();

    for (let step = 0; step < 15; step += 1) {
      if (screen.queryByRole('button', { name: /Lanjut ke Peta Dunia/i })) {
        break;
      }

      const choices = screen.queryAllByTestId('placement-choice');
      if (choices.length > 0) {
        await act(async () => {
          fireEvent.click(choices[0]);
        });
      } else {
        const answerInput = screen.getByPlaceholderText(/Ketik jawabanmu/i);
        fireEvent.change(answerInput, { target: { value: '1' } });
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /Kirim Jawaban/i }));
        });
      }
    }

    const continueBtn = await screen.findByRole('button', { name: /Lanjut ke Peta Dunia/i });
    expect(screen.queryByRole('navigation', { name: /Navigasi Utama/i })).not.toBeInTheDocument();

    fireEvent.click(continueBtn);

    expect(screen.getByRole('navigation', { name: /Navigasi Utama/i })).toBeInTheDocument();
    expect(screen.getByTestId('app-top-header')).toHaveTextContent('Zona Petualang');
  });

  it('ArenaHubScreen plays VisualPuzzleGame and persists rewards + arena_complete event', async () => {
    const session = makeSession('u-arena-hub');
    const profile = makeProfile({
      userId: 'u-arena-hub',
      age: 16,
      activeZone: 'master',
      totalXp: 100,
      coins: 50,
    });
    await localStore.saveSession(session);
    await localStore.saveProfile(profile);
    useAppStore.setState({ session, profile, progressMap: {} });

    render(
      <ZoneProvider zone="master">
        <ArenaHubScreen />
      </ZoneProvider>,
    );

    expect(screen.getByTestId('arena-pool-badge')).toHaveTextContent(/Dunia 1/i);
    const visualCard = screen.getByTestId('arena-card-visual-puzzle');
    fireEvent.click(within(visualCard).getByRole('button', { name: /Mainkan/i }));

    expect(screen.getByTestId('visual-puzzle-game')).toBeInTheDocument();
    const simHost = screen.getByTestId('simulator-host');
    const firstSimBtn = simHost.querySelector('button[aria-label*="Tambah"], button') as HTMLButtonElement;
    // Interact with a control inside the simulator content (not "Dengarkan" or "Lanjut ke Materi")
    const controlButtons = Array.from(simHost.querySelectorAll('button')).filter(
      (btn) =>
        !btn.textContent?.includes('Dengarkan') && !btn.textContent?.includes('Lanjut ke Materi'),
    );
    expect(controlButtons.length).toBeGreaterThan(0);
    fireEvent.click(controlButtons[0] ?? firstSimBtn);

    const completeBtn = screen.getByRole('button', { name: /Lanjut ke Materi/i });
    expect(completeBtn).toBeEnabled();
    await act(async () => {
      fireEvent.click(completeBtn);
    });

    await waitFor(() => {
      expect(screen.getByTestId('arena-result-banner')).toBeInTheDocument();
      expect(useAppStore.getState().profile?.totalXp).toBe(115);
      expect(useAppStore.getState().profile?.coins).toBe(56);
    });

    const events = await localStore.getActivityEvents('u-arena-hub');
    expect(events.some((e) => e.type === 'arena_complete')).toBe(true);
  });

  it('generateErrorHunterChallenge adapts across Dunia 1, Dunia 4, Dunia 7, and Dunia 12', () => {
    for (const worldId of ['w1', 'w4', 'w7', 'w12']) {
      const worldTopics = TOPICS.filter((t) => t.worldId === worldId);
      const challenge = generateErrorHunterChallenge(worldTopics, 10);
      expect(challenge.steps.length).toBeGreaterThanOrEqual(3);
      expect(challenge.steps.length).toBeLessThanOrEqual(5);
      expect(challenge.buggyStepIndex).toBeGreaterThanOrEqual(0);
      expect(challenge.buggyStepIndex).toBeLessThan(challenge.steps.length);
      expect(challenge.explanation.length).toBeGreaterThan(10);
    }
  });

  it('generateErrorHunterChallenge steps never contain bare \\times outside $...$ delimiters', () => {
    for (const worldId of ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'w12']) {
      const worldTopics = TOPICS.filter((t) => t.worldId === worldId);
      for (let seed = 1; seed <= 20; seed += 1) {
        const challenge = generateErrorHunterChallenge(worldTopics, seed);
        for (const text of [challenge.problemPrompt, ...challenge.steps, challenge.explanation]) {
          const outsideMath = text.replace(/\$[^$]*\$/g, '');
          expect(outsideMath).not.toMatch(/\\times/);
        }
      }
    }
  });

  it('SpeedRushGame shuffles multi-world placed_out pool by seed instead of always starting at w1-c1-t1', () => {
    const placementResult: PlacementResult = {
      targetWorldNumber: 6,
      recommendedZone: 'petualang',
      placedOutTopicIds: TOPICS.filter((t) =>
        ['w1', 'w2', 'w3', 'w4', 'w5'].includes(t.worldId),
      ).map((t) => t.id),
      remedialTopicIds: [],
    };
    const progressMap: Record<string, TopicProgress> = {};
    for (const rec of buildPlacementProgressRecords('u-placed-speed', placementResult)) {
      progressMap[rec.topicId] = rec;
    }
    const multiWorldPool = selectArenaTopics(progressMap);
    const firstTopicIds: string[] = [];

    for (let seed = 1; seed <= 8; seed += 1) {
      const { unmount } = render(
        <ZoneProvider zone="petualang">
          <SpeedRushGame
            topics={multiWorldPool}
            zone="petualang"
            durationSeconds={60}
            seed={seed}
            onComplete={vi.fn()}
            onExit={vi.fn()}
          />
        </ZoneProvider>,
      );

      const topicId = screen.getByTestId('speed-rush-game').getAttribute('data-topic-id')!;
      firstTopicIds.push(topicId);
      unmount();
    }

    expect(firstTopicIds.every((id) => id === 'w1-c1-t1')).toBe(false);
    expect(new Set(firstTopicIds).size).toBeGreaterThan(1);
    expect(firstTopicIds.some((id) => !id.startsWith('w1-'))).toBe(true);
  });
});
