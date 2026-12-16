import { useMemo } from 'react';
import { TOPICS } from '@mathquest/curriculum';
import { mulberry32 } from '@mathquest/math-engine';
import type { AgeZone, TopicDef } from '@mathquest/shared';
import { useZone } from '../../theme/ZoneProvider';
import { SimulatorHost } from '../simulators/SimulatorHost';
import type { ArenaSummary } from './arenaPool';

export interface VisualPuzzleGameProps {
  topics: TopicDef[];
  zone: AgeZone;
  seed?: number;
  onComplete: (summary: ArenaSummary) => void;
  onExit: () => void;
}

/**
 * *Teka-Teki Visual* — interactive visual math puzzle powered by `SimulatorHost`
 * matched to the learner's unlocked/placed-out topic pool.
 */
export function VisualPuzzleGame({
  topics,
  zone,
  seed = 1,
  onComplete,
  onExit,
}: VisualPuzzleGameProps) {
  const zoneCtx = useZone();
  const effectiveZone = zone ?? zoneCtx.zone;
  const isCilik = effectiveZone === 'cilik';
  const buttonMinClass = isCilik ? 'min-h-[56px] min-w-[56px]' : 'min-h-[44px] min-w-[44px]';

  const selectedTopic = useMemo(() => {
    const pool = topics.length > 0 ? topics : TOPICS.filter((t) => t.worldId === 'w1');
    const rng = mulberry32(seed || 1);
    const idx = Math.floor(rng() * pool.length);
    return pool[idx] ?? pool[0] ?? TOPICS[0];
  }, [seed, topics]);

  function handleCompleteRound() {
    onComplete({
      mode: 'visual-puzzle',
      correctCount: 1,
      totalCount: 1,
      earnedXp: 15,
      earnedCoins: 6,
    });
  }

  return (
    <section
      data-testid="visual-puzzle-game"
      data-topic-id={selectedTopic.id}
      className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-5 text-mq-text shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-mq-border pb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-mq-primary">
            Arena • Teka-Teki Visual
          </span>
          <h2 className="text-lg font-bold text-mq-text">{selectedTopic.title}</h2>
          <p className="text-xs text-mq-muted">
            {isCilik
              ? 'Sentuh dan ubah alat peraga di bawah untuk menyelesaikan teka-teki ini!'
              : 'Eksplorasi model visual berikut hingga target interaksi tercapai, lalu lanjutkan.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onExit}
          className={`rounded-xl border border-mq-border bg-mq-surface-2 px-3 py-2 text-xs font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
        >
          Keluar
        </button>
      </header>

      <SimulatorHost
        kind={selectedTopic.simulatorKind}
        params={selectedTopic.simulatorParams}
        zone={effectiveZone}
        onComplete={handleCompleteRound}
      />
    </section>
  );
}
