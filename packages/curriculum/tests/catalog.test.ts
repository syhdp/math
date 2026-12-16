import { describe, expect, it } from 'vitest';
import type { SimulatorKind } from '@mathquest/shared';
import {
  CHAPTERS,
  TOPICS,
  WORLDS,
  getChapterById,
  getChapterTopics,
  getTopicById,
  getWorldById,
} from '../src/index.js';

const ALL_SIMULATOR_KINDS: readonly SimulatorKind[] = [
  'counting-blocks',
  'place-value',
  'fraction-bar',
  'geometry-measurer',
  'number-line',
  'ratio-bar',
  'algebra-balance',
  'pythagoras-net',
  'data-probability',
  'function-parabola',
  'unit-circle',
  'calculus-tangent-area',
];

describe('@mathquest/curriculum catalog', () => {
  it('contains exactly 12 worlds, 24 chapters (2 per world), and 72 topics (3 per chapter)', () => {
    expect(WORLDS).toHaveLength(12);
    expect(CHAPTERS).toHaveLength(24);
    expect(TOPICS).toHaveLength(72);

    const worldOrders = WORLDS.map((w) => w.order);
    expect(worldOrders).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

    for (const world of WORLDS) {
      expect(world.chapterIds).toHaveLength(2);
      const worldChapters = CHAPTERS.filter((c) => c.worldId === world.id);
      expect(worldChapters).toHaveLength(2);
      expect(getWorldById(world.id)).toEqual(world);
    }

    for (const chapter of CHAPTERS) {
      expect(chapter.topicIds).toHaveLength(3);
      const chapterTopics = getChapterTopics(chapter.id);
      expect(chapterTopics).toHaveLength(3);
      expect(getChapterById(chapter.id)).toEqual(chapter);
    }
  });

  it('has unique IDs, uses all 12 simulatorKinds, and validates prerequisite references', () => {
    expect(new Set(WORLDS.map((w) => w.id)).size).toBe(12);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(24);
    const topicIds = new Set(TOPICS.map((t) => t.id));
    expect(topicIds.size).toBe(72);

    const usedSimulators = new Set(TOPICS.map((t) => t.simulatorKind));
    for (const kind of ALL_SIMULATOR_KINDS) {
      expect(usedSimulators.has(kind)).toBe(true);
    }

    for (const topic of TOPICS) {
      expect(getTopicById(topic.id)).toEqual(topic);
      expect(topic.learnCards.length).toBeGreaterThanOrEqual(1);
      expect(topic.commonPitfall.trim().length).toBeGreaterThan(10);
      expect(Object.keys(topic.simulatorParams).length).toBeGreaterThanOrEqual(1);

      for (const card of topic.learnCards) {
        expect(card.id.trim().length).toBeGreaterThan(0);
        expect(card.title.trim().length).toBeGreaterThan(0);
        expect(card.intuition.trim().length).toBeGreaterThan(5);
        expect(card.exampleProblem.trim().length).toBeGreaterThan(5);
        expect(card.exampleSteps.length).toBeGreaterThanOrEqual(1);
        for (const step of card.exampleSteps) {
          expect(step.trim().length).toBeGreaterThan(0);
        }
      }

      for (const prereqId of topic.prerequisiteTopicIds) {
        expect(topicIds.has(prereqId)).toBe(true);
        expect(prereqId).not.toBe(topic.id);
      }
    }
  });

  it('keeps cilik zone world learnCards concise (1-2 short sentences)', () => {
    const cilikWorlds = new Set(WORLDS.filter((w) => w.defaultZone === 'cilik').map((w) => w.id));
    const cilikTopics = TOPICS.filter((t) => cilikWorlds.has(t.worldId));
    expect(cilikTopics.length).toBeGreaterThan(0);
    for (const topic of cilikTopics) {
      for (const card of topic.learnCards) {
        const sentences = card.intuition
          .split(/[.!?]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        expect(sentences.length).toBeGreaterThanOrEqual(1);
        expect(sentences.length).toBeLessThanOrEqual(2);
      }
    }
  });
});
