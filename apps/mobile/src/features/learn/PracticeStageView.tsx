import { useEffect, useState } from 'react';
import { evaluateAnswer, generateQuestion } from '@mathquest/math-engine';
import type { AgeZone, GeneratedQuestion, TopicDef } from '@mathquest/shared';
import { KaTeXText } from '../../components/KaTeXText';
import { ZoneKeypad } from '../../components/ZoneKeypad';
import { ttsService } from '../../services/tts';
import { useAppStore } from '../../store/useAppStore';

export interface PracticeSummary {
  masteryScore: number;
  stars: number;
  earnedXp: number;
  earnedCoins: number;
}

export interface PracticeStageViewProps {
  topic: TopicDef;
  zone: AgeZone;
  initialSeed?: number;
  onComplete: (summary: PracticeSummary) => void;
}

const TOTAL_QUESTIONS = 5;
const CHOICE_LABELS = ['A', 'B', 'C', 'D'] as const;

function getInitialDifficulty(zone: AgeZone): 1 | 2 | 3 {
  return zone === 'cilik' ? 1 : 2;
}

function computePracticeSummary(scores: readonly number[]): PracticeSummary {
  const total = scores.reduce((sum, score) => sum + score, 0);
  const masteryScore = Math.max(0, Math.min(100, Math.round(total)));
  const stars = masteryScore >= 85 ? 3 : masteryScore >= 60 ? 2 : masteryScore >= 30 ? 1 : 0;
  const earnedXp = 15 + Math.round(masteryScore * 0.35);
  const earnedCoins = 5 + stars * 5;
  return { masteryScore, stars, earnedXp, earnedCoins };
}

/**
 * Stage 3 (`Practice`): 5-question adaptive session with 3-level progressive hints,
 * Indonesian distractor diagnosis, difficulty adaptation (`1 <-> 2 <-> 3`), and
 * zero life-lockout on repeated mistakes.
 */
