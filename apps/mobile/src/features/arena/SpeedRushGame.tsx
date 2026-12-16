import { useEffect, useMemo, useRef, useState } from 'react';
import { TOPICS } from '@mathquest/curriculum';
import { evaluateAnswer, generateQuestion, mulberry32 } from '@mathquest/math-engine';
import type { AgeZone, GeneratedQuestion, TopicDef } from '@mathquest/shared';
import { KaTeXText } from '../../components/KaTeXText';
import { ZoneKeypad } from '../../components/ZoneKeypad';
import { useZone } from '../../theme/ZoneProvider';
import {
  deterministicShuffle,
  getArenaDifficultyForZone,
  type ArenaSummary,
} from './arenaPool';

export interface SpeedRushGameProps {
  topics: TopicDef[];
  zone: AgeZone;
  durationSeconds?: number;
  seed?: number;
  onComplete: (summary: ArenaSummary) => void;
  onExit: () => void;
}

const CHOICE_LABELS = ['A', 'B', 'C', 'D'] as const;

function buildSpeedQuestion(
  pool: readonly TopicDef[],
  zone: AgeZone,
  questionIndex: number,
  baseSeed: number,
): { question: GeneratedQuestion; qSeed: number; difficulty: 1 | 2 | 3 } {
  const effectivePool = pool.length > 0 ? pool : TOPICS.filter((t) => t.worldId === 'w1');
  const topic = effectivePool[questionIndex % effectivePool.length] ?? TOPICS[0];
  const difficulty = getArenaDifficultyForZone(zone);
  const qSeed = Math.max(1, baseSeed + questionIndex);
  return {
    question: generateQuestion(topic.id, difficulty, qSeed),
    qSeed,
    difficulty,
  };
}

function getComboMultiplier(combo: number): number {
  return Math.min(5, Math.max(1, combo));
}

/**
 * *Kilat Hitung* — 60-second speed rush mini-game with consecutive-answer
 * combo multipliers (`1x`..`5x`) and automatic completion when the timer expires.
 */
