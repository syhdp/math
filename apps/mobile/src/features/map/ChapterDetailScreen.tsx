import { useEffect } from 'react';
import { getChapterById, getChapterTopics, getWorldById } from '@mathquest/curriculum';
import type { TopicProgress } from '@mathquest/shared';
import { ttsService } from '../../services/tts';
import { useAppStore } from '../../store/useAppStore';
import { useZone } from '../../theme/ZoneProvider';
import { getTopicStageAvailability } from './progressionRules';

export interface ChapterDetailScreenProps {
  chapterId: string;
  onBack: () => void;
  onOpenSession: (
    topicId: string,
    mode: 'explore' | 'learn' | 'practice' | 'boss',
    chapterId: string,
  ) => void;
}

function getTopicStatusLabel(progress: TopicProgress | undefined): string {
  if (!progress) return 'Siap Dimulai';
  switch (progress.status) {
    case 'placed_out':
      return 'Dikuasai (Penempatan)';
    case 'mastered':
      return 'Dikuasai';
    case 'remedial':
      return 'Misi Tambal Fondasi';
    case 'in_progress':
      return `Proses (${progress.masteryScore}%)`;
    default:
      return 'Siap Dimulai';
  }
}

/**
 * Displays a Chapter's 3 sequential topics (`Explore -> Learn -> Practice`) and
 * the Chapter Boss Battle ("Lawan Penjaga Bab") which unlocks once all 3 topics
 * reach `masteryScore >= 60` or `'mastered'`/`'placed_out'`.
 */
export function ChapterDetailScreen({
  chapterId,
  onBack,
  onOpenSession,
}: ChapterDetailScreenProps) {
  const { zone, isCilik, buttonMinClass } = useZone();
  const progressMap = useAppStore((state) => state.progressMap);
  const ttsEnabled = useAppStore((state) => state.ttsEnabled);

  const chapter = getChapterById(chapterId);
  const world = chapter ? getWorldById(chapter.worldId) : undefined;
  const topics = getChapterTopics(chapterId);

  useEffect(() => {
    if (!ttsEnabled || !isCilik || !chapter) return;
    void ttsService.speak(
      `${chapter.title}. Mulai dari Explore, lalu Learn, lalu Practice.`,
      zone,
    );
  }, [chapter, isCilik, ttsEnabled, zone]);

  if (!chapter) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <section className="flex flex-col gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-6">
          <h1 className="text-xl font-bold text-mq-text">Bab tidak ditemukan</h1>
          <button
            type="button"
            onClick={onBack}
            className={`self-start rounded-xl bg-mq-primary px-4 py-2 font-semibold text-mq-primary-fg ${buttonMinClass}`}
          >
            Kembali
          </button>
        </section>
      </main>
    );
  }

  const chapterAvailability = getTopicStageAvailability(
    topics,
    progressMap,
    topics[0]?.id ?? '',
  );
  const bossTopicId = topics[0]?.id ?? chapter.topicIds[0] ?? '';

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 p-4 sm:p-6">
      <header className="flex flex-col gap-3 rounded-mq-card border border-mq-border bg-mq-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
          >
            Kembali ke Peta
          </button>
          <span className="rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-semibold text-mq-primary">
            {chapter.gradeMapping}
          </span>
        </div>

        <div className="space-y-1">
          {world && <p className="text-xs font-medium text-mq-muted">{world.title}</p>}
          <h1 className="text-2xl font-bold text-mq-text">{chapter.title}</h1>
          <p className="text-sm text-mq-muted">
            {isCilik
              ? 'Ikuti langkah Explore, Learn, lalu Practice untuk membuka Penjaga Bab.'
              : chapter.description}
          </p>
        </div>
      </header>

      <section aria-label="Daftar Topik Bab" className="flex flex-col gap-4">
        {topics.map((topic, index) => {
          const progress = progressMap[topic.id];
          const availability = getTopicStageAvailability(topics, progressMap, topic.id);

          return (
            <article
              key={topic.id}
              data-testid={`topic-card-${topic.id}`}
              className="flex flex-col gap-3 rounded-mq-card border border-mq-border bg-mq-surface p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-mq-primary">
                    Topik {index + 1}
                  </span>
                  <h2 className="text-lg font-bold text-mq-text">{topic.title}</h2>
                </div>
                <span className="rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-semibold text-mq-text">
                  {getTopicStatusLabel(progress)}
                </span>
              </div>

              {!isCilik && <p className="text-sm text-mq-muted">{topic.summary}</p>}

              <div className="flex flex-wrap items-center gap-4 text-xs text-mq-muted">
                <span>Penguasaan: {progress?.masteryScore ?? 0}%</span>
                <span>Bintang: {progress?.bestStars ?? 0}/3</span>
              </div>

              <div className="grid gap-2 pt-1 sm:grid-cols-3">
                <button
                  type="button"
                  disabled={!availability.explore}
                  onClick={() => onOpenSession(topic.id, 'explore', chapter.id)}
                  className={`rounded-xl bg-mq-primary px-4 py-2.5 text-sm font-semibold text-mq-primary-fg disabled:cursor-not-allowed disabled:opacity-45 ${buttonMinClass}`}
                >
                  Explore
                </button>
                <button
                  type="button"
                  disabled={!availability.learn}
                  onClick={() => onOpenSession(topic.id, 'learn', chapter.id)}
                  className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2.5 text-sm font-semibold text-mq-text hover:border-mq-primary disabled:cursor-not-allowed disabled:opacity-45 ${buttonMinClass}`}
                >
                  Learn
                </button>
                <button
                  type="button"
                  disabled={!availability.practice}
                  onClick={() => onOpenSession(topic.id, 'practice', chapter.id)}
                  className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2.5 text-sm font-semibold text-mq-text hover:border-mq-primary disabled:cursor-not-allowed disabled:opacity-45 ${buttonMinClass}`}
                >
                  Practice
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <section
        data-testid="chapter-boss-card"
        className="flex flex-col gap-3 rounded-mq-card border border-mq-primary bg-mq-surface-2 p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-mq-primary">
              Pertarungan Penjaga Bab
            </span>
            <h2 className="text-xl font-bold text-mq-text">{chapter.bossName}</h2>
          </div>
          {zone === 'petualang' && (
            <span className="rounded-full bg-mq-surface px-3 py-1 text-xs font-semibold text-mq-text">
              HP Penjaga: 100
            </span>
          )}
        </div>

        <p className="text-sm text-mq-muted">
          {chapterAvailability.bossReady
            ? 'Semua topik sudah siap! Tantang penjaga bab dalam 5 soal gabungan.'
            : 'Kuasai minimal 60% pada semua 3 topik untuk membuka Pertarungan Bos.'}
        </p>

        <button
          type="button"
          disabled={!chapterAvailability.bossReady}
          onClick={() => onOpenSession(bossTopicId, 'boss', chapter.id)}
          className={`rounded-xl bg-mq-primary px-5 py-3 font-semibold text-mq-primary-fg disabled:cursor-not-allowed disabled:opacity-45 ${buttonMinClass}`}
        >
          Lawan Penjaga Bab
        </button>
      </section>
    </main>
  );
}
