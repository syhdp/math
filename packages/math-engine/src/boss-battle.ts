import { getChapterById, getChapterTopics } from '@mathquest/curriculum';
import type { GeneratedQuestion } from '@mathquest/shared';
import { generateQuestionInternal } from './evaluate.js';
import type { Difficulty } from './generators/types.js';
import { deriveSeed } from './prng.js';

const CHAPTER_STORY_TOPIC: Record<string, string> = {
  'w1-c1': 'w1-c1-t2',
  'w1-c2': 'w1-c2-t3',
  'w2-c1': 'w2-c1-t3',
  'w2-c2': 'w2-c2-t3',
  'w3-c1': 'w3-c1-t3',
  'w3-c2': 'w3-c2-t3',
  'w4-c1': 'w4-c1-t2',
  'w4-c2': 'w4-c2-t3',
  'w5-c1': 'w5-c1-t1',
  'w5-c2': 'w5-c2-t2',
  'w6-c1': 'w6-c1-t3',
  'w6-c2': 'w6-c2-t3',
  'w7-c1': 'w7-c1-t1',
  'w7-c2': 'w7-c2-t3',
  'w8-c1': 'w8-c1-t3',
  'w8-c2': 'w8-c2-t2',
  'w9-c1': 'w9-c1-t1',
  'w9-c2': 'w9-c2-t3',
  'w10-c1': 'w10-c1-t2',
  'w10-c2': 'w10-c2-t3',
  'w11-c1': 'w11-c1-t3',
  'w11-c2': 'w11-c2-t1',
  'w12-c1': 'w12-c1-t3',
  'w12-c2': 'w12-c2-t2',
};

/**
 * Generate a 5-question Boss Battle for a Chapter:
 * 4 mixed topic questions spanning difficulties 1-3 plus 1 contextual Indonesian word problem.
 */
export function generateBossBattle(chapterId: string, seed: number): GeneratedQuestion[] {
  const chapter = getChapterById(chapterId);
  if (!chapter) {
    throw new Error(`Unknown chapterId: ${chapterId}`);
  }
  const topics = getChapterTopics(chapterId);
  if (topics.length < 3) {
    throw new Error(`Chapter ${chapterId} does not have 3 topics`);
  }

  const storyTopicId = CHAPTER_STORY_TOPIC[chapterId] ?? topics[2].id;
  const slots: ReadonlyArray<{
    topicId: string;
    difficulty: Difficulty;
    forceWordProblem?: boolean;
  }> = [
    { topicId: topics[0].id, difficulty: 1 },
    { topicId: topics[1].id, difficulty: 2 },
    { topicId: topics[2].id, difficulty: 2 },
    { topicId: topics[Math.abs(seed) % topics.length].id, difficulty: 3 },
    { topicId: storyTopicId, difficulty: 3, forceWordProblem: true },
  ];

  return slots.map((slot, idx) => {
    const qSeed = deriveSeed(seed, chapterId, idx);
    const question = generateQuestionInternal(slot.topicId, slot.difficulty, qSeed, {
      forceWordProblem: slot.forceWordProblem,
    });
    return {
      ...question,
      id: `${chapterId}-boss-s${seed}-q${idx + 1}`,
    };
  });
}
