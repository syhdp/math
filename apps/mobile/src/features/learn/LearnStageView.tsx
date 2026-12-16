import { useEffect, useMemo, useState } from 'react';
import type { AgeZone, LearnCard, TopicDef } from '@mathquest/shared';
import { KaTeXText } from '../../components/KaTeXText';
import { ttsService } from '../../services/tts';
import { useAppStore } from '../../store/useAppStore';

export interface LearnStageViewProps {
  topic: TopicDef;
  zone: AgeZone;
  onComplete: () => void;
}

function stripKatexDelimiters(input: string): string {
  return input.replace(/\$\$/g, '').replace(/\$/g, '');
}

function buildCardSpeechText(topic: TopicDef, card: LearnCard | undefined): string {
  if (!card) {
    return `${topic.title}. ${topic.summary}`;
  }
  const intuition = stripKatexDelimiters(card.intuition);
  const example = stripKatexDelimiters(card.exampleProblem);
  return `${card.title}. ${intuition} Contoh: ${example}`;
}

/**
 * Stage 2 (`Learn`): structured step-by-step concept cards with KaTeX formulas,
 * Indonesian real-world examples, `"Jebakan Umum (Hati-hati!)"` callout, and
 * adaptive Indonesian TTS (auto-spoken in `cilik` zone).
 */
export function LearnStageView({ topic, zone, onComplete }: LearnStageViewProps) {
  const ttsEnabled = useAppStore((state) => state.ttsEnabled);
  const isCilik = zone === 'cilik';
  const buttonMinClass = isCilik ? 'min-h-[56px] min-w-[56px]' : 'min-h-[44px] min-w-[44px]';

  const cards = topic.learnCards;
  const [cardIndex, setCardIndex] = useState(0);

  useEffect(() => {
    setCardIndex(0);
  }, [topic.id]);

  const safeIndex = Math.min(cardIndex, Math.max(0, cards.length - 1));
  const currentCard = cards[safeIndex];
  const isLastCard = cards.length === 0 || safeIndex >= cards.length - 1;

  const speechText = useMemo(
    () => buildCardSpeechText(topic, currentCard),
    [topic, currentCard],
  );

  useEffect(() => {
    if (!ttsEnabled || !isCilik) return;
    void ttsService.speak(speechText, zone);
  }, [isCilik, speechText, ttsEnabled, zone]);

  return (
    <section
      data-testid="learn-stage"
      data-zone={zone}
      className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-5 text-mq-text shadow-sm"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-mq-border pb-3">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-mq-primary">
            Tahap Learn • {cards.length > 0 ? `Kartu ${safeIndex + 1} dari ${cards.length}` : 'Ringkasan'}
          </span>
          <h2 className="text-xl font-bold text-mq-text">{topic.title}</h2>
        </div>
        <button
          type="button"
          aria-label="Dengarkan materi"
          onClick={() => {
            void ttsService.speak(speechText, zone, { force: true });
          }}
          className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-semibold text-mq-text transition hover:border-mq-primary active:scale-95 ${buttonMinClass}`}
        >
          Dengarkan
        </button>
      </header>

      {currentCard ? (
        <article className="flex flex-col gap-4">
          <div className="rounded-xl border border-mq-border bg-mq-surface-2/60 p-4">
            <h3 className="text-lg font-bold text-mq-text">{currentCard.title}</h3>
            <p className={`mt-2 leading-relaxed text-mq-text ${isCilik ? 'text-base' : 'text-sm'}`}>
              <KaTeXText text={currentCard.intuition} />
            </p>

            {currentCard.formulaKatex && (
              <div
                data-testid="learn-formula-box"
                className="mt-3 rounded-xl border border-mq-primary/30 bg-mq-surface px-4 py-3 text-center text-base font-semibold text-mq-text"
              >
                <KaTeXText text={currentCard.formulaKatex} />
              </div>
            )}
          </div>

          <div className="rounded-xl border border-mq-border bg-mq-surface p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-mq-accent">
              Contoh Nyata
            </p>
            <p className={`mt-1.5 font-medium text-mq-text ${isCilik ? 'text-base' : 'text-sm'}`}>
              <KaTeXText text={currentCard.exampleProblem} />
            </p>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-mq-text">
              {currentCard.exampleSteps.map((step, idx) => (
                <li key={idx} className="leading-relaxed">
                  <KaTeXText text={step} />
                </li>
              ))}
            </ol>
          </div>
        </article>
      ) : (
        <p className="text-sm text-mq-muted">{topic.summary}</p>
      )}

      <aside
        data-testid="common-pitfall-box"
        className="rounded-xl border border-amber-400/60 bg-amber-50/80 p-4 text-slate-900 dark:bg-amber-950/30 dark:text-amber-100"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
          Jebakan Umum (Hati-hati!)
        </p>
        <p className="mt-1 text-sm leading-relaxed">
          <KaTeXText text={topic.commonPitfall} />
        </p>
      </aside>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-mq-border pt-3">
        <button
          type="button"
          disabled={safeIndex === 0}
          onClick={() => setCardIndex((prev) => Math.max(0, prev - 1))}
          className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-semibold text-mq-text transition hover:border-mq-primary disabled:cursor-not-allowed disabled:opacity-45 ${buttonMinClass}`}
        >
          Sebelumnya
        </button>

        {isLastCard ? (
          <button
            type="button"
            onClick={onComplete}
            className={`rounded-xl bg-mq-primary px-5 py-2.5 text-sm font-bold text-mq-primary-fg shadow-sm transition active:scale-95 ${buttonMinClass}`}
          >
            Selesai Belajar & Lanjut Latihan
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCardIndex((prev) => Math.min(cards.length - 1, prev + 1))}
            className={`rounded-xl bg-mq-primary px-5 py-2.5 text-sm font-bold text-mq-primary-fg shadow-sm transition active:scale-95 ${buttonMinClass}`}
          >
            Kartu Berikutnya
          </button>
        )}
      </footer>
    </section>
  );
}
