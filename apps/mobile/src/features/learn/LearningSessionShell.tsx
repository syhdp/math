import { useEffect, useState } from 'react';
import { getChapterById, getChapterTopics, getTopicById } from '@mathquest/curriculum';
import { useAppStore, type StageResultInput } from '../../store/useAppStore';
import { useZone } from '../../theme/ZoneProvider';
import { SimulatorHost } from '../simulators/SimulatorHost';
import { BossBattleView, type BossBattleSummary } from './BossBattleView';
import { LearnStageView } from './LearnStageView';
import { PracticeStageView, type PracticeSummary } from './PracticeStageView';

export type LearningMode = 'explore' | 'learn' | 'practice' | 'boss';

export interface LearningSessionShellProps {
  topicId: string;
  mode: LearningMode;
  chapterId?: string;
  onExit: () => void;
}

const STAGE_STEPS: ReadonlyArray<{ id: LearningMode; label: string }> = [
  { id: 'explore', label: 'Explore' },
  { id: 'learn', label: 'Learn' },
  { id: 'practice', label: 'Practice' },
  { id: 'boss', label: 'Boss' },
];

/**
 * Coordinates the 4-stage learning loop (`Explore -> Learn -> Practice -> Boss Battle`),
 * persisting stage completion, mastery, XP, and coins via `useAppStore.getState().recordStageResult`.
 */