export function PracticeStageView({
  topic,
  zone,
  initialSeed = 1,
  onComplete,
}: PracticeStageViewProps) {
  const ttsEnabled = useAppStore((state) => state.ttsEnabled);
  const isCilik = zone === 'cilik';
  const buttonMinClass = isCilik ? 'min-h-[56px] min-w-[56px]' : 'min-h-[44px] min-w-[44px]';

  const [questionIndex, setQuestionIndex] = useState(0);
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(() => getInitialDifficulty(zone));
  const [activeQuestion, setActiveQuestion] = useState<GeneratedQuestion>(() =>
    generateQuestion(topic.id, getInitialDifficulty(zone), initialSeed),
  );
  const [correctStreak, setCorrectStreak] = useState(0);
  const [wrongStreak, setWrongStreak] = useState(0);
  const [questionWrongCount, setQuestionWrongCount] = useState(0);
  const [revealedHintCount, setRevealedHintCount] = useState(0);
  const [keypadValue, setKeypadValue] = useState('');
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);
  const [questionSolved, setQuestionSolved] = useState(false);
  const [questionScores, setQuestionScores] = useState<number[]>([]);

  useEffect(() => {
    const startDiff = getInitialDifficulty(zone);
    setQuestionIndex(0);
    setDifficulty(startDiff);
    setActiveQuestion(generateQuestion(topic.id, startDiff, initialSeed));
    setCorrectStreak(0);
    setWrongStreak(0);
    setQuestionWrongCount(0);
    setRevealedHintCount(0);
    setKeypadValue('');
    setFeedback(null);
    setQuestionSolved(false);
    setQuestionScores([]);
  }, [topic.id, initialSeed, zone]);

  useEffect(() => {
    if (!ttsEnabled || !isCilik) return;
    const cleanPrompt = activeQuestion.prompt.replace(/\$/g, '');
    void ttsService.speak(cleanPrompt, zone);
  }, [activeQuestion.id, activeQuestion.prompt, isCilik, ttsEnabled, zone]);

  function handleSubmitAnswer(rawAnswer: string) {
    if (questionSolved) return;
    const trimmed = rawAnswer.trim();
    if (!trimmed) {
      setFeedback({
        isCorrect: false,
        message: 'Pilih atau tulis jawabanmu terlebih dahulu.',
      });
      return;
    }

    const evaluation = evaluateAnswer(activeQuestion, trimmed);
    if (evaluation.isCorrect) {
      const earnedQuestionScore = Math.max(
        8,
        20 - questionWrongCount * 3 - revealedHintCount * 2,
      );
      setQuestionScores((prev) => [...prev, earnedQuestionScore]);
      setQuestionSolved(true);
      setWrongStreak(0);
      setFeedback({
        isCorrect: true,
        message: activeQuestion.explanation,
      });

      const nextStreak = correctStreak + 1;
      if (nextStreak >= 2 && difficulty < 3) {
        setDifficulty((prev) => Math.min(3, prev + 1) as 1 | 2 | 3);
        setCorrectStreak(0);
      } else {
        setCorrectStreak(nextStreak);
      }
      return;
    }

    const nextWrongStreak = wrongStreak + 1;
    setCorrectStreak(0);
    setQuestionWrongCount((prev) => prev + 1);

    if (nextWrongStreak >= 2 && difficulty > 1) {
      setDifficulty((prev) => Math.max(1, prev - 1) as 1 | 2 | 3);
      setWrongStreak(0);
    } else {
      setWrongStreak(nextWrongStreak);
    }

    setFeedback({
      isCorrect: false,
      message:
        evaluation.diagnosticMessage ??
        'Belum tepat, coba periksa langkahmu atau tekan Minta Bantuan.',
    });
  }

  function advanceToQuestion(nextIndex: number, skipped = false) {
    const updatedScores = skipped ? [...questionScores, 0] : questionScores;
    if (skipped) {
      setQuestionScores(updatedScores);
    }

    if (nextIndex >= TOTAL_QUESTIONS) {
      onComplete(computePracticeSummary(updatedScores));
      return;
    }

    setQuestionIndex(nextIndex);
    setActiveQuestion(generateQuestion(topic.id, difficulty, initialSeed + nextIndex));
    setQuestionWrongCount(0);
    setRevealedHintCount(0);
    setKeypadValue('');
    setFeedback(null);
    setQuestionSolved(false);
  }

  const isLastQuestion = questionIndex >= TOTAL_QUESTIONS - 1;

  return (
    <section
      data-testid="practice-stage"
      data-zone={zone}
      data-difficulty={difficulty}
      data-question-difficulty={activeQuestion.difficulty}
      className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-5 text-mq-text shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-mq-border pb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-mq-primary">
            Tahap Practice • Soal {questionIndex + 1} dari {TOTAL_QUESTIONS}
          </span>
          <h2 className="text-lg font-bold text-mq-text">{topic.title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-semibold text-mq-text">
            Level {difficulty}
          </span>
          <button
            type="button"
            aria-label="Dengarkan soal"
            onClick={() => {
              void ttsService.speak(activeQuestion.prompt.replace(/\$/g, ''), zone, {
                force: true,
              });
            }}
            className={`rounded-xl border border-mq-border bg-mq-surface-2 px-3 py-1.5 text-xs font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
          >
            Dengarkan
          </button>
        </div>
      </header>

      <div className="rounded-xl border border-mq-border bg-mq-surface-2/50 p-4">
        <p className={`font-medium leading-relaxed text-mq-text ${isCilik ? 'text-lg' : 'text-base'}`}>
          <KaTeXText text={activeQuestion.prompt} />
        </p>
        {activeQuestion.promptKatex && (
          <div className="mt-3 rounded-lg border border-mq-border bg-mq-surface px-4 py-2 text-center text-base font-semibold">
            <KaTeXText text={activeQuestion.promptKatex} />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={revealedHintCount >= 3 || questionSolved}
          onClick={() => setRevealedHintCount((prev) => Math.min(3, prev + 1))}
          className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-semibold text-mq-text hover:border-mq-primary disabled:cursor-not-allowed disabled:opacity-45 ${buttonMinClass}`}
        >
          Minta Bantuan ({revealedHintCount}/3)
        </button>
        {questionWrongCount > 0 && !questionSolved && (
          <span className="text-xs font-medium text-mq-muted">
            Tidak ada pengurangan nyawa — terus coba sampai paham!
          </span>
        )}
      </div>

      {revealedHintCount > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-sky-300/60 bg-sky-50/70 p-3 text-sm text-slate-900 dark:bg-sky-950/30 dark:text-sky-100">
          {activeQuestion.hints.slice(0, revealedHintCount).map((hint, idx) => (
            <div key={idx} data-testid={`practice-hint-${idx + 1}`}>
              <span className="font-bold">Petunjuk {idx + 1}: </span>
              <KaTeXText text={hint} />
            </div>
          ))}
        </div>
      )}

      {activeQuestion.choices && activeQuestion.choices.length > 0 && (
        <div data-testid="practice-choices" className="grid gap-2.5 sm:grid-cols-2">
          {activeQuestion.choices.map((choice, idx) => (
            <button
              key={`${activeQuestion.id}-${choice}`}
              type="button"
              data-testid="practice-choice"
              data-choice-value={choice}
              disabled={questionSolved}
              onClick={() => handleSubmitAnswer(choice)}
              className={`flex items-center justify-start gap-2 rounded-xl border border-mq-border bg-mq-surface px-4 py-3 text-left font-semibold text-mq-text transition hover:border-mq-primary hover:bg-mq-surface-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 ${buttonMinClass}`}
            >
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mq-surface-2 text-xs font-bold text-mq-primary">
                {CHOICE_LABELS[idx] ?? idx + 1}
              </span>
              <KaTeXText text={choice} />
            </button>
          ))}
        </div>
      )}

      <ZoneKeypad
        zone={zone}
        value={keypadValue}
        onChange={setKeypadValue}
        onSubmit={() => handleSubmitAnswer(keypadValue)}
        disabled={questionSolved}
      />

      {feedback && (
        <div
          data-testid="practice-feedback"
          role="status"
          aria-live="polite"
          className={`rounded-xl border p-4 text-sm leading-relaxed ${
            feedback.isCorrect
              ? 'border-emerald-400 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100'
              : 'border-amber-400 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100'
          }`}
        >
          <p className="font-bold">
            {feedback.isCorrect ? 'Tepat Sekali!' : 'Diagnosis Jawaban:'}
          </p>
          <p className="mt-1">
            <KaTeXText text={feedback.message} />
          </p>
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-mq-border pt-3">
        {!questionSolved && questionWrongCount >= 3 && (
          <button
            type="button"
            onClick={() => advanceToQuestion(questionIndex + 1, true)}
            className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
          >
            Lewati Soal Ini
          </button>
        )}

        {questionSolved && (
          <button
            type="button"
            onClick={() => advanceToQuestion(questionIndex + 1, false)}
            className={`rounded-xl bg-mq-primary px-5 py-2.5 text-sm font-bold text-mq-primary-fg shadow-sm transition active:scale-95 ${buttonMinClass}`}
          >
            {isLastQuestion ? 'Selesai Latihan' : 'Soal Berikutnya'}
          </button>
        )}
      </footer>
    </section>
  );
}
