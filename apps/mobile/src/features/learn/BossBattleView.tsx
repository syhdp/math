import { useEffect, useMemo, useState } from 'react';
import { evaluateAnswer, generateBossBattle } from '@mathquest/math-engine';
import type { AgeZone, ChapterDef, TopicDef } from '@mathquest/shared';
import { KaTeXText } from '../../components/KaTeXText';
import { ZoneKeypad } from '../../components/ZoneKeypad';
import { ttsService } from '../../services/tts';
import { useAppStore } from '../../store/useAppStore';

export interface BossBattleSummary {
  won: boolean;
  weakTopicIds: string[];
  earnedXp: number;
  earnedCoins: number;
}

export interface BossBattleViewProps {
  chapter: ChapterDef;
  topics: TopicDef[];
  zone: AgeZone;
  initialSeed?: number;
  onComplete: (summary: BossBattleSummary) => void;
}

const PLAYER_MAX_HP = 3;
const BOSS_MAX_HP = 5;
const CHOICE_LABELS = ['A', 'B', 'C', 'D'] as const;

/**
 * Stage 4 (`Boss Battle`): 5-question chapter guardian battle (Player HP 3 vs Boss HP 5).
 * Defeat recommends weak topics and provides an immediate `"Coba Lagi"` reset with zero cooldown.
 */
