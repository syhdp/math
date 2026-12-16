import type { GeneratedQuestion } from '@mathquest/shared';
import { generateQuestionInternal } from './evaluate.js';

export { mulberry32 } from './prng.js';
export { evaluateAnswer } from './evaluate.js';
export { generateBossBattle } from './boss-battle.js';
export {
  finalizePlacement,
  startPlacementTest,
  submitPlacementAnswer,
  type PlacementAnswerRecord,
  type PlacementState,
} from './placement.js';

/** Generate a deterministic procedural question for a topic, difficulty (1..3), and seed. */
export function generateQuestion(
  topicId: string,
  difficulty: 1 | 2 | 3,
  seed: number,
): GeneratedQuestion {
  return generateQuestionInternal(topicId, difficulty, seed);
}
