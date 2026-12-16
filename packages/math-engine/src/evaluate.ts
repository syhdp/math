import type { GeneratedQuestion } from '@mathquest/shared';
import { deriveSeed, mulberry32 } from './prng.js';
import type { Difficulty, TopicGenerator } from './generators/types.js';
import { GENERATORS_WORLDS_1_TO_6 } from './generators/worlds-1-6.js';
import { GENERATORS_WORLDS_7_TO_12 } from './generators/worlds-7-12.js';

const ALL_GENERATORS: Record<string, TopicGenerator> = {
  ...GENERATORS_WORLDS_1_TO_6,
  ...GENERATORS_WORLDS_7_TO_12,
};

export interface GenerateOptions {
  forceWordProblem?: boolean;
}

/** Generate a deterministic procedural math question for a given topic, difficulty, and seed. */
export function generateQuestionInternal(
  topicId: string,
  difficulty: Difficulty,
  seed: number,
  options?: GenerateOptions,
): GeneratedQuestion {
  const generator = ALL_GENERATORS[topicId];
  if (!generator) {
    throw new Error(`Unknown topicId: ${topicId}`);
  }
  const mixedSeed = deriveSeed(seed, topicId, difficulty);
  const rng = mulberry32(mixedSeed);
  return generator({
    topicId,
    difficulty,
    seed,
    rng,
    forceWordProblem: options?.forceWordProblem,
  });
}

const COORDINATE_TUPLE_RE = /^\(.*,.*\)$/;

function normalizeAnswer(raw: string): string {
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  const decimalNormalized = COORDINATE_TUPLE_RE.test(collapsed)
    ? collapsed
    : collapsed.replace(/(\d),(\d)/g, '$1.$2');
  return decimalNormalized.toLowerCase();
}

function compactAnswer(raw: string): string {
  return normalizeAnswer(raw).replace(/\s+/g, '');
}

const PURE_NUMBER_RE = /^[+-]?\d+(\.\d+)?$/;

function answersMatch(a: string, b: string): boolean {
  const normA = normalizeAnswer(a);
  const normB = normalizeAnswer(b);
  if (normA === normB) return true;

  const compA = compactAnswer(a);
  const compB = compactAnswer(b);
  if (compA === compB) return true;

  if (PURE_NUMBER_RE.test(normA) && PURE_NUMBER_RE.test(normB)) {
    const numA = Number(normA);
    const numB = Number(normB);
    if (Number.isFinite(numA) && Number.isFinite(numB)) {
      return Math.abs(numA - numB) < 1e-9;
    }
  }

  return false;
}

/**
 * Evaluate a learner's answer against a generated question, normalizing whitespace
 * and Indonesian comma decimals, and returning targeted distractor diagnostics if matched.
 */
export function evaluateAnswer(
  question: GeneratedQuestion,
  userAnswer: string,
): { isCorrect: boolean; diagnosticMessage?: string } {
  if (answersMatch(userAnswer, question.correctAnswer)) {
    return { isCorrect: true };
  }

  if (question.distractorFeedback) {
    const trimmed = userAnswer.trim();
    if (Object.prototype.hasOwnProperty.call(question.distractorFeedback, trimmed)) {
      return {
        isCorrect: false,
        diagnosticMessage: question.distractorFeedback[trimmed],
      };
    }

    for (const [distractor, message] of Object.entries(question.distractorFeedback)) {
      if (answersMatch(userAnswer, distractor)) {
        return {
          isCorrect: false,
          diagnosticMessage: message,
        };
      }
    }
  }

  return { isCorrect: false };
}