export function SpeedRushGame({
  topics,
  zone,
  durationSeconds = 60,
  seed = 1,
  onComplete,
  onExit,
}: SpeedRushGameProps) {
  const zoneCtx = useZone();
  const effectiveZone = zone ?? zoneCtx.zone;
  const isCilik = effectiveZone === 'cilik';
  const buttonMinClass = isCilik ? 'min-h-[56px] min-w-[56px]' : 'min-h-[44px] min-w-[44px]';

  const shuffledPool = useMemo(() => {
    const base = topics.length > 0 ? topics : TOPICS.filter((t) => t.worldId === 'w1');
    return deterministicShuffle(base, mulberry32(seed || 1));
  }, [topics, seed]);

  const [timeLeft, setTimeLeft] = useState<number>(Math.max(0, durationSeconds));
  const [questionIndex, setQuestionIndex] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [keypadValue, setKeypadValue] = useState('');
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);

  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const statsRef = useRef({ correctCount: 0, totalCount: 0, maxCombo: 0, score: 0 });
  statsRef.current = { correctCount, totalCount, maxCombo, score };

  useEffect(() => {
    completedRef.current = false;
    setTimeLeft(Math.max(0, durationSeconds));
    setQuestionIndex(0);
    setCombo(0);
    setMaxCombo(0);
    setScore(0);
    setCorrectCount(0);
    setTotalCount(0);
    setKeypadValue('');
    setFeedback(null);
  }, [durationSeconds, seed, shuffledPool]);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const intervalId = globalThis.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => {
      globalThis.clearInterval(intervalId);
    };
  }, [timeLeft > 0]);

  useEffect(() => {
    if (timeLeft === 0 && !completedRef.current) {
      completedRef.current = true;
      const stats = statsRef.current;
      const earnedXp =
        stats.correctCount > 0
          ? stats.correctCount * 6 + stats.maxCombo * 2
          : stats.totalCount > 0
            ? 5
            : 0;
      const earnedCoins =
        stats.correctCount > 0 ? Math.max(2, stats.correctCount * 2 + stats.maxCombo) : 0;

      onCompleteRef.current({
        mode: 'speed-rush',
        correctCount: stats.correctCount,
        totalCount: stats.totalCount,
        maxCombo: stats.maxCombo,
        earnedXp,
        earnedCoins,
        durationSeconds,
      });
    }
  }, [durationSeconds, timeLeft]);

  const activeEntry = useMemo(
    () => buildSpeedQuestion(shuffledPool, effectiveZone, questionIndex, seed),
    [effectiveZone, questionIndex, shuffledPool, seed],
  );
  const { question, qSeed, difficulty } = activeEntry;
  const multiplier = getComboMultiplier(combo);

  function handleAnswer(rawAnswer: string) {
    if (timeLeft <= 0 || completedRef.current) return;
    const trimmed = rawAnswer.trim();
    if (!trimmed) return;

    const evaluation = evaluateAnswer(question, trimmed);
    setTotalCount((prev) => prev + 1);

    if (evaluation.isCorrect) {
      const nextCombo = combo + 1;
      const nextMult = getComboMultiplier(nextCombo);
      const gainedScore = 10 * nextMult;
      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));
      setCorrectCount((prev) => prev + 1);
      setScore((prev) => prev + gainedScore);
      setFeedback({
        isCorrect: true,
        message: `Benar! +${gainedScore} poin (${nextMult}x)`,
      });
    } else {
      setCombo(0);
      setFeedback({
        isCorrect: false,
        message: 'Kurang tepat, lanjut ke soal berikutnya!',
      });
    }

    setKeypadValue('');
    setQuestionIndex((prev) => prev + 1);
  }

  return (
    <section
      data-testid="speed-rush-game"
      data-topic-id={question.topicId}
      data-difficulty={difficulty}
      data-question-seed={qSeed}
      className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-5 text-mq-text shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-mq-border pb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-mq-primary">
            Arena • Kilat Hitung
          </span>
          <h2 className="text-lg font-bold text-mq-text">
            {isCilik ? 'Jawab Cepat Sebanyak Mungkin!' : 'Mode Kilat 60 Detik'}
          </h2>
        </div>

        <button
          type="button"
          onClick={onExit}
          className={`rounded-xl border border-mq-border bg-mq-surface-2 px-3 py-2 text-xs font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
        >
          Keluar
        </button>
      </header>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-mq-border bg-mq-surface-2/60 px-3 py-2">
          <p className="text-[11px] font-semibold text-mq-muted">Waktu</p>
          <p data-testid="speed-timer" className="text-lg font-extrabold text-mq-primary">
            {timeLeft}d
          </p>
        </div>
        <div className="rounded-xl border border-mq-border bg-mq-surface-2/60 px-3 py-2">
          <p className="text-[11px] font-semibold text-mq-muted">Kombo</p>
          <p data-testid="speed-combo" className="text-lg font-extrabold text-mq-accent">
            {multiplier}x
          </p>
        </div>
        <div className="rounded-xl border border-mq-border bg-mq-surface-2/60 px-3 py-2">
          <p className="text-[11px] font-semibold text-mq-muted">Skor</p>
          <p data-testid="speed-score" className="text-lg font-extrabold text-mq-gold">
            {score}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          aria-live="polite"
          className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
            feedback.isCorrect
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100'
              : 'border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="rounded-xl border border-mq-border bg-mq-surface-2/50 p-4">
        <p className={`font-medium leading-relaxed text-mq-text ${isCilik ? 'text-lg' : 'text-base'}`}>
          <KaTeXText text={question.prompt} />
        </p>
        {question.promptKatex && (
          <div className="mt-3 rounded-lg border border-mq-border bg-mq-surface px-4 py-2 text-center text-base font-semibold">
            <KaTeXText text={question.promptKatex} />
          </div>
        )}
      </div>

      {question.choices && question.choices.length > 0 ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {question.choices.map((choice, idx) => (
            <button
              key={`${question.id}-${choice}`}
              type="button"
              data-testid="speed-choice"
              data-choice-value={choice}
              aria-label={`Pilihan ${CHOICE_LABELS[idx] ?? idx + 1}: ${choice.replace(/\$/g, '')}`}
              disabled={timeLeft <= 0}
              onClick={() => handleAnswer(choice)}
              className={`flex items-center gap-2 rounded-xl border border-mq-border bg-mq-surface px-4 py-3 text-left font-semibold text-mq-text transition hover:border-mq-primary hover:bg-mq-surface-2 active:scale-[0.99] disabled:opacity-50 ${buttonMinClass}`}
            >
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mq-surface-2 text-xs font-bold text-mq-primary">
                {CHOICE_LABELS[idx] ?? idx + 1}
              </span>
              <KaTeXText text={choice} />
            </button>
          ))}
        </div>
      ) : (
        <ZoneKeypad
          zone={effectiveZone}
          value={keypadValue}
          onChange={setKeypadValue}
          onSubmit={() => handleAnswer(keypadValue)}
          disabled={timeLeft <= 0}
        />
      )}
    </section>
  );
}
