import { getChapterTopics, getTopicById } from '@mathquest/curriculum';
import type {
  AgeZone,
  PlacementResult,
  TopicDef,
  TopicProgress,
  WorldDef,
} from '@mathquest/shared';

export const ZONE_LABELS: Readonly<Record<AgeZone, { name: string; range: string }>> = {
  cilik: { name: 'Zona Cilik', range: '5–8 tahun' },
  petualang: { name: 'Zona Petualang', range: '9–14 tahun' },
  master: { name: 'Zona Master', range: '15–20 tahun' },
};

/** Resolve recommended adaptive zone from learner age (`5–20`). */
export function resolveZoneFromAge(age: number): AgeZone {
  if (age <= 8) return 'cilik';
  if (age <= 14) return 'petualang';
  return 'master';
}

export interface TopicStageAvailability {
  explore: boolean;
  learn: boolean;
  practice: boolean;
  bossReady: boolean;
}

export interface WorldPrerequisiteHint {
  hasUnmetPrerequisites: boolean;
  recommendedTopicTitles: string[];
}

/** Return whether a topic is already cleared via mastery or placement. */
export function isTopicCleared(progress: TopicProgress | undefined): boolean {
  return progress?.status === 'mastered' || progress?.status === 'placed_out';
}

function isBossQualified(progress: TopicProgress | undefined): boolean {
  return Boolean(progress && (progress.masteryScore >= 60 || isTopicCleared(progress)));
}

function deriveChapterId(topicId: string): string {
  const found = getTopicById(topicId);
  if (found) return found.chapterId;
  const lastDash = topicId.lastIndexOf('-');
  return lastDash > 0 ? topicId.slice(0, lastDash) : topicId;
}

/**
 * Compute sequential stage availability (`Explore -> Learn -> Practice -> Boss Battle`)
 * within a Chapter while keeping `Explore` always open.
 */
export function getTopicStageAvailability(
  chapterTopics: TopicDef[],
  progressMap: Record<string, TopicProgress>,
  topicId: string,
): TopicStageAvailability {
  const progress = progressMap[topicId];
  const autoUnlocked = isTopicCleared(progress);

  const explore = true;
  const learn = Boolean(progress?.exploreDone || autoUnlocked);
  const practice = Boolean(progress?.learnDone || autoUnlocked);
  const bossReady =
    chapterTopics.length > 0 &&
    chapterTopics.every((topic) => isBossQualified(progressMap[topic.id]));

  return { explore, learn, practice, bossReady };
}

/**
 * Compute soft cross-world prerequisite recommendations for Guided Free-Browse.
 * Worlds are never hard-locked; this only surfaces unmet prerequisite topic titles.
 */
export function getWorldPrerequisiteHint(
  world: WorldDef,
  progressMap: Record<string, TopicProgress>,
): WorldPrerequisiteHint {
  const worldTopics = world.chapterIds.flatMap((chapterId) => getChapterTopics(chapterId));
  const seenPrereqIds = new Set<string>();
  const recommendedTopicTitles: string[] = [];

  for (const topic of worldTopics) {
    for (const prereqId of topic.prerequisiteTopicIds) {
      if (seenPrereqIds.has(prereqId)) continue;
      seenPrereqIds.add(prereqId);

      const prereqTopic = getTopicById(prereqId);
      if (!prereqTopic || prereqTopic.worldId === world.id) continue;

      if (!isTopicCleared(progressMap[prereqId])) {
        recommendedTopicTitles.push(prereqTopic.title);
      }
    }
  }

  return {
    hasUnmetPrerequisites: recommendedTopicTitles.length > 0,
    recommendedTopicTitles,
  };
}

/**
 * Convert a finalized `PlacementResult` into `TopicProgress[]` records for `localStore`.
 * Marks Worlds `1..N-1` (minus weak prerequisites) as `'placed_out'` and weak
 * prerequisites as `'remedial'` ("Misi Tambal Fondasi").
 */
export function buildPlacementProgressRecords(
  userId: string,
  result: PlacementResult,
  nowIso = new Date().toISOString(),
): TopicProgress[] {
  const remedialSet = new Set(result.remedialTopicIds);
  const records: TopicProgress[] = [];

  for (const topicId of result.placedOutTopicIds) {
    if (remedialSet.has(topicId)) continue;
    records.push({
      userId,
      chapterId: deriveChapterId(topicId),
      topicId,
      status: 'placed_out',
      exploreDone: false,
      learnDone: false,
      masteryScore: 100,
      bestStars: 3,
      nextReviewAt: null,
      updatedAt: nowIso,
    });
  }

  for (const topicId of result.remedialTopicIds) {
    records.push({
      userId,
      chapterId: deriveChapterId(topicId),
      topicId,
      status: 'remedial',
      exploreDone: false,
      learnDone: false,
      masteryScore: 30,
      bestStars: 0,
      nextReviewAt: null,
      updatedAt: nowIso,
    });
  }

  return records;
}
