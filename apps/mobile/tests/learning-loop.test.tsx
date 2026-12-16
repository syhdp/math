import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getChapterById, getChapterTopics, getTopicById } from '@mathquest/curriculum';
import { generateBossBattle, generateQuestion } from '@mathquest/math-engine';
import type { AuthSession, UserProfile } from '@mathquest/shared';
import { KaTeXText } from '../src/components/KaTeXText';
import { ZoneKeypad } from '../src/components/ZoneKeypad';
import { LearnStageView } from '../src/features/learn/LearnStageView';
import { PracticeStageView } from '../src/features/learn/PracticeStageView';
import { BossBattleView } from '../src/features/learn/BossBattleView';
import { LearningSessionShell } from '../src/features/learn/LearningSessionShell';
import { ZoneProvider } from '../src/theme/ZoneProvider';
import { resetTtsAdapter, setTtsAdapter } from '../src/services/tts';
import { useAppStore } from '../src/store/useAppStore';

function makeSession(userId = 'u-learn'): AuthSession {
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
    userId: 'u-learn',
    displayName: 'Pelajar Uji',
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
    ...overrides,
  };
}

describe('Task 8: 4-Stage Learning Loop — KaTeX Learn, Adaptive Practice, & Boss Battle', () => {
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

  it('KaTeXText renders inline and display math via KaTeX without crashing on malformed strings or XSS', () => {
    const { container } = render(
      <div>
        <KaTeXText text="Rumus: $a^2 + b^2 = c^2$ dan blok $$\\frac{1}{2}$$" />
        <KaTeXText text="Rusak: $\\frac{1$ aman <script>alert(1)</script>" />
      </div>,
    );

    const katexElements = container.querySelectorAll('.katex');
    expect(katexElements.length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector('.katex-display')).toBeInTheDocument();
    expect(container.querySelector('script')).not.toBeInTheDocument();
    expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
  });

  it('ZoneKeypad adapts keys and >=56px touch targets across cilik, petualang, and master', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();

    const { rerender } = render(
      <ZoneKeypad zone="cilik" value="" onChange={onChange} onSubmit={onSubmit} />,
    );

    const digit5 = screen.getByRole('button', { name: '5' });
    expect(digit5.className).toContain('min-h-[56px]');
    expect(digit5.className).toContain('min-w-[56px]');
    fireEvent.click(digit5);
    expect(onChange).toHaveBeenCalledWith('5');

    const jawabBtn = screen.getByRole('button', { name: /Jawab/i });
    expect(jawabBtn.className).toContain('min-h-[56px]');
    fireEvent.click(jawabBtn);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rerender(
      <ZoneKeypad zone="petualang" value="3/" onChange={onChange} onSubmit={onSubmit} />,
    );
    expect(screen.getByRole('button', { name: '/' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ',' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kirim/i })).toBeInTheDocument();

    rerender(
      <ZoneKeypad zone="master" value="2x" onChange={onChange} onSubmit={onSubmit} />,
    );
    expect(screen.getByRole('button', { name: 'x' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'y' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '^' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '√' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'π' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'C' }));
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('LearnStageView renders KaTeX formula, Indonesian exampleProblem, exampleSteps, Jebakan Umum, and auto-speaks in cilik zone', () => {
    const speakSpy = vi.fn().mockResolvedValue(undefined);
    setTtsAdapter({ speak: speakSpy, stop: vi.fn().mockResolvedValue(undefined) });

    const topic = getTopicById('w1-c1-t2')!;
    expect(topic).toBeDefined();
    const onComplete = vi.fn();

    const { container } = render(
      <ZoneProvider zone="cilik">
        <LearnStageView topic={topic} zone="cilik" onComplete={onComplete} />
      </ZoneProvider>,
    );

    // KaTeX markup rendered from formulaKatex
    expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);

    // Example problem, steps, and common pitfall
    expect(screen.getByText(/jeruk Garut/i)).toBeInTheDocument();
    for (const step of topic.learnCards[0].exampleSteps) {
      expect(screen.getByText(step)).toBeInTheDocument();
    }
    expect(screen.getByText(/Jebakan Umum \(Hati-hati!\)/i)).toBeInTheDocument();
    expect(screen.getByText(topic.commonPitfall)).toBeInTheDocument();

    // Auto-speaks Indonesian TTS in cilik zone
    expect(speakSpy).toHaveBeenCalledWith(expect.objectContaining({ lang: 'id-ID' }));

    const finishBtn = screen.getByRole('button', { name: /Selesai|Lanjut/i });
    expect(finishBtn.className).toContain('min-h-[56px]');
    fireEvent.click(finishBtn);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('PracticeStageView reveals 3 progressive hints, shows distractor diagnosis, never locks out on 10 wrong answers, adapts difficulty to 1, and emits summary on completion', () => {
    const topic = getTopicById('w7-c1-t1')!;
    const q0 = generateQuestion(topic.id, 2, 1);
    const onComplete = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <PracticeStageView topic={topic} zone="petualang" onComplete={onComplete} />
      </ZoneProvider>,
    );

    // 1. Progressive 3-level hints via "Minta Bantuan"
    const hintBtn = screen.getByRole('button', { name: /Minta Bantuan/i });
    fireEvent.click(hintBtn);
    expect(screen.getByTestId('practice-hint-1')).toBeInTheDocument();
    expect(screen.queryByTestId('practice-hint-2')).not.toBeInTheDocument();

    fireEvent.click(hintBtn);
    expect(screen.getByTestId('practice-hint-2')).toBeInTheDocument();

    fireEvent.click(hintBtn);
    expect(screen.getByTestId('practice-hint-3')).toBeInTheDocument();

    // 2. Known distractor triggers specific Indonesian distractorFeedback (not generic "Salah!")
    const distractorEntries = Object.entries(q0.distractorFeedback ?? {});
    expect(distractorEntries.length).toBeGreaterThan(0);
    const [knownDistractorValue] = distractorEntries[0];

    const choiceButtons = screen.getAllByTestId('practice-choice');
    const distractorBtn = choiceButtons.find((btn) =>
      btn.textContent?.includes(knownDistractorValue),
    );
    expect(distractorBtn).toBeDefined();

    fireEvent.click(distractorBtn!);
    const feedbackBanner = screen.getByTestId('practice-feedback');
    expect(feedbackBanner).toBeInTheDocument();
    expect(feedbackBanner.textContent).not.toBe('Salah!');
    expect(feedbackBanner.textContent?.length).toBeGreaterThan(10);

    // 3. Answering wrong 10 times in a row NEVER locks out and adapts difficulty down to level 1
    for (let i = 0; i < 10; i += 1) {
      expect(distractorBtn).toBeEnabled();
      fireEvent.click(distractorBtn!);
    }

    const keypadSubmit = screen.getByRole('button', { name: /Kirim/i });
    expect(keypadSubmit).toBeEnabled();
    expect(screen.getByTestId('practice-stage')).toHaveAttribute('data-difficulty', '1');

    // 4. Complete all 5 questions by submitting the correct answer for each active question
    for (let qIdx = 0; qIdx < 5; qIdx += 1) {
      const stageEl = screen.getByTestId('practice-stage');
      const questionDiff = Number(stageEl.getAttribute('data-question-difficulty')) as 1 | 2 | 3;
      const expectedQuestion = generateQuestion(topic.id, questionDiff, 1 + qIdx);
      const currentChoices = screen.getAllByTestId('practice-choice');
      const correctBtn = currentChoices.find((btn) => {
        const raw = btn.getAttribute('data-choice-value');
        return raw === expectedQuestion.correctAnswer;
      });
      expect(correctBtn).toBeDefined();
      fireEvent.click(correctBtn!);

      if (qIdx < 4) {
        fireEvent.click(screen.getByRole('button', { name: /Soal Berikutnya/i }));
      } else {
        fireEvent.click(screen.getByRole('button', { name: /Selesai Latihan/i }));
      }
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        masteryScore: expect.any(Number),
        stars: expect.any(Number),
        earnedXp: expect.any(Number),
        earnedCoins: expect.any(Number),
      }),
    );
  });

  it('BossBattleView shows Player/Boss HP, displays weak topics + instant Coba Lagi on defeat, and calls onComplete on victory', () => {
    const chapter = getChapterById('w3-c1')!;
    const topics = getChapterTopics('w3-c1');
    const onComplete = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <BossBattleView
          chapter={chapter}
          topics={topics}
          zone="petualang"
          onComplete={onComplete}
        />
      </ZoneProvider>,
    );

    expect(screen.getByTestId('player-hp')).toHaveTextContent('3/3');
    expect(screen.getByTestId('boss-hp')).toHaveTextContent('5/5');

    // Lose by answering Q1 wrong 3 times
    const firstBossSet = generateBossBattle(chapter.id, 1);
    const wrongChoiceVal = firstBossSet[0].choices!.find(
      (c) => c !== firstBossSet[0].correctAnswer,
    )!;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const choiceBtns = screen.getAllByTestId('boss-choice');
      const wrongBtn = choiceBtns.find(
        (b) => b.getAttribute('data-choice-value') === wrongChoiceVal,
      );
      expect(wrongBtn).toBeDefined();
      fireEvent.click(wrongBtn!);
    }

    expect(screen.getByTestId('boss-defeat-panel')).toBeInTheDocument();
    const weakTopicTitle = getTopicById(firstBossSet[0].topicId)!.title;
    expect(within(screen.getByTestId('boss-defeat-panel')).getByText(weakTopicTitle)).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Coba Lagi/i });
    expect(retryBtn).toBeEnabled();
    fireEvent.click(retryBtn);

    // Immediate reset with zero cooldown timer
    expect(screen.getByTestId('player-hp')).toHaveTextContent('3/3');
    expect(screen.getByTestId('boss-hp')).toHaveTextContent('5/5');

    // Win by answering 5 questions correctly (retry incremented seed to 2)
    const retryBossSet = generateBossBattle(chapter.id, 2);
    for (let i = 0; i < 5; i += 1) {
      const choiceBtns = screen.getAllByTestId('boss-choice');
      const correctBtn = choiceBtns.find(
        (b) => b.getAttribute('data-choice-value') === retryBossSet[i].correctAnswer,
      );
      expect(correctBtn).toBeDefined();
      fireEvent.click(correctBtn!);
    }

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        won: true,
        earnedXp: expect.any(Number),
        earnedCoins: expect.any(Number),
      }),
    );
  });

  it('LearningSessionShell renders explore/learn/practice/boss stages and persists stage rewards via useAppStore.recordStageResult', async () => {
    const profile = makeProfile({ activeZone: 'petualang' });
    useAppStore.setState({
      session: makeSession(profile.userId),
      profile,
      progressMap: {},
    });

    const recordSpy = vi.spyOn(useAppStore.getState(), 'recordStageResult');
    const onExit = vi.fn();

    render(
      <ZoneProvider zone="petualang">
        <LearningSessionShell
          topicId="w1-c1-t1"
          mode="explore"
          chapterId="w1-c1"
          onExit={onExit}
        />
      </ZoneProvider>,
    );

    // Explore renders SimulatorHost
    expect(screen.getByTestId('simulator-host')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tambah balok|\+/i }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Lanjut ke Materi/i }));
    });

    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          topicId: 'w1-c1-t1',
          chapterId: 'w1-c1',
          stage: 'explore',
        }),
      );
    });

    // Advances to Learn stage
    await waitFor(() => {
      expect(screen.getByTestId('learn-stage')).toBeInTheDocument();
    });

    // Complete Learn -> advances to Practice
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Selesai Belajar/i }));
    });

    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          topicId: 'w1-c1-t1',
          chapterId: 'w1-c1',
          stage: 'learn',
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId('practice-stage')).toBeInTheDocument();
    });

    // Complete Practice via ZoneKeypad input for question 1, then choices for 2..5
    for (let qIdx = 0; qIdx < 5; qIdx += 1) {
      const stageEl = screen.getByTestId('practice-stage');
      const questionDiff = Number(stageEl.getAttribute('data-question-difficulty')) as 1 | 2 | 3;
      const expectedQuestion = generateQuestion('w1-c1-t1', questionDiff, 1 + qIdx);
      if (qIdx === 0) {
        const input = screen.getByLabelText(/Ketik jawaban/i);
        fireEvent.change(input, { target: { value: expectedQuestion.correctAnswer } });
        fireEvent.click(screen.getByRole('button', { name: /Kirim/i }));
      } else {
        const currentChoices = screen.getAllByTestId('practice-choice');
        const correctBtn = currentChoices.find(
          (btn) => btn.getAttribute('data-choice-value') === expectedQuestion.correctAnswer,
        );
        expect(correctBtn).toBeDefined();
        fireEvent.click(correctBtn!);
      }

      if (qIdx < 4) {
        fireEvent.click(screen.getByRole('button', { name: /Soal Berikutnya/i }));
      } else {
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /Selesai Latihan/i }));
        });
      }
    }

    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          topicId: 'w1-c1-t1',
          chapterId: 'w1-c1',
          stage: 'practice',
        }),
      );
    });

    // Advance to Boss Battle from Practice completion panel
    await waitFor(() => {
      expect(screen.getByTestId('practice-complete-panel')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Lawan Penjaga Bab/i }));
    expect(screen.getByTestId('boss-battle-stage')).toBeInTheDocument();

    const bossQs = generateBossBattle('w1-c1', 1);
    for (let i = 0; i < 5; i += 1) {
      const choiceBtns = screen.getAllByTestId('boss-choice');
      const correctBtn = choiceBtns.find(
        (b) => b.getAttribute('data-choice-value') === bossQs[i].correctAnswer,
      );
      expect(correctBtn).toBeDefined();
      if (i === 4) {
        await act(async () => {
          fireEvent.click(correctBtn!);
        });
      } else {
        fireEvent.click(correctBtn!);
      }
    }

    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          topicId: 'w1-c1-t1',
          chapterId: 'w1-c1',
          stage: 'boss',
          masteryScore: 100,
        }),
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('boss-complete-panel')).toBeInTheDocument();
    });
  });
});
