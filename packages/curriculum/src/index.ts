import type { ChapterDef, TopicDef, WorldDef } from '@mathquest/shared';
import { CHAPTERS_1_TO_6, TOPICS_1_TO_6 } from './chapters-1-6.js';
import { CHAPTERS_7_TO_12, TOPICS_7_TO_12 } from './chapters-7-12.js';
import { WORLDS } from './worlds.js';

export { WORLDS };

/** All 24 core chapters across the 12 Worlds (2 chapters per world). */
export const CHAPTERS: readonly ChapterDef[] = [
  ...CHAPTERS_1_TO_6,
  ...CHAPTERS_7_TO_12,
];

/** All 72 core curriculum topics across the 24 chapters (3 topics per chapter). */
export const TOPICS: readonly TopicDef[] = [
  ...TOPICS_1_TO_6,
  ...TOPICS_7_TO_12,
];

const WORLD_MAP = new Map<string, WorldDef>(WORLDS.map((w) => [w.id, w]));
const CHAPTER_MAP = new Map<string, ChapterDef>(CHAPTERS.map((c) => [c.id, c]));
const TOPIC_MAP = new Map<string, TopicDef>(TOPICS.map((t) => [t.id, t]));
const TOPICS_BY_CHAPTER = new Map<string, TopicDef[]>();

for (const topic of TOPICS) {
  const bucket = TOPICS_BY_CHAPTER.get(topic.chapterId);
  if (bucket) {
    bucket.push(topic);
  } else {
    TOPICS_BY_CHAPTER.set(topic.chapterId, [topic]);
  }
}

/** Look up a World definition by its ID (`w1`..`w12`). */
export function getWorldById(id: string): WorldDef | undefined {
  return WORLD_MAP.get(id);
}

/** Look up a Chapter definition by its ID (`w1-c1`..`w12-c2`). */
export function getChapterById(id: string): ChapterDef | undefined {
  return CHAPTER_MAP.get(id);
}

/** Look up a Topic definition by its ID (`w1-c1-t1`..`w12-c2-t3`). */
export function getTopicById(id: string): TopicDef | undefined {
  return TOPIC_MAP.get(id);
}

/** Return the ordered list of topics belonging to a Chapter. */
export function getChapterTopics(chapterId: string): TopicDef[] {
  return [...(TOPICS_BY_CHAPTER.get(chapterId) ?? [])].sort(
    (a, b) => a.order - b.order,
  );
}
