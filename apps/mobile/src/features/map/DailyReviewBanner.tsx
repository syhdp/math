import { useMemo } from 'react';
import { getTopicById } from '@mathquest/curriculum';
import { useAppStore } from '../../store/useAppStore';
import { useZone } from '../../theme/ZoneProvider';

export interface DailyReviewBannerProps {
  nowMs?: number;
  onStartReview: (topicId: string, chapterId: string) => void;
}

/**
 * Spaced-repetition review banner surfacing topics whose `nextReviewAt <= nowMs`,
 * ordered oldest-due first so learners reinforce fading mastery timely.
 */
export function DailyReviewBanner({ nowMs, onStartReview }: DailyReviewBannerProps) {
  const { isCilik, buttonMinClass } = useZone();
  const progressMap = useAppStore((state) => state.progressMap);
  const effectiveNowMs = nowMs ?? Date.now();

  const dueTopics = useMemo(
    () =>
      Object.values(progressMap)
        .filter(
          (item) => item.nextReviewAt !== null && item.nextReviewAt <= effectiveNowMs,
        )
        .sort((a, b) => (a.nextReviewAt ?? 0) - (b.nextReviewAt ?? 0)),
    [effectiveNowMs, progressMap],
  );

  if (dueTopics.length === 0) {
    return null;
  }

  return (
    <section
      data-testid="daily-review-banner"
      aria-label="Ulasan Harian Spaced Repetition"
      className="flex flex-col gap-3 rounded-mq-card border border-mq-gold bg-mq-surface-2 p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="text-lg font-bold text-mq-text">
            {isCilik ? 'Ayo Mengulang Pelajaran!' : 'Ulasan Harian'}
          </h2>
          <p className="text-xs text-mq-muted">
            {isCilik
              ? 'Ada pelajaran yang siap diulang supaya makin ingat.'
              : 'Topik berikut sudah jatuh tempo untuk pengulangan terjadwal agar ingatan tetap tajam.'}
          </p>
        </div>
        <span className="rounded-full bg-mq-surface px-3 py-1 text-xs font-bold text-mq-gold">
          {dueTopics.length} Topik Siap Diulas
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {dueTopics.map((item) => {
          const topicDef = getTopicById(item.topicId);
          const title = topicDef?.title ?? item.topicId;

          return (
            <div
              key={item.topicId}
              data-testid="due-review-item"
              data-topic-id={item.topicId}
              className="flex items-center justify-between gap-3 rounded-xl border border-mq-border bg-mq-surface p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-mq-text">{title}</p>
                <p className="text-xs text-mq-muted">
                  Penguasaan: {item.masteryScore}% • {item.bestStars} Bintang
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartReview(item.topicId, item.chapterId)}
                className={`shrink-0 rounded-xl bg-mq-primary px-3.5 py-2 text-xs font-bold text-mq-primary-fg transition hover:opacity-95 ${buttonMinClass}`}
              >
                Ulas Sekarang
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
