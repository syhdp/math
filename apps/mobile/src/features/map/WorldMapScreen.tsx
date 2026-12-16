import { useEffect, useMemo, useState } from 'react';
import {
  TOPICS,
  WORLDS,
  getChapterById,
  getChapterTopics,
} from '@mathquest/curriculum';
import { getRankTitle } from '@mathquest/shared';
import { ttsService } from '../../services/tts';
import { useAppStore } from '../../store/useAppStore';
import { useZone } from '../../theme/ZoneProvider';
import {
  ZONE_LABELS,
  getTopicStageAvailability,
  getWorldPrerequisiteHint,
  isTopicCleared,
} from './progressionRules';

export interface WorldMapScreenProps {
  onSelectChapter: (chapterId: string) => void;
  onOpenSession: (
    topicId: string,
    mode: 'explore' | 'learn' | 'practice' | 'boss',
    chapterId: string,
  ) => void;
  onStartPlacement: () => void;
}

const ZONE_HEADLINES = {
  cilik: {
    title: 'Peta Pulau Matematika',
    subtitle: 'Pilih pulau mana saja yang mau kamu jelajahi hari ini.',
    ttsWelcome: 'Halo! Pilih pulau matematika yang ingin kamu jelajahi.',
  },
  petualang: {
    title: 'Peta Petualangan 12 Dunia',
    subtitle: 'Semua dunia terbuka untuk dijelajahi. Kalahkan penjaga bab di setiap dunia!',
    ttsWelcome: '',
  },
  master: {
    title: 'Pohon Keahlian Matematika',
    subtitle: 'Akses bebas 12 dunia dari dasar hingga kalkulus awal dengan panduan prasyarat.',
    ttsWelcome: '',
  },
} as const;

/**
 * Guided Free-Browse 12-World Skill Tree map adapted across `cilik`, `petualang`, and `master`.
 * All 12 Worlds remain accessible (never hard-locked), surfacing soft prerequisite hints,
 * placement mastery badges, and "Misi Tambal Fondasi" remedial missions.
 */
