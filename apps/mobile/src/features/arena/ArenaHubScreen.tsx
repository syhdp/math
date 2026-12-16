import { useMemo, useState } from 'react';
import { Eye, Layers, SearchCheck, Zap } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useZone } from '../../theme/ZoneProvider';
import {
  recordArenaRewards,
  selectArenaTopics,
  type ArenaMode,
  type ArenaSummary,
} from './arenaPool';
import { ErrorHunterGame } from './ErrorHunterGame';
import { MathMatchGame } from './MathMatchGame';
import { SpeedRushGame } from './SpeedRushGame';
import { VisualPuzzleGame } from './VisualPuzzleGame';

interface ArenaCardMeta {
  mode: ArenaMode;
  title: string;
  taglineByZone: Record<'cilik' | 'petualang' | 'master', string>;
  rewardHint: string;
}

const ARENA_GAMES: readonly ArenaCardMeta[] = [
  {
    mode: 'speed-rush',
    title: 'Kilat Hitung',
    taglineByZone: {
      cilik: 'Jawab cepat dalam 60 detik dan kumpulkan kombo seru!',
      petualang: 'Tantangan 60 detik beruntun dengan pengganda kombo hingga 5x.',
      master: 'Sprint akurasi dan kecepatan 60 detik dengan pengganda kombo.',
    },
    rewardHint: 'XP & Koin berdasar kombo',
  },
  {
    mode: 'math-match',
    title: 'Cocokkan Pasangan',
    taglineByZone: {
      cilik: 'Hubungkan soal dengan angka jawaban yang cocok!',
      petualang: 'Pasangkan ekspresi, pecahan, dan nilai yang setara.',
      master: 'Uji kecepatan mencocokkan bentuk ekuivalen matematika.',
    },
    rewardHint: '+12–24 XP • +4–8 Koin',
  },
  {
    mode: 'error-hunter',
    title: 'Detektif Salah Hitung',
    taglineByZone: {
      cilik: 'Cari satu langkah yang salah tulis seperti detektif!',
      petualang: 'Temukan langkah keliru di dalam solusi bertahap.',
      master: 'Audit langkah pembuktian/perhitungan untuk mendeteksi galat.',
    },
    rewardHint: '+15–24 XP • +5–8 Koin',
  },
  {
    mode: 'visual-puzzle',
    title: 'Teka-Teki Visual',
    taglineByZone: {
      cilik: 'Mainkan balok, pita, dan alat ukur seru!',
      petualang: 'Pecahkan teka-teki visual memakai simulator interaktif.',
      master: 'Eksplorasi invarian visual dan model geometris/analitis.',
    },
    rewardHint: '+15 XP • +6 Koin',
  },
];

function renderArenaIcon(mode: ArenaMode) {
  switch (mode) {
    case 'speed-rush':
      return <Zap className="h-5 w-5 text-mq-gold" aria-hidden="true" />;
    case 'math-match':
      return <Layers className="h-5 w-5 text-mq-primary" aria-hidden="true" />;
    case 'error-hunter':
      return <SearchCheck className="h-5 w-5 text-mq-accent" aria-hidden="true" />;
    case 'visual-puzzle':
      return <Eye className="h-5 w-5 text-mq-primary" aria-hidden="true" />;
  }
}

function formatArenaModeTitle(mode: ArenaMode): string {
  return ARENA_GAMES.find((g) => g.mode === mode)?.title ?? 'Mode Arena';
}

/**
 * Mode Arena hub providing 4 cross-level mini-games automatically scoped to the
 * learner's unlocked and `placed_out` curriculum topics (falling back to Dunia 1).
 */
