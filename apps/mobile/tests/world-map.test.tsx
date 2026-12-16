import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOPICS, WORLDS, getChapterTopics } from '@mathquest/curriculum';
import type { AuthSession, PlacementResult, TopicProgress, UserProfile } from '@mathquest/shared';
import { ZoneProvider } from '../src/theme/ZoneProvider';
import { resetTtsAdapter, setTtsAdapter } from '../src/services/tts';
import { localStore } from '../src/storage/localStore';
import { useAppStore } from '../src/store/useAppStore';
import { OnboardingFlow } from '../src/features/onboarding/OnboardingFlow';
import { PlacementTestScreen } from '../src/features/onboarding/PlacementTestScreen';
import { WorldMapScreen } from '../src/features/map/WorldMapScreen';
import { ChapterDetailScreen } from '../src/features/map/ChapterDetailScreen';
import {
  buildPlacementProgressRecords,
  getTopicStageAvailability,
  getWorldPrerequisiteHint,
} from '../src/features/map/progressionRules';

function makeSession(userId = 'u-test'): AuthSession {
  return {
    token: `tok-${userId}`,
    userId,
    username: userId,
    displayName: 'Pelajar Uji',
    activatedAt: '2026-12-16T01:00:00.000Z',
    lastVerifiedAt: '2026-12-16T01:00:00.000Z',
  };
}

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    userId: 'u-test',
    displayName: 'Pelajar Uji',
    age: 17,
    activeZone: 'master',
    avatarConfig: { baseId: 'garuda', accessories: [] },
    totalXp: 0,
    level: 1,
    coins: 0,
    currentStreak: 0,
    streakFreezes: 0,
    lastStudyDate: null,
    updatedAt: '2026-12-16T01:00:00.000Z',
    ...overrides,
  };
}

