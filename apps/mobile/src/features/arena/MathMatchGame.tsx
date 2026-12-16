import { useEffect, useMemo, useRef, useState } from 'react';
import { mulberry32 } from '@mathquest/math-engine';
import type { AgeZone, TopicDef } from '@mathquest/shared';
import { KaTeXText } from '../../components/KaTeXText';
import { useZone } from '../../theme/ZoneProvider';
import { generateMatchPairs, type ArenaSummary } from './arenaPool';

export interface MathMatchGameProps {
  topics: TopicDef[];
  zone: AgeZone;
  seed?: number;
  onComplete: (summary: ArenaSummary) => void;
  onExit: () => void;
}

interface MatchCard {
  pairId: string;
  kind: 'prompt' | 'answer';
  label: string;
}

function shuffleWithSeed<T>(items: readonly T[], seed: number): T[] {
  const rng = mulberry32(seed || 1);
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * *Cocokkan Pasangan* — 4 equivalent math expression/fraction/value pairs
 * that clear from the board as soon as the learner pairs them correctly.
 */
export function MathMatchGame({
  topics,
  zone,
  seed = 1,
  onComplete,
  onExit,
}: MathMatchGameProps) {
  const zoneCtx = useZone();
  const effectiveZone = zone ?? zoneCtx.zone;
  const isCilik = effectiveZone === 'cilik';
  const buttonMinClass = isCilik ? 'min-h-[56px] min-w-[56px]' : 'min-h-[44px] min-w-[44px]';

  const pairs = useMemo(() => generateMatchPairs(topics, seed), [seed, topics]);

  const promptCards = useMemo<MatchCard[]>(
    () =>
      shuffleWithSeed(
        pairs.map((p) => ({ pairId: p.id, kind: 'prompt' as const, label: p.prompt })),
        seed + 17,
      ),
    [pairs, seed],
  );

  const answerCards = useMemo<MatchCard[]>(
    () =>
      shuffleWithSeed(
        pairs.map((p) => ({ pairId: p.id, kind: 'answer' as const, label: p.answer })),
        seed + 53,
      ),
    [pairs, seed],
  );

  const [selectedCard, setSelectedCard] = useState<MatchCard | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    completedRef.current = false;
    setSelectedCard(null);
    setMatchedIds([]);
    setMistakes(0);
    setFeedback(null);
  }, [pairs]);

  const matchedSet = useMemo(() => new Set(matchedIds), [matchedIds]);

  useEffect(() => {
    if (pairs.length > 0 && matchedIds.length === pairs.length && !completedRef.current) {
      completedRef.current = true;
      const earnedXp = Math.max(12, pairs.length * 6 - mistakes * 2);
      const earnedCoins = Math.max(4, pairs.length * 2 - mistakes);
      onCompleteRef.current({
        mode: 'math-match',
        correctCount: pairs.length,
        totalCount: pairs.length + mistakes,
        earnedXp,
        earnedCoins,
      });
    }
  }, [matchedIds.length, mistakes, pairs.length]);

  function handleCardClick(card: MatchCard) {
    if (matchedSet.has(card.pairId) || completedRef.current) return;

    if (!selectedCard) {
      setSelectedCard(card);
      setFeedback(null);
      return;
    }

    if (selectedCard.kind === card.kind && selectedCard.pairId === card.pairId) {
      setSelectedCard(null);
      return;
    }

    if (selectedCard.kind === card.kind) {
      setSelectedCard(card);
      setFeedback(null);
      return;
    }

    if (selectedCard.pairId === card.pairId) {
      setMatchedIds((prev) => [...prev, card.pairId]);
      setSelectedCard(null);
      setFeedback('Cocok! Pasangan berhasil diselesaikan.');
    } else {
      setMistakes((prev) => prev + 1);
      setSelectedCard(null);
      setFeedback('Belum cocok, coba pasangan lainnya!');
    }
  }

  const remainingPromptCards = promptCards.filter((c) => !matchedSet.has(c.pairId));
  const remainingAnswerCards = answerCards.filter((c) => !matchedSet.has(c.pairId));

  return (
    <section
      data-testid="math-match-game"
      className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-5 text-mq-text shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-mq-border pb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-mq-primary">
            Arena • Cocokkan Pasangan
          </span>
          <h2 className="text-lg font-bold text-mq-text">
            {isCilik ? 'Pasangkan Soal dengan Jawabannya!' : 'Cari Pasangan Nilai yang Setara'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-bold text-mq-accent">
            Cocok: {matchedIds.length}/{pairs.length}
          </span>
          <button
            type="button"
            onClick={onExit}
            className={`rounded-xl border border-mq-border bg-mq-surface-2 px-3 py-2 text-xs font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
          >
            Keluar
          </button>
        </div>
      </header>

      {feedback && (
        <p
          aria-live="polite"
          className="rounded-xl border border-mq-border bg-mq-surface-2/70 px-3 py-2 text-xs font-semibold text-mq-text"
        >
          {feedback}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-mq-muted">
            Soal / Ekspresi
          </h3>
          {remainingPromptCards.map((card) => {
            const isSelected =
              selectedCard?.kind === card.kind && selectedCard?.pairId === card.pairId;
            return (
              <button
                key={`prompt-${card.pairId}`}
                type="button"
                data-testid={`match-card-prompt-${card.pairId}`}
                data-pair-id={card.pairId}
                data-card-kind="prompt"
                aria-label={`Soal: ${card.label.replace(/\$/g, '')}`}
                aria-pressed={isSelected}
                onClick={() => handleCardClick(card)}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${buttonMinClass} ${
                  isSelected
                    ? 'border-mq-primary bg-mq-surface-2 text-mq-primary ring-2 ring-mq-primary/30'
                    : 'border-mq-border bg-mq-surface text-mq-text hover:border-mq-primary'
                }`}
              >
                <KaTeXText text={card.label} />
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-mq-muted">
            Nilai / Jawaban
          </h3>
          {remainingAnswerCards.map((card) => {
            const isSelected =
              selectedCard?.kind === card.kind && selectedCard?.pairId === card.pairId;
            return (
              <button
                key={`answer-${card.pairId}`}
                type="button"
                data-testid={`match-card-answer-${card.pairId}`}
                data-pair-id={card.pairId}
                data-card-kind="answer"
                aria-label={`Jawaban: ${card.label.replace(/\$/g, '')}`}
                aria-pressed={isSelected}
                onClick={() => handleCardClick(card)}
                className={`rounded-xl border px-4 py-3 text-center text-base font-bold transition ${buttonMinClass} ${
                  isSelected
                    ? 'border-mq-accent bg-mq-surface-2 text-mq-accent ring-2 ring-mq-accent/30'
                    : 'border-mq-border bg-mq-surface text-mq-text hover:border-mq-accent'
                }`}
              >
                <KaTeXText text={card.label} />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
