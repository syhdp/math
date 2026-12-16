import type { GeneratedQuestion } from '@mathquest/shared';
import { shuffle } from '../prng.js';

export type Difficulty = 1 | 2 | 3;

export interface GeneratorContext {
  topicId: string;
  difficulty: Difficulty;
  seed: number;
  rng: () => number;
  forceWordProblem?: boolean;
}

export type TopicGenerator = (ctx: GeneratorContext) => GeneratedQuestion;

export interface DistractorEntry {
  value: string;
  feedback?: string;
}

export interface QuestionSpec {
  prompt: string;
  promptKatex?: string;
  correctAnswer: string;
  distractors: DistractorEntry[];
  fallbackChoices?: string[];
  hints: [string, string, string];
  explanation: string;
  isWordProblem?: boolean;
}

const INVALID_TOKENS = ['NaN', 'Infinity', 'undefined', '/ 0', '/0'];

export function isCleanString(value: string): boolean {
  if (value.trim().length === 0) return false;
  return !INVALID_TOKENS.some((token) => value.includes(token));
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcd(x, y)) * y;
}

export function simplifyFraction(num: number, den: number): [number, number] {
  if (den === 0) {
    throw new Error('Denominator cannot be zero');
  }
  const sign = den < 0 ? -1 : 1;
  const n = num * sign;
  const d = Math.abs(den);
  const g = gcd(n, d);
  return [n / g, d / g];
}

export function formatFraction(num: number, den: number): string {
  const [n, d] = simplifyFraction(num, den);
  return d === 1 ? `${n}` : `${n}/${d}`;
}

export function formatRawFraction(num: number, den: number): string {
  if (den === 0) {
    throw new Error('Denominator cannot be zero');
  }
  return den === 1 ? `${num}` : `${num}/${den}`;
}

/** Format Rupiah using Indonesian dot thousands separator without spaces, e.g. `Rp15.000`. */
export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const absStr = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-Rp${absStr}` : `Rp${absStr}`;
}

/**
 * Deduplicate choices, guarantee `correctAnswer` is included, keep `distractorFeedback`
 * keys strictly aligned with final wrong choices, and pad to `targetCount` (default 4).
 */
export function buildChoicesAndFeedback(
  correctAnswer: string,
  distractors: readonly DistractorEntry[],
  rng: () => number,
  fallbackChoices: readonly string[] = [],
  targetCount = 4,
): { choices: string[]; distractorFeedback?: Record<string, string> } {
  const chosenSet = new Set<string>([correctAnswer]);
  const feedbackMap: Record<string, string> = {};

  for (const entry of distractors) {
    if (chosenSet.size >= targetCount) break;
    const candidate = entry.value.trim();
    if (!isCleanString(candidate) || chosenSet.has(candidate)) {
      continue;
    }
    chosenSet.add(candidate);
    if (entry.feedback && isCleanString(entry.feedback)) {
      feedbackMap[candidate] = entry.feedback;
    }
  }

  for (const rawFallback of fallbackChoices) {
    if (chosenSet.size >= targetCount) break;
    const candidate = rawFallback.trim();
    if (isCleanString(candidate) && !chosenSet.has(candidate)) {
      chosenSet.add(candidate);
    }
  }

  // Deterministic numeric padding if needed to reach at least `targetCount` unique choices.
  const numericAnswer = Number(correctAnswer);
  if (chosenSet.size < targetCount && Number.isFinite(numericAnswer) && /^-?\d+(\.\d+)?$/.test(correctAnswer)) {
    const isInt = Number.isInteger(numericAnswer);
    const step = isInt ? 1 : 0.5;
    for (let offset = 1; chosenSet.size < targetCount && offset <= 20; offset++) {
      const plus = isInt ? `${numericAnswer + offset * step}` : `${Number((numericAnswer + offset * step).toFixed(2))}`;
      if (!chosenSet.has(plus)) {
        chosenSet.add(plus);
        continue;
      }
      const minusVal = numericAnswer - offset * step;
      const minus = isInt ? `${minusVal}` : `${Number(minusVal.toFixed(2))}`;
      if (!chosenSet.has(minus)) {
        chosenSet.add(minus);
      }
    }
  }

  // Last-resort generic non-numeric padding if a text question had fewer than 3 distinct choices.
  let padIdx = 1;
  while (chosenSet.size < Math.max(3, targetCount)) {
    const candidate = `${correctAnswer} (opsi ${padIdx++})`;
    if (!chosenSet.has(candidate)) {
      chosenSet.add(candidate);
    }
  }

  const choices = shuffle(rng, Array.from(chosenSet));
  const distractorFeedback =
    Object.keys(feedbackMap).length > 0 ? feedbackMap : undefined;

  return { choices, distractorFeedback };
}

/** Construct a fully validated `GeneratedQuestion` from a `QuestionSpec`. */
export function makeQuestion(ctx: GeneratorContext, spec: QuestionSpec): GeneratedQuestion {
  const { choices, distractorFeedback } = buildChoicesAndFeedback(
    spec.correctAnswer,
    spec.distractors,
    ctx.rng,
    spec.fallbackChoices,
  );

  return {
    id: `${ctx.topicId}-d${ctx.difficulty}-s${ctx.seed}`,
    topicId: ctx.topicId,
    difficulty: ctx.difficulty,
    prompt: spec.prompt,
    ...(spec.promptKatex ? { promptKatex: spec.promptKatex } : {}),
    correctAnswer: spec.correctAnswer,
    choices,
    hints: spec.hints,
    explanation: spec.explanation,
    ...(distractorFeedback ? { distractorFeedback } : {}),
    ...(spec.isWordProblem || ctx.forceWordProblem ? { isWordProblem: true } : {}),
  };
}
