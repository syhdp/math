import { describe, expect, it } from 'vitest';
import { TOPICS, WORLDS } from '@mathquest/curriculum';
import {
  finalizePlacement,
  generateQuestion,
  startPlacementTest,
  submitPlacementAnswer,
} from '../src/index.js';

describe('@mathquest/math-engine adaptive placement', () => {
  it('places student at World 5 with Worlds 1..4 placed out except missed prerequisites in remedialTopicIds', () => {
    let state = startPlacementTest(13);
    expect(state.recommendedZone).toBe('petualang');
    expect(state.currentQuestion).not.toBeNull();

    let missedPrereqTopicId: string | null = null;

    while (!state.isComplete && state.currentQuestion) {
      const q = state.currentQuestion;
      let isCorrect = q.worldOrder <= 4;

      // Once Phase 2 probes prerequisite worlds (1..4) or first time we see World 3 after W5 check,
      // simulate answering one prerequisite topic wrong to trigger "Misi Tambal Fondasi".
      if (q.worldOrder === 3 && missedPrereqTopicId === null && state.questionIndex >= 3) {
        isCorrect = false;
        missedPrereqTopicId = q.topicId;
      }

      state = submitPlacementAnswer(state, isCorrect);
    }

    expect(state.history.length).toBeGreaterThanOrEqual(8);
    expect(state.history.length).toBeLessThanOrEqual(12);

    const result = finalizePlacement(state);
    expect(result.targetWorldNumber).toBe(5);
    expect(result.recommendedZone).toBe('petualang');
    expect(missedPrereqTopicId).not.toBeNull();
    expect(result.remedialTopicIds).toContain(missedPrereqTopicId!);

    const worlds1To4Ids = new Set(
      WORLDS.filter((w) => w.order >= 1 && w.order <= 4).map((w) => w.id),
    );
    const expectedLowerTopicIds = TOPICS.filter((t) => worlds1To4Ids.has(t.worldId)).map(
      (t) => t.id,
    );

    for (const id of expectedLowerTopicIds) {
      if (result.remedialTopicIds.includes(id)) {
        expect(result.placedOutTopicIds).not.toContain(id);
      } else {
        expect(result.placedOutTopicIds).toContain(id);
      }
    }
  });

  it('places student at World 1 with empty placedOutTopicIds when World 1 questions are answered wrong', () => {
    let state = startPlacementTest(7);
    expect(state.recommendedZone).toBe('cilik');

    while (!state.isComplete && state.currentQuestion) {
      state = submitPlacementAnswer(state, false);
    }

    const result = finalizePlacement(state);
    expect(result.targetWorldNumber).toBe(1);
    expect(result.recommendedZone).toBe('cilik');
    expect(result.placedOutTopicIds).toEqual([]);
  });

  it('produces identical questions for identical (topicId, difficulty, seed)', () => {
    const q1 = generateQuestion('w7-c1-t2', 2, 12345);
    const q2 = generateQuestion('w7-c1-t2', 2, 12345);
    expect(q1).toEqual(q2);
  });
});