export function BossBattleView({
  chapter,
  topics,
  zone,
  initialSeed = 1,
  onComplete,
}: BossBattleViewProps) {
  const ttsEnabled = useAppStore((state) => state.ttsEnabled);
  const isCilik = zone === 'cilik';
  const buttonMinClass = isCilik ? 'min-h-[56px] min-w-[56px]' : 'min-h-[44px] min-w-[44px]';

  const [seed, setSeed] = useState(initialSeed);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [bossHp, setBossHp] = useState(BOSS_MAX_HP);
  const [weakTopicIds, setWeakTopicIds] = useState<string[]>([]);
  const [keypadValue, setKeypadValue] = useState('');
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);
  const [battleState, setBattleState] = useState<'fighting' | 'defeat' | 'victory'>('fighting');

  useEffect(() => {
    setSeed(initialSeed);
    setQuestionIndex(0);
    setPlayerHp(PLAYER_MAX_HP);
    setBossHp(BOSS_MAX_HP);
    setWeakTopicIds([]);
    setKeypadValue('');
    setFeedback(null);
    setBattleState('fighting');
  }, [chapter.id, initialSeed]);

  const questions = useMemo(
    () => generateBossBattle(chapter.id, seed),
    [chapter.id, seed],
  );

  const currentQuestion = questions[Math.min(questionIndex, Math.max(0, questions.length - 1))];

  useEffect(() => {
    if (!ttsEnabled || !isCilik || battleState !== 'fighting' || !currentQuestion) return;
    void ttsService.speak(currentQuestion.prompt.replace(/\$/g, ''), zone);
  }, [battleState, currentQuestion, isCilik, ttsEnabled, zone]);

  function handleRetry() {
    setSeed((prev) => prev + 1);
    setQuestionIndex(0);
    setPlayerHp(PLAYER_MAX_HP);
    setBossHp(BOSS_MAX_HP);
    setWeakTopicIds([]);
    setKeypadValue('');
    setFeedback(null);
    setBattleState('fighting');
  }

  function handleSubmitAnswer(rawAnswer: string) {
    if (battleState !== 'fighting' || !currentQuestion) return;
    const trimmed = rawAnswer.trim();
    if (!trimmed) {
      setFeedback({
        isCorrect: false,
        message: 'Pilih atau tulis jawaban untuk menyerang Penjaga Bab.',
      });
      return;
    }

    const evaluation = evaluateAnswer(currentQuestion, trimmed);
    if (evaluation.isCorrect) {
      const nextBossHp = Math.max(0, bossHp - 1);
      setBossHp(nextBossHp);
      setKeypadValue('');

      if (nextBossHp === 0) {
        const earnedXp = 50 + playerHp * 10;
        const earnedCoins = 20 + playerHp * 5;
        setBattleState('victory');
        setFeedback({
          isCorrect: true,
          message: `Luar biasa! ${chapter.bossName} berhasil dikalahkan!`,
        });
        onComplete({
          won: true,
          weakTopicIds,
          earnedXp,
          earnedCoins,
        });
        return;
      }

      setFeedback({
        isCorrect: true,
        message: `Serangan tepat! HP ${chapter.bossName} berkurang 1.`,
      });
      setQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1));
      return;
    }

    const nextPlayerHp = Math.max(0, playerHp - 1);
    const nextWeakTopicIds = weakTopicIds.includes(currentQuestion.topicId)
      ? weakTopicIds
      : [...weakTopicIds, currentQuestion.topicId];

    setPlayerHp(nextPlayerHp);
    setWeakTopicIds(nextWeakTopicIds);
    setFeedback({
      isCorrect: false,
      message:
        evaluation.diagnosticMessage ??
        'Serangan meleset! Periksa kembali perhitunganmu.',
    });

    if (nextPlayerHp === 0) {
      setBattleState('defeat');
    }
  }

  const weakTopicItems = useMemo(() => {
    const topicById = new Map(topics.map((t) => [t.id, t.title]));
    return weakTopicIds.map((id) => ({ id, title: topicById.get(id) ?? id }));
  }, [topics, weakTopicIds]);

  return (
    <section
      data-testid="boss-battle-stage"
      data-zone={zone}
      className="flex flex-col gap-4 rounded-mq-card border border-mq-primary bg-mq-surface p-5 text-mq-text shadow-sm"
    >
      <header className="flex flex-col gap-3 border-b border-mq-border pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-mq-primary">
              Tahap Boss Battle • {chapter.title}
            </span>
            <h2 className="text-xl font-bold text-mq-text">{chapter.bossName}</h2>
          </div>
          {currentQuestion && battleState === 'fighting' && (
            <button
              type="button"
              aria-label="Dengarkan soal boss"
              onClick={() => {
                void ttsService.speak(currentQuestion.prompt.replace(/\$/g, ''), zone, {
                  force: true,
                });
              }}
              className={`rounded-xl border border-mq-border bg-mq-surface-2 px-3 py-1.5 text-xs font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
            >
              Dengarkan
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-mq-border bg-mq-surface-2/60 p-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>HP Kamu</span>
              <span data-testid="player-hp">
                {playerHp}/{PLAYER_MAX_HP}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="HP Kamu"
              aria-valuemin={0}
              aria-valuemax={PLAYER_MAX_HP}
              aria-valuenow={playerHp}
              className="mt-2 h-3 w-full overflow-hidden rounded-full bg-mq-surface"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${(playerHp / PLAYER_MAX_HP) * 100}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-mq-border bg-mq-surface-2/60 p-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>HP {chapter.bossName}</span>
              <span data-testid="boss-hp">
                {bossHp}/{BOSS_MAX_HP}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`HP ${chapter.bossName}`}
              aria-valuemin={0}
              aria-valuemax={BOSS_MAX_HP}
              aria-valuenow={bossHp}
              className="mt-2 h-3 w-full overflow-hidden rounded-full bg-mq-surface"
            >
              <div
                className="h-full rounded-full bg-rose-500 transition-all"
                style={{ width: `${(bossHp / BOSS_MAX_HP) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {battleState === 'defeat' && (
        <div
          data-testid="boss-defeat-panel"
          className="flex flex-col gap-3 rounded-xl border border-amber-400 bg-amber-50/80 p-4 text-slate-900 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <h3 className="text-lg font-bold">Penjaga Bab Masih Bertahan!</h3>
          <p className="text-sm">
            Kamu bisa langsung mencoba lagi tanpa waktu tunggu, atau memperkuat topik berikut:
          </p>
          {weakTopicItems.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm font-semibold">
              {weakTopicItems.map((item) => (
                <li key={item.id}>{item.title}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleRetry}
              className={`rounded-xl bg-mq-primary px-5 py-2.5 text-sm font-bold text-mq-primary-fg shadow-sm transition active:scale-95 ${buttonMinClass}`}
            >
              Coba Lagi
            </button>
            <button
              type="button"
              onClick={() =>
                onComplete({
                  won: false,
                  weakTopicIds,
                  earnedXp: 0,
                  earnedCoins: 0,
                })
              }
              className={`rounded-xl border border-mq-border bg-mq-surface px-4 py-2 text-sm font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
            >
              Tinjau Materi Bab
            </button>
          </div>
        </div>
      )}

      {battleState === 'victory' && (
        <div
          data-testid="boss-victory-panel"
          className="rounded-xl border border-emerald-400 bg-emerald-50 p-4 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100"
        >
          <h3 className="text-lg font-bold">Kemenangan! {chapter.bossName} Terkalahkan!</h3>
          <p className="mt-1 text-sm">Semua tantangan bab telah diselesaikan dengan gemilang.</p>
        </div>
      )}

      {battleState === 'fighting' && currentQuestion && (
        <>
          <div className="rounded-xl border border-mq-border bg-mq-surface-2/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-mq-muted">
              Serangan {questionIndex + 1} dari {questions.length}
            </p>
            <p className={`mt-1.5 font-medium leading-relaxed text-mq-text ${isCilik ? 'text-lg' : 'text-base'}`}>
              <KaTeXText text={currentQuestion.prompt} />
            </p>
            {currentQuestion.promptKatex && (
              <div className="mt-3 rounded-lg border border-mq-border bg-mq-surface px-4 py-2 text-center text-base font-semibold">
                <KaTeXText text={currentQuestion.promptKatex} />
              </div>
            )}
          </div>

          {currentQuestion.choices && currentQuestion.choices.length > 0 && (
            <div data-testid="boss-choices" className="grid gap-2.5 sm:grid-cols-2">
              {currentQuestion.choices.map((choice, idx) => (
                <button
                  key={`${currentQuestion.id}-${choice}`}
                  type="button"
                  data-testid="boss-choice"
                  data-choice-value={choice}
                  onClick={() => handleSubmitAnswer(choice)}
                  className={`flex items-center justify-start gap-2 rounded-xl border border-mq-border bg-mq-surface px-4 py-3 text-left font-semibold text-mq-text transition hover:border-mq-primary hover:bg-mq-surface-2 active:scale-[0.99] ${buttonMinClass}`}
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
          />
        </>
      )}

      {feedback && battleState === 'fighting' && (
        <div
          data-testid="boss-feedback"
          role="status"
          aria-live="polite"
          className={`rounded-xl border p-3 text-sm ${
            feedback.isCorrect
              ? 'border-emerald-400 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100'
              : 'border-amber-400 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100'
          }`}
        >
          <KaTeXText text={feedback.message} />
        </div>
      )}
    </section>
  );
}