export function ArenaHubScreen() {
  const { zone, isCilik, buttonMinClass } = useZone();
  const profile = useAppStore((state) => state.profile);
  const progressMap = useAppStore((state) => state.progressMap);

  const effectiveZone = profile?.activeZone ?? zone;
  const arenaTopics = useMemo(() => selectArenaTopics(progressMap), [progressMap]);

  const [activeMode, setActiveMode] = useState<ArenaMode | null>(null);
  const [roundSeed, setRoundSeed] = useState(1);
  const [lastSummary, setLastSummary] = useState<ArenaSummary | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const worldScopeLabel = useMemo(() => {
    const worldNumbers = Array.from(
      new Set(arenaTopics.map((t) => Number(t.worldId.replace(/^w/, '')) || 1)),
    ).sort((a, b) => a - b);
    if (worldNumbers.length === 0) return 'Dunia 1';
    if (worldNumbers.length === 1) return `Dunia ${worldNumbers[0]}`;
    return `Dunia ${worldNumbers[0]}–${worldNumbers[worldNumbers.length - 1]}`;
  }, [arenaTopics]);

  async function handleGameComplete(summary: ArenaSummary) {
    setSaveError(null);
    setLastSummary(summary);
    setActiveMode(null);
    try {
      await recordArenaRewards(summary.mode, summary);
    } catch {
      setSaveError('Hadiah Arena gagal disimpan ke penyimpanan lokal.');
    }
  }

  function startMode(mode: ArenaMode) {
    setLastSummary(null);
    setSaveError(null);
    setRoundSeed((prev) => prev + 1);
    setActiveMode(mode);
  }

  if (activeMode === 'speed-rush') {
    return (
      <main className="mx-auto max-w-3xl p-4 sm:p-6">
        <SpeedRushGame
          topics={arenaTopics}
          zone={effectiveZone}
          seed={roundSeed}
          onComplete={(s) => void handleGameComplete(s)}
          onExit={() => setActiveMode(null)}
        />
      </main>
    );
  }

  if (activeMode === 'math-match') {
    return (
      <main className="mx-auto max-w-3xl p-4 sm:p-6">
        <MathMatchGame
          topics={arenaTopics}
          zone={effectiveZone}
          seed={roundSeed}
          onComplete={(s) => void handleGameComplete(s)}
          onExit={() => setActiveMode(null)}
        />
      </main>
    );
  }

  if (activeMode === 'error-hunter') {
    return (
      <main className="mx-auto max-w-3xl p-4 sm:p-6">
        <ErrorHunterGame
          topics={arenaTopics}
          zone={effectiveZone}
          seed={roundSeed}
          onComplete={(s) => void handleGameComplete(s)}
          onExit={() => setActiveMode(null)}
        />
      </main>
    );
  }

  if (activeMode === 'visual-puzzle') {
    return (
      <main className="mx-auto max-w-3xl p-4 sm:p-6">
        <VisualPuzzleGame
          topics={arenaTopics}
          zone={effectiveZone}
          seed={roundSeed}
          onComplete={(s) => void handleGameComplete(s)}
          onExit={() => setActiveMode(null)}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-5 p-4 sm:p-6">
      <header className="flex flex-col gap-2 rounded-mq-card border border-mq-border bg-mq-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-mq-text">
            {isCilik ? 'Arena Permainan Matematika' : 'Mode Arena'}
          </h1>
          <p className="text-sm text-mq-muted">
            {isCilik
              ? 'Pilih permainan cepat yang kamu suka untuk dapat XP dan koin!'
              : '4 mini-game cepat yang otomatis menyesuaikan materi yang sudah kamu buka.'}
          </p>
        </div>

        <span
          data-testid="arena-pool-badge"
          className="self-start rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-semibold text-mq-primary"
        >
          Pool: {arenaTopics.length} topik ({worldScopeLabel})
        </span>
      </header>

      {saveError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900 dark:bg-rose-950/30 dark:text-rose-100"
        >
          {saveError}
        </div>
      )}

      {lastSummary && (
        <section
          data-testid="arena-result-banner"
          className="flex flex-col gap-3 rounded-mq-card border border-mq-gold bg-mq-surface-2 p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-mq-primary">
                Selesai • {formatArenaModeTitle(lastSummary.mode)}
              </p>
              <h2 className="text-lg font-bold text-mq-text">
                Hebat! +{lastSummary.earnedXp} XP & +{lastSummary.earnedCoins} Koin
              </h2>
              <p className="text-xs text-mq-muted">
                Jawaban benar: {lastSummary.correctCount}
                {lastSummary.totalCount > 0 ? ` dari ${lastSummary.totalCount}` : ''}
                {lastSummary.maxCombo && lastSummary.maxCombo > 1
                  ? ` • Kombo tertinggi ${lastSummary.maxCombo}x`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => startMode(lastSummary.mode)}
                className={`rounded-xl bg-mq-primary px-4 py-2 text-sm font-bold text-mq-primary-fg ${buttonMinClass}`}
              >
                Main Lagi
              </button>
              <button
                type="button"
                onClick={() => setLastSummary(null)}
                className={`rounded-xl border border-mq-border bg-mq-surface px-4 py-2 text-sm font-semibold text-mq-text ${buttonMinClass}`}
              >
                Tutup
              </button>
            </div>
          </div>
        </section>
      )}

      <section
        aria-label="Daftar Permainan Arena"
        className="grid gap-4 sm:grid-cols-2"
      >
        {ARENA_GAMES.map((game) => (
          <article
            key={game.mode}
            data-testid={`arena-card-${game.mode}`}
            className="flex flex-col justify-between gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-5 shadow-sm"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-lg font-bold text-mq-text">
                  {renderArenaIcon(game.mode)}
                  {game.title}
                </span>
                <span className="rounded-full bg-mq-surface-2 px-2.5 py-0.5 text-[11px] font-semibold text-mq-muted">
                  {game.rewardHint}
                </span>
              </div>
              <p className="text-sm text-mq-muted">{game.taglineByZone[effectiveZone]}</p>
            </div>

            <button
              type="button"
              onClick={() => startMode(game.mode)}
              className={`self-start rounded-xl bg-mq-primary px-5 py-2.5 text-sm font-bold text-mq-primary-fg shadow-sm transition hover:opacity-95 ${buttonMinClass}`}
            >
              Mainkan
            </button>
          </article>
        ))}
      </section>
    </main>
  );
}