export function LearningSessionShell({
  topicId,
  mode,
  chapterId,
  onExit,
}: LearningSessionShellProps) {
  const { zone, buttonMinClass } = useZone();

  const [activeMode, setActiveMode] = useState<LearningMode>(mode);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [practiceSummary, setPracticeSummary] = useState<PracticeSummary | null>(null);
  const [bossSummary, setBossSummary] = useState<BossBattleSummary | null>(null);
  const [practiceAttempt, setPracticeAttempt] = useState(1);

  useEffect(() => {
    setActiveMode(mode);
    setStatusNotice(null);
    setSaveError(null);
    setPracticeSummary(null);
    setBossSummary(null);
  }, [mode, topicId, chapterId]);

  const topic = getTopicById(topicId);
  const effectiveChapterId = chapterId ?? topic?.chapterId ?? '';
  const chapter = effectiveChapterId ? getChapterById(effectiveChapterId) : undefined;
  const chapterTopics = effectiveChapterId ? getChapterTopics(effectiveChapterId) : [];

  async function persistResult(input: StageResultInput) {
    setSaveError(null);
    if (!useAppStore.getState().profile) return;
    try {
      await useAppStore.getState().recordStageResult(input);
    } catch {
      setSaveError('Gagal menyimpan progres tahap belajar ke penyimpanan lokal.');
    }
  }

  if (activeMode !== 'boss' && !topic) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <section className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-6">
          <h1 className="text-xl font-bold text-mq-text">Topik tidak ditemukan</h1>
          <button
            type="button"
            onClick={onExit}
            className={`self-start rounded-xl bg-mq-primary px-4 py-2 font-semibold text-mq-primary-fg ${buttonMinClass}`}
          >
            Kembali
          </button>
        </section>
      </main>
    );
  }

  if (activeMode === 'boss' && !chapter) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <section className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-6">
          <h1 className="text-xl font-bold text-mq-text">Bab Boss Battle tidak ditemukan</h1>
          <button
            type="button"
            onClick={onExit}
            className={`self-start rounded-xl bg-mq-primary px-4 py-2 font-semibold text-mq-primary-fg ${buttonMinClass}`}
          >
            Kembali
          </button>
        </section>
      </main>
    );
  }

  async function handleExploreComplete() {
    if (!topic) return;
    await persistResult({
      topicId: topic.id,
      chapterId: effectiveChapterId,
      stage: 'explore',
      earnedXp: 10,
      earnedCoins: 5,
    });
    setStatusNotice('Tahap Explore selesai! +10 XP dan +5 Koin.');
    setActiveMode('learn');
  }

  async function handleLearnComplete() {
    if (!topic) return;
    await persistResult({
      topicId: topic.id,
      chapterId: effectiveChapterId,
      stage: 'learn',
      earnedXp: 15,
      earnedCoins: 5,
    });
    setStatusNotice('Tahap Learn selesai! +15 XP dan +5 Koin.');
    setActiveMode('practice');
  }

  async function handlePracticeComplete(summary: PracticeSummary) {
    if (!topic) return;
    await persistResult({
      topicId: topic.id,
      chapterId: effectiveChapterId,
      stage: 'practice',
      masteryScore: summary.masteryScore,
      stars: summary.stars,
      earnedXp: summary.earnedXp,
      earnedCoins: summary.earnedCoins,
    });
    setPracticeSummary(summary);
    setStatusNotice(
      `Latihan selesai! Penguasaan ${summary.masteryScore}%, +${summary.earnedXp} XP, +${summary.earnedCoins} Koin.`,
    );
  }

  async function handleBossComplete(summary: BossBattleSummary) {
    if (!summary.won) {
      onExit();
      return;
    }
    const targetTopicId = topic?.id ?? chapterTopics[0]?.id ?? topicId;
    await persistResult({
      topicId: targetTopicId,
      chapterId: effectiveChapterId,
      stage: 'boss',
      masteryScore: 100,
      stars: 3,
      earnedXp: summary.earnedXp,
      earnedCoins: summary.earnedCoins,
    });
    setBossSummary(summary);
    setStatusNotice(
      `Penjaga Bab dikalahkan! +${summary.earnedXp} XP dan +${summary.earnedCoins} Koin.`,
    );
  }

  return (
    <main
      data-testid="learning-session-shell"
      data-mode={activeMode}
      className="mx-auto flex max-w-3xl flex-col gap-4 p-4 sm:p-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-mq-card border border-mq-border bg-mq-surface p-4 shadow-sm">
        <button
          type="button"
          onClick={onExit}
          className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
        >
          Kembali ke Bab
        </button>

        <nav aria-label="Tahapan Belajar" className="flex flex-wrap items-center gap-1.5">
          {STAGE_STEPS.map((step) => {
            const isActive = step.id === activeMode;
            return (
              <span
                key={step.id}
                aria-current={isActive ? 'step' : undefined}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  isActive
                    ? 'bg-mq-primary text-mq-primary-fg'
                    : 'bg-mq-surface-2 text-mq-muted'
                }`}
              >
                {step.label}
              </span>
            );
          })}
        </nav>
      </header>

      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-400 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100"
        >
          {statusNotice}
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-950 dark:bg-rose-950/40 dark:text-rose-100"
        >
          {saveError}
        </div>
      )}

      {activeMode === 'explore' && topic && (
        <SimulatorHost
          kind={topic.simulatorKind}
          params={topic.simulatorParams}
          zone={zone}
          onComplete={() => {
            void handleExploreComplete();
          }}
        />
      )}

      {activeMode === 'learn' && topic && (
        <LearnStageView
          topic={topic}
          zone={zone}
          onComplete={() => {
            void handleLearnComplete();
          }}
        />
      )}

      {activeMode === 'practice' && topic && !practiceSummary && (
        <PracticeStageView
          key={`${topic.id}-${practiceAttempt}`}
          topic={topic}
          zone={zone}
          initialSeed={practiceAttempt}
          onComplete={(summary) => {
            void handlePracticeComplete(summary);
          }}
        />
      )}

      {activeMode === 'practice' && practiceSummary && (
        <section
          data-testid="practice-complete-panel"
          className="flex flex-col gap-4 rounded-mq-card border border-emerald-400 bg-mq-surface p-6 shadow-sm"
        >
          <h2 className="text-xl font-bold text-mq-text">Ringkasan Latihan</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-mq-surface-2 p-3 text-center">
              <p className="text-xs text-mq-muted">Penguasaan</p>
              <p className="text-lg font-bold text-mq-primary">{practiceSummary.masteryScore}%</p>
            </div>
            <div className="rounded-xl bg-mq-surface-2 p-3 text-center">
              <p className="text-xs text-mq-muted">Bintang</p>
              <p className="text-lg font-bold text-mq-text">{practiceSummary.stars}/3</p>
            </div>
            <div className="rounded-xl bg-mq-surface-2 p-3 text-center">
              <p className="text-xs text-mq-muted">XP</p>
              <p className="text-lg font-bold text-mq-text">+{practiceSummary.earnedXp}</p>
            </div>
            <div className="rounded-xl bg-mq-surface-2 p-3 text-center">
              <p className="text-xs text-mq-muted">Koin</p>
              <p className="text-lg font-bold text-mq-text">+{practiceSummary.earnedCoins}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setPracticeSummary(null);
                setPracticeAttempt((prev) => prev + 1);
                setStatusNotice(null);
              }}
              className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
            >
              Ulangi Latihan
            </button>
            {chapter && (
              <button
                type="button"
                onClick={() => {
                  setPracticeSummary(null);
                  setActiveMode('boss');
                }}
                className={`rounded-xl bg-mq-primary px-5 py-2.5 text-sm font-bold text-mq-primary-fg shadow-sm ${buttonMinClass}`}
              >
                Lawan Penjaga Bab
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className={`rounded-xl border border-mq-border bg-mq-surface px-4 py-2 text-sm font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
            >
              Kembali ke Bab
            </button>
          </div>
        </section>
      )}

      {activeMode === 'boss' && chapter && !bossSummary && (
        <BossBattleView
          chapter={chapter}
          topics={chapterTopics}
          zone={zone}
          onComplete={(summary) => {
            void handleBossComplete(summary);
          }}
        />
      )}

      {activeMode === 'boss' && bossSummary && (
        <section
          data-testid="boss-complete-panel"
          className="flex flex-col gap-4 rounded-mq-card border border-emerald-400 bg-mq-surface p-6 shadow-sm"
        >
          <h2 className="text-xl font-bold text-mq-text">
            {chapter?.bossName} Berhasil Dikalahkan!
          </h2>
          <p className="text-sm text-mq-muted">
            Hadiah kemenangan: +{bossSummary.earnedXp} XP dan +{bossSummary.earnedCoins} Koin.
          </p>
          <button
            type="button"
            onClick={onExit}
            className={`self-start rounded-xl bg-mq-primary px-5 py-2.5 text-sm font-bold text-mq-primary-fg shadow-sm ${buttonMinClass}`}
          >
            Kembali ke Bab
          </button>
        </section>
      )}
    </main>
  );
}