export function WorldMapScreen({
  onSelectChapter,
  onOpenSession,
  onStartPlacement,
}: WorldMapScreenProps) {
  const { zone, isCilik, buttonMinClass } = useZone();
  const profile = useAppStore((state) => state.profile);
  const progressMap = useAppStore((state) => state.progressMap);
  const ttsEnabled = useAppStore((state) => state.ttsEnabled);

  const [expandedWorldId, setExpandedWorldId] = useState<string | null>(null);

  const copy = ZONE_HEADLINES[zone];

  useEffect(() => {
    if (!ttsEnabled || !isCilik || !copy.ttsWelcome) return;
    void ttsService.speak(copy.ttsWelcome, zone);
  }, [copy.ttsWelcome, isCilik, ttsEnabled, zone]);

  const remedialTopics = useMemo(
    () => TOPICS.filter((topic) => progressMap[topic.id]?.status === 'remedial'),
    [progressMap],
  );

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-5 p-4 sm:p-6">
      <header className="flex flex-col gap-3 rounded-mq-card border border-mq-border bg-mq-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-semibold text-mq-primary">
              {ZONE_LABELS[zone].name}
            </span>
            {profile && (
              <span className="text-xs font-medium text-mq-muted">
                Level {profile.level} • {getRankTitle(profile.level)} • {profile.coins} Koin
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-mq-text">{copy.title}</h1>
          <p className="text-sm text-mq-muted">{copy.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onStartPlacement}
          className={`shrink-0 rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2.5 text-sm font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
        >
          Tes Penempatan
        </button>
      </header>

      {remedialTopics.length > 0 && (
        <section
          data-testid="misi-tambal-fondasi"
          className="flex flex-col gap-3 rounded-mq-card border border-mq-primary bg-mq-surface-2 p-5 shadow-sm"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-mq-text">Misi Tambal Fondasi</h2>
            <p className="text-xs text-mq-muted">
              {isCilik
                ? 'Ayo kuatkan dulu topik penting ini!'
                : 'Selesaikan topik prasyarat berikut agar fondasi materimu makin kokoh.'}
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {remedialTopics.map((topic) => (
              <div
                key={topic.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-mq-border bg-mq-surface p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-mq-text">{topic.title}</p>
                  <p className="text-xs text-mq-muted">{topic.worldId.toUpperCase()}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSession(topic.id, 'explore', topic.chapterId)}
                  className={`shrink-0 rounded-xl bg-mq-primary px-3 py-2 text-xs font-semibold text-mq-primary-fg ${buttonMinClass}`}
                >
                  Tambal Fondasi
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section
        aria-label="Daftar 12 Dunia Matematika"
        className={zone === 'master' ? 'flex flex-col gap-3' : 'grid gap-4 md:grid-cols-2'}
      >
        {WORLDS.map((world) => {
          const worldTopics = world.chapterIds.flatMap((cid) => getChapterTopics(cid));
          const clearedCount = worldTopics.filter((t) => isTopicCleared(progressMap[t.id])).length;
          const placedOutCount = worldTopics.filter(
            (t) => progressMap[t.id]?.status === 'placed_out',
          ).length;
          const remedialCount = worldTopics.filter(
            (t) => progressMap[t.id]?.status === 'remedial',
          ).length;

          const prereqHint = getWorldPrerequisiteHint(world, progressMap);
          const isExpanded = expandedWorldId === world.id;

          return (
            <article
              key={world.id}
              data-world-id={world.id}
              className="flex flex-col gap-3 rounded-mq-card border border-mq-border bg-mq-surface p-4 shadow-sm"
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() =>
                  setExpandedWorldId((prev) => (prev === world.id ? null : world.id))
                }
                className={`flex w-full flex-col items-start gap-2 rounded-xl text-left transition hover:bg-mq-surface-2/60 ${
                  isCilik ? 'p-3' : 'p-2'
                } ${buttonMinClass}`}
              >
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-mq-surface-2 px-2.5 py-0.5 text-xs font-semibold text-mq-primary">
                    {zone === 'master' ? world.gradeRange : `${world.gradeRange} (${world.ageRange})`}
                  </span>
                  <span className="text-xs font-medium text-mq-muted">
                    {clearedCount}/{worldTopics.length} topik
                  </span>
                </div>

                <h2 className="text-base font-bold text-mq-text">{world.title}</h2>

                {!isCilik && <p className="text-xs text-mq-muted">{world.description}</p>}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {placedOutCount > 0 && (
                    <span className="rounded-full bg-mq-surface-2 px-2.5 py-0.5 text-xs font-semibold text-mq-accent">
                      Dikuasai (Penempatan)
                    </span>
                  )}
                  {placedOutCount === 0 && clearedCount === worldTopics.length && worldTopics.length > 0 && (
                    <span className="rounded-full bg-mq-surface-2 px-2.5 py-0.5 text-xs font-semibold text-mq-accent">
                      Dikuasai
                    </span>
                  )}
                  {remedialCount > 0 && (
                    <span className="rounded-full bg-mq-surface-2 px-2.5 py-0.5 text-xs font-semibold text-mq-primary">
                      Misi Tambal Fondasi ({remedialCount})
                    </span>
                  )}
                  {prereqHint.hasUnmetPrerequisites && (
                    <span className="rounded-full border border-mq-border bg-mq-surface-2 px-2.5 py-0.5 text-xs text-mq-muted">
                      Disarankan kuasai {prereqHint.recommendedTopicTitles.slice(0, 2).join(', ')}
                    </span>
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="flex flex-col gap-2 border-t border-mq-border pt-3">
                  {world.chapterIds.map((chapterId) => {
                    const chapter = getChapterById(chapterId);
                    if (!chapter) return null;
                    const chTopics = getChapterTopics(chapterId);
                    const chCleared = chTopics.filter((t) =>
                      isTopicCleared(progressMap[t.id]),
                    ).length;
                    const chPlacedOut = chTopics.some(
                      (t) => progressMap[t.id]?.status === 'placed_out',
                    );
                    const { bossReady } = getTopicStageAvailability(
                      chTopics,
                      progressMap,
                      chTopics[0]?.id ?? '',
                    );

                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        onClick={() => onSelectChapter(chapter.id)}
                        className={`flex flex-col items-start gap-1 rounded-xl border border-mq-border bg-mq-surface-2 p-3 text-left transition hover:border-mq-primary ${buttonMinClass}`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-sm font-bold text-mq-text">{chapter.title}</span>
                          <span className="text-xs font-semibold text-mq-primary">
                            {chCleared}/{chTopics.length}
                          </span>
                        </div>
                        <span className="text-xs text-mq-muted">{chapter.gradeMapping}</span>
                        {zone === 'petualang' && (
                          <span className="text-xs font-medium text-mq-muted">
                            Bos: {chapter.bossName} • HP 100 {bossReady ? '(Siap Ditantang!)' : ''}
                          </span>
                        )}
                        {chPlacedOut && (
                          <span className="text-xs font-semibold text-mq-accent">
                            Dikuasai (Penempatan)
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}
