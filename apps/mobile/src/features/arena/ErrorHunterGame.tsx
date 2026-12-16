import { useEffect, useMemo, useState } from 'react';
import type { AgeZone, TopicDef } from '@mathquest/shared';
import { KaTeXText } from '../../components/KaTeXText';
import { useZone } from '../../theme/ZoneProvider';
import { generateErrorHunterChallenge, type ArenaSummary } from './arenaPool';

export interface ErrorHunterGameProps {
  topics: TopicDef[];
  zone: AgeZone;
  seed?: number;
  roundsCount?: number;
  onComplete: (summary: ArenaSummary) => void;
  onExit: () => void;
}

/**
 * *Detektif Salah Hitung* — presents a 3–5 step worked Indonesian math solution
 * with exactly one hidden arithmetic/algebraic bug for the learner to pinpoint.
 */
export function ErrorHunterGame({
  topics,
  zone,
  seed = 1,
  roundsCount = 3,
  onComplete,
  onExit,
}: ErrorHunterGameProps) {
  const zoneCtx = useZone();
  const effectiveZone = zone ?? zoneCtx.zone;
  const isCilik = effectiveZone === 'cilik';
  const buttonMinClass = isCilik ? 'min-h-[56px] min-w-[56px]' : 'min-h-[44px] min-w-[44px]';

  const safeRounds = Math.max(1, roundsCount);

  const [roundIndex, setRoundIndex] = useState(0);
  const [foundBug, setFoundBug] = useState(false);
  const [hadWrongAttempt, setHadWrongAttempt] = useState(false);
  const [firstTryCount, setFirstTryCount] = useState(0);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);

  useEffect(() => {
    setRoundIndex(0);
    setFoundBug(false);
    setHadWrongAttempt(false);
    setFirstTryCount(0);
    setSelectedStep(null);
    setFeedback(null);
  }, [seed, safeRounds, topics]);

  const challenge = useMemo(
    () => generateErrorHunterChallenge(topics, seed + roundIndex),
    [roundIndex, seed, topics],
  );

  function handleStepTap(stepIndex: number) {
    if (foundBug) return;
    setSelectedStep(stepIndex);

    if (stepIndex === challenge.buggyStepIndex) {
      setFoundBug(true);
      if (!hadWrongAttempt) {
        setFirstTryCount((prev) => prev + 1);
      }
      setFeedback({
        isCorrect: true,
        message: `Benar! ${challenge.explanation}`,
      });
    } else {
      setHadWrongAttempt(true);
      setFeedback({
        isCorrect: false,
        message: 'Kurang tepat — langkah ini masih sesuai. Periksa baris lainnya!',
      });
    }
  }

  function handleAdvance() {
    if (!foundBug) return;
    const isLastRound = roundIndex >= safeRounds - 1;
    if (isLastRound) {
      const earnedXp = Math.max(15, safeRounds * 7 + firstTryCount * 3);
      const earnedCoins = Math.max(5, safeRounds * 2 + firstTryCount);
      onComplete({
        mode: 'error-hunter',
        correctCount: firstTryCount,
        totalCount: safeRounds,
        earnedXp,
        earnedCoins,
      });
      return;
    }

    setRoundIndex((prev) => prev + 1);
    setFoundBug(false);
    setHadWrongAttempt(false);
    setSelectedStep(null);
    setFeedback(null);
  }

  const isLastRound = roundIndex >= safeRounds - 1;

  return (
    <section
      data-testid="error-hunter-game"
      className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-5 text-mq-text shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-mq-border pb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-mq-primary">
            Arena • Detektif Salah Hitung ({roundIndex + 1}/{safeRounds})
          </span>
          <h2 className="text-lg font-bold text-mq-text">{challenge.title}</h2>
        </div>

        <button
          type="button"
          onClick={onExit}
          className={`rounded-xl border border-mq-border bg-mq-surface-2 px-3 py-2 text-xs font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
        >
          Keluar
        </button>
      </header>

      <div className="rounded-xl border border-mq-border bg-mq-surface-2/60 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-mq-muted">
          Soal yang Dikerjakan
        </p>
        <p className={`mt-1 font-semibold text-mq-text ${isCilik ? 'text-lg' : 'text-base'}`}>
          <KaTeXText text={challenge.problemPrompt} />
        </p>
        <p className="mt-2 text-xs text-mq-muted">
          Ketuk tepat satu langkah di bawah ini yang mengandung kesalahan hitung!
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        {challenge.steps.map((stepText, idx) => {
          const isSelected = selectedStep === idx;
          const isSolvedCorrect = foundBug && idx === challenge.buggyStepIndex;
          return (
            <button
              key={`${challenge.id}-step-${idx}`}
              type="button"
              data-testid={`error-step-${idx}`}
              data-step-index={idx}
              aria-label={`Langkah ${idx + 1}: ${stepText.replace(/\$/g, '')}`}
              disabled={foundBug}
              onClick={() => handleStepTap(idx)}
              className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition disabled:cursor-default ${buttonMinClass} ${
                isSolvedCorrect
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/35 dark:text-emerald-100'
                  : isSelected && !foundBug
                    ? 'border-amber-400 bg-amber-50 text-amber-950 dark:bg-amber-950/35 dark:text-amber-100'
                    : 'border-mq-border bg-mq-surface text-mq-text hover:border-mq-primary'
              }`}
            >
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mq-surface-2 text-xs font-bold text-mq-primary">
                {idx + 1}
              </span>
              <span className="flex-1">
                <KaTeXText text={stepText} />
              </span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          data-testid="error-hunter-feedback"
          aria-live="polite"
          className={`rounded-xl border p-3.5 text-sm font-semibold ${
            feedback.isCorrect
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-100'
              : 'border-amber-300 bg-amber-50 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100'
          }`}
        >
          <KaTeXText text={feedback.message} />
        </div>
      )}

      {foundBug && (
        <button
          type="button"
          onClick={handleAdvance}
          className={`self-end rounded-xl bg-mq-primary px-5 py-2.5 text-sm font-bold text-mq-primary-fg shadow-sm transition hover:opacity-95 ${buttonMinClass}`}
        >
          {isLastRound ? 'Selesai' : 'Lanjut'}
        </button>
      )}
    </section>
  );
}