describe('Task 6: Onboarding, Adaptive Placement, & Guided Free-Browse 12-World Map', () => {
  beforeEach(async () => {
    resetTtsAdapter();
    await useAppStore.getState().switchAccount();
    useAppStore.getState().setTtsEnabled(true);
  });

  afterEach(() => {
    cleanup();
    resetTtsAdapter();
    vi.restoreAllMocks();
  });

  it('allows brand-new 17yo master user without placement to open Dunia 12, shows soft prerequisite badge, and opens ChapterDetailScreen', () => {
    const profile = makeProfile({ age: 17, activeZone: 'master' });
    useAppStore.setState({
      session: makeSession(profile.userId),
      profile,
      progressMap: {},
    });

    const onSelectChapter = vi.fn();
    const onOpenSession = vi.fn();
    const onStartPlacement = vi.fn();

    const { rerender } = render(
      <ZoneProvider zone="master">
        <WorldMapScreen
          onSelectChapter={onSelectChapter}
          onOpenSession={onOpenSession}
          onStartPlacement={onStartPlacement}
        />
      </ZoneProvider>,
    );

    const world12Button = screen.getByRole('button', {
      name: /Dunia 12.*Cakrawala Kalkulus & Aljabar Linear Awal/i,
    });
    expect(world12Button).toBeEnabled();
    expect(world12Button).not.toBeDisabled();

    const world12Card =
      world12Button.closest<HTMLElement>('[data-world-id="w12"]') ??
      (world12Button.parentElement as HTMLElement);
    expect(within(world12Card).getByText(/Disarankan kuasai/i)).toBeInTheDocument();

    fireEvent.click(world12Button);

    const chapter1Btn = screen.getByRole('button', { name: /Limit & Turunan Fungsi/i });
    const chapter2Btn = screen.getByRole('button', { name: /Integral & Aljabar Linear Awal/i });
    expect(chapter1Btn).toBeInTheDocument();
    expect(chapter2Btn).toBeInTheDocument();

    fireEvent.click(chapter1Btn);
    expect(onSelectChapter).toHaveBeenCalledWith('w12-c1');

    rerender(
      <ZoneProvider zone="master">
        <ChapterDetailScreen
          chapterId="w12-c1"
          onBack={vi.fn()}
          onOpenSession={onOpenSession}
        />
      </ZoneProvider>,
    );

    expect(screen.getByText(/Limit & Turunan Fungsi/i)).toBeInTheDocument();
    expect(screen.getByText(/Konsep Limit Aljabar/i)).toBeInTheDocument();
  });

  it('builds placement progress records with w3-c1-t1 remedial and Worlds 1..4 placed_out, and renders Misi Tambal Fondasi & Dikuasai (Penempatan)', () => {
    const worlds1To4TopicIds = TOPICS.filter((t) =>
      ['w1', 'w2', 'w3', 'w4'].includes(t.worldId),
    ).map((t) => t.id);
    const placementResult: PlacementResult = {
      targetWorldNumber: 5,
      recommendedZone: 'petualang',
      placedOutTopicIds: worlds1To4TopicIds.filter((id) => id !== 'w3-c1-t1'),
      remedialTopicIds: ['w3-c1-t1'],
    };

    const records = buildPlacementProgressRecords('u-place', placementResult, '2026-12-16T05:00:00.000Z');
    const progressMap: Record<string, TopicProgress> = Object.fromEntries(
      records.map((r) => [r.topicId, r]),
    );

    expect(progressMap['w3-c1-t1']?.status).toBe('remedial');
    for (const id of placementResult.placedOutTopicIds) {
      expect(progressMap[id]?.status).toBe('placed_out');
    }

    const profile = makeProfile({ userId: 'u-place', age: 12, activeZone: 'petualang' });
    useAppStore.setState({
      session: makeSession('u-place'),
      profile,
      progressMap,
    });

    render(
      <ZoneProvider zone="petualang">
        <WorldMapScreen
          onSelectChapter={vi.fn()}
          onOpenSession={vi.fn()}
          onStartPlacement={vi.fn()}
        />
      </ZoneProvider>,
    );

    const remedialSection = screen.getByTestId('misi-tambal-fondasi');
    expect(within(remedialSection).getByText(/Misi Tambal Fondasi/i)).toBeInTheDocument();
    expect(
      within(remedialSection).getByText(/Pecahan Bagian dari Keseluruhan & Senilai/i),
    ).toBeInTheDocument();

    const placedOutBadges = screen.getAllByText(/Dikuasai \(Penempatan\)/i);
    expect(placedOutBadges.length).toBeGreaterThanOrEqual(4);
  });

  it('renders OnboardingFlow for age 6 (cilik) with >=56px button and skips placement directly to createOrUpdateProfile', async () => {
    const session = makeSession('u-cilik');
    useAppStore.setState({ session, profile: null, progressMap: {} });
    const createProfileSpy = vi.spyOn(useAppStore.getState(), 'createOrUpdateProfile');
    const onCompleted = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <OnboardingFlow onCompleted={onCompleted} />
      </ZoneProvider>,
    );

    const ageInput = screen.getByLabelText(/Usia \(5–20 tahun\)/i);
    fireEvent.change(ageInput, { target: { value: '6' } });

    expect(screen.getByText(/Rekomendasi:\s*Zona Cilik/i)).toBeInTheDocument();

    const startWorld1Btn = screen.getByRole('button', {
      name: /Mulai dari Awal \(Dunia 1\)/i,
    });
    expect(startWorld1Btn).toBeVisible();
    expect(startWorld1Btn.className).toContain('min-h-[56px]');
    expect(startWorld1Btn.className).toContain('min-w-[56px]');

    await act(async () => {
      fireEvent.click(startWorld1Btn);
    });

    expect(createProfileSpy).toHaveBeenCalledTimes(1);
    expect(createProfileSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u-cilik',
        age: 6,
        activeZone: 'cilik',
      }),
    );
    await waitFor(() => {
      expect(onCompleted).toHaveBeenCalledWith(1);
    });
  });

  it('enforces sequential Explore -> Learn -> Practice within ChapterDetailScreen and unlocks Lawan Penjaga Bab when all 3 topics reach >= 60%', () => {
    const profile = makeProfile({ age: 16, activeZone: 'master' });
    useAppStore.setState({ session: makeSession(), profile, progressMap: {} });

    const onOpenSession = vi.fn();
    const { rerender } = render(
      <ZoneProvider zone="master">
        <ChapterDetailScreen chapterId="w12-c1" onBack={vi.fn()} onOpenSession={onOpenSession} />
      </ZoneProvider>,
    );

    const t1Card = screen.getByTestId('topic-card-w12-c1-t1');
    expect(within(t1Card).getByRole('button', { name: /Explore/i })).toBeEnabled();
    expect(within(t1Card).getByRole('button', { name: /Learn/i })).toBeDisabled();
    expect(within(t1Card).getByRole('button', { name: /Practice/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Lawan Penjaga Bab/i })).toBeDisabled();

    // After Explore done -> Learn unlocked, Practice still disabled
    act(() => {
      useAppStore.setState({
        progressMap: {
          'w12-c1-t1': {
            userId: profile.userId,
            chapterId: 'w12-c1',
            topicId: 'w12-c1-t1',
            status: 'in_progress',
            exploreDone: true,
            learnDone: false,
            masteryScore: 20,
            bestStars: 0,
            nextReviewAt: null,
            updatedAt: '2026-12-16T06:00:00.000Z',
          },
        },
      });
    });

    rerender(
      <ZoneProvider zone="master">
        <ChapterDetailScreen chapterId="w12-c1" onBack={vi.fn()} onOpenSession={onOpenSession} />
      </ZoneProvider>,
    );

    expect(within(t1Card).getByRole('button', { name: /Learn/i })).toBeEnabled();
    expect(within(t1Card).getByRole('button', { name: /Practice/i })).toBeDisabled();

    // After all 3 topics reach masteryScore >= 60 -> Boss Battle unlocked
    act(() => {
      useAppStore.setState({
        progressMap: {
          'w12-c1-t1': {
            userId: profile.userId,
            chapterId: 'w12-c1',
            topicId: 'w12-c1-t1',
            status: 'in_progress',
            exploreDone: true,
            learnDone: true,
            masteryScore: 65,
            bestStars: 1,
            nextReviewAt: null,
            updatedAt: '2026-12-16T06:05:00.000Z',
          },
          'w12-c1-t2': {
            userId: profile.userId,
            chapterId: 'w12-c1',
            topicId: 'w12-c1-t2',
            status: 'mastered',
            exploreDone: true,
            learnDone: true,
            masteryScore: 85,
            bestStars: 3,
            nextReviewAt: null,
            updatedAt: '2026-12-16T06:05:00.000Z',
          },
          'w12-c1-t3': {
            userId: profile.userId,
            chapterId: 'w12-c1',
            topicId: 'w12-c1-t3',
            status: 'placed_out',
            exploreDone: false,
            learnDone: false,
            masteryScore: 100,
            bestStars: 3,
            nextReviewAt: null,
            updatedAt: '2026-12-16T06:05:00.000Z',
          },
        },
      });
    });

    rerender(
      <ZoneProvider zone="master">
        <ChapterDetailScreen chapterId="w12-c1" onBack={vi.fn()} onOpenSession={onOpenSession} />
      </ZoneProvider>,
    );

    expect(within(t1Card).getByRole('button', { name: /Practice/i })).toBeEnabled();
    const bossBtn = screen.getByRole('button', { name: /Lawan Penjaga Bab/i });
    expect(bossBtn).toBeEnabled();
    fireEvent.click(bossBtn);
    expect(onOpenSession).toHaveBeenCalledWith('w12-c1-t1', 'boss', 'w12-c1');
  });

  it('completes PlacementTestScreen, persists progress via localStore.bulkUpsertTopicProgress, reloads store, and reports result', async () => {
    const session = makeSession('u-place-flow');
    const profile = makeProfile({ userId: 'u-place-flow', age: 13, activeZone: 'petualang' });
    await localStore.saveSession(session);
    await localStore.saveProfile(profile);
    useAppStore.setState({ session, profile, progressMap: {} });

    const bulkSpy = vi.spyOn(localStore, 'bulkUpsertTopicProgress');
    const loadSpy = vi.spyOn(useAppStore.getState(), 'loadUserData');
    const onComplete = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <PlacementTestScreen age={13} onComplete={onComplete} onCancel={vi.fn()} />
      </ZoneProvider>,
    );

    // Answer all 10 adaptive placement questions (first choice each time)
    for (let i = 0; i < 10; i += 1) {
      const choiceButtons = screen.getAllByTestId('placement-choice');
      expect(choiceButtons.length).toBeGreaterThan(0);
      await act(async () => {
        fireEvent.click(choiceButtons[0]);
      });
    }

    await waitFor(() => {
      expect(screen.getByText(/Hasil Tes Penempatan/i)).toBeInTheDocument();
    });

    expect(bulkSpy).toHaveBeenCalledTimes(1);
    expect(loadSpy).toHaveBeenCalledWith(session);

    const finishBtn = screen.getByRole('button', { name: /Lanjut ke Peta Dunia/i });
    fireEvent.click(finishBtn);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        recommendedZone: 'petualang',
        targetWorldNumber: expect.any(Number),
      }),
    );
  });

  it('computes progressionRules accurately and triggers cilik auto-TTS with >=56px world cards', () => {
    const speakSpy = vi.fn().mockResolvedValue(undefined);
    setTtsAdapter({ speak: speakSpy, stop: vi.fn().mockResolvedValue(undefined) });

    const w1 = WORLDS[0];
    const w12 = WORLDS[11];
    expect(getWorldPrerequisiteHint(w1, {}).hasUnmetPrerequisites).toBe(false);
    const w12Hint = getWorldPrerequisiteHint(w12, {});
    expect(w12Hint.hasUnmetPrerequisites).toBe(true);
    expect(w12Hint.recommendedTopicTitles.length).toBeGreaterThan(0);

    const w1c1Topics = getChapterTopics('w1-c1');
    expect(getTopicStageAvailability(w1c1Topics, {}, 'w1-c1-t1')).toEqual({
      explore: true,
      learn: false,
      practice: false,
      bossReady: false,
    });

    const profile = makeProfile({ userId: 'u-cilik-map', age: 6, activeZone: 'cilik' });
    useAppStore.setState({ session: makeSession('u-cilik-map'), profile, progressMap: {} });

    render(
      <ZoneProvider zone="cilik">
        <WorldMapScreen
          onSelectChapter={vi.fn()}
          onOpenSession={vi.fn()}
          onStartPlacement={vi.fn()}
        />
      </ZoneProvider>,
    );

    expect(speakSpy).toHaveBeenCalledWith(
      expect.objectContaining({ lang: 'id-ID' }),
    );
    const world1Btn = screen.getByRole('button', {
      name: /Dunia 1.*Pulau Angka & Hitung Dasar/i,
    });
    expect(world1Btn.className).toContain('min-h-[56px]');
  });

  it('allows multi-digit age typing ("1" then "5") in OnboardingFlow without premature clamping and selects master zone', async () => {
    const session = makeSession('u-multi-age');
    useAppStore.setState({ session, profile: null, progressMap: {} });
    const createProfileSpy = vi.spyOn(useAppStore.getState(), 'createOrUpdateProfile');
    const onCompleted = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <OnboardingFlow onCompleted={onCompleted} />
      </ZoneProvider>,
    );

    const ageInput = screen.getByLabelText(/Usia \(5–20 tahun\)/i) as HTMLInputElement;

    // Clear and type "1" as the first digit of "15"
    fireEvent.change(ageInput, { target: { value: '' } });
    expect(ageInput.value).toBe('');

    fireEvent.change(ageInput, { target: { value: '1' } });
    expect(ageInput.value).toBe('1');

    fireEvent.change(ageInput, { target: { value: '15' } });
    expect(ageInput.value).toBe('15');
    expect(screen.getByText(/Rekomendasi:\s*Zona Master/i)).toBeInTheDocument();

    const masterZoneBtn = screen.getByRole('button', { name: /Zona Master/i });
    expect(masterZoneBtn).toHaveAttribute('aria-pressed', 'true');

    // Step buttons keep both age and ageInputText synchronized
    fireEvent.click(screen.getByRole('button', { name: /Tambah usia/i }));
    expect(ageInput.value).toBe('16');
    fireEvent.click(screen.getByRole('button', { name: /Kurangi usia/i }));
    expect(ageInput.value).toBe('15');

    // Out-of-range typed value clamps on blur, then restore 15 before submit
    fireEvent.change(ageInput, { target: { value: '25' } });
    expect(ageInput.value).toBe('25');
    fireEvent.blur(ageInput);
    expect(ageInput.value).toBe('20');

    fireEvent.change(ageInput, { target: { value: '15' } });
    expect(ageInput.value).toBe('15');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Mulai dari Awal \(Dunia 1\)/i }));
    });

    expect(createProfileSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u-multi-age',
        age: 15,
        activeZone: 'master',
      }),
    );
    await waitFor(() => {
      expect(onCompleted).toHaveBeenCalledWith(1);
    });
  });

  it('shows an Indonesian error with retry when localStore.bulkUpsertTopicProgress fails during placement finalization, and recovers on retry', async () => {
    const session = makeSession('u-place-err');
    const profile = makeProfile({ userId: 'u-place-err', age: 13, activeZone: 'petualang' });
    await localStore.saveSession(session);
    await localStore.saveProfile(profile);
    useAppStore.setState({ session, profile, progressMap: {} });

    const bulkSpy = vi
      .spyOn(localStore, 'bulkUpsertTopicProgress')
      .mockRejectedValueOnce(new Error('IndexedDB write failed'))
      .mockResolvedValue(undefined);
    const loadSpy = vi.spyOn(useAppStore.getState(), 'loadUserData');
    const onComplete = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <PlacementTestScreen age={13} onComplete={onComplete} onCancel={vi.fn()} />
      </ZoneProvider>,
    );

    for (let i = 0; i < 10; i += 1) {
      const choiceButtons = screen.getAllByTestId('placement-choice');
      await act(async () => {
        fireEvent.click(choiceButtons[0]);
      });
    }

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Gagal menyimpan hasil tes penempatan/i);
    });

    // Must not leave a broken empty question form ("Soal 11 dari 10" or "Kirim Jawaban")
    expect(screen.queryByRole('button', { name: /Kirim Jawaban/i })).not.toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Coba Simpan Ulang/i });
    expect(retryBtn).toBeEnabled();

    await act(async () => {
      fireEvent.click(retryBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Hasil Tes Penempatan/i)).toBeInTheDocument();
    });

    expect(bulkSpy).toHaveBeenCalledTimes(2);
    expect(loadSpy).toHaveBeenCalledWith(session);

    fireEvent.click(screen.getByRole('button', { name: /Lanjut ke Peta Dunia/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('renders KaTeX math in PlacementTestScreen prompts and choices without leaking raw $ delimiters', () => {
    const { container } = render(
      <ZoneProvider zone="master">
        <PlacementTestScreen age={16} onComplete={vi.fn()} onCancel={vi.fn()} />
      </ZoneProvider>,
    );

    // Age 16 starts at Dunia 8 (w8-c1-t1), whose promptKatex contains LaTeX math
    expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);

    // Advance by answering until we verify choice buttons or prompt never leak raw $...$
    const choiceButtons = screen.getAllByTestId('placement-choice');
    for (const btn of choiceButtons) {
      expect(btn.getAttribute('aria-label')).not.toContain('$');
      expect(btn.textContent).not.toMatch(/\$[^$]+\$/);
    }
  });
});
