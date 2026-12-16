import { TOPICS, WORLDS } from '@mathquest/curriculum';
import type { AgeZone, PlacementQuestion, PlacementResult } from '@mathquest/shared';
import { generateQuestionInternal } from './evaluate.js';
import { deriveSeed } from './prng.js';

export interface PlacementAnswerRecord {
  worldOrder: number;
  topicId: string;
  isCorrect: boolean;
}

export interface PlacementState {
  age: number;
  recommendedZone: AgeZone;
  currentQuestion: PlacementQuestion | null;
  questionIndex: number;
  maxQuestions: number;
  isComplete: boolean;
  history: readonly PlacementAnswerRecord[];
  phase: 'search' | 'remedial-probe';
  lowWorld: number;
  highWorld: number;
  targetWorldCandidate: number;
  probeCursor: number;
  topicOffsetByWorld: Readonly<Record<number, number>>;
  seed: number;
}

const DEFAULT_MAX_QUESTIONS = 10;
const DEFAULT_PLACEMENT_SEED = 2026;

const WORLD_ID_TO_ORDER = new Map<string, number>(WORLDS.map((w) => [w.id, w.order]));
const TOPICS_BY_WORLD_ORDER = new Map<number, string[]>();

for (const topic of TOPICS) {
  const order = WORLD_ID_TO_ORDER.get(topic.worldId);
  if (order === undefined) continue;
  const bucket = TOPICS_BY_WORLD_ORDER.get(order);
  if (bucket) {
    bucket.push(topic.id);
  } else {
    TOPICS_BY_WORLD_ORDER.set(order, [topic.id]);
  }
}

function resolveZoneFromAge(age: number): AgeZone {
  if (age <= 8) return 'cilik';
  if (age <= 14) return 'petualang';
  return 'master';
}

function initialWorldForAge(age: number): number {
  if (age <= 8) return 2;
  if (age <= 14) return 5;
  return 8;
}

function buildPlacementQuestion(
  worldOrder: number,
  questionIndex: number,
  topicOffsetByWorld: Readonly<Record<number, number>>,
  seed: number,
): { question: PlacementQuestion; nextOffsets: Record<number, number> } {
  const worldTopics = TOPICS_BY_WORLD_ORDER.get(worldOrder);
  if (!worldTopics || worldTopics.length === 0) {
    throw new Error(`No topics found for world order ${worldOrder}`);
  }
  const offset = topicOffsetByWorld[worldOrder] ?? 0;
  const topicId = worldTopics[offset % worldTopics.length];
  const qSeed = deriveSeed(seed, 'placement', questionIndex, topicId);
  const generated = generateQuestionInternal(topicId, 2, qSeed);

  return {
    question: {
      id: `placement-q${questionIndex + 1}-${topicId}`,
      worldOrder,
      topicId,
      question: generated,
    },
    nextOffsets: {
      ...topicOffsetByWorld,
      [worldOrder]: offset + 1,
    },
  };
}

/**
 * Initialize an adaptive diagnostic placement test (8-12 questions) tailored to learner age.
 */
export function startPlacementTest(age: number, seed = DEFAULT_PLACEMENT_SEED): PlacementState {
  const safeAge = Number.isFinite(age) ? Math.max(5, Math.min(25, Math.round(age))) : 10;
  const recommendedZone = resolveZoneFromAge(safeAge);
  const startWorld = initialWorldForAge(safeAge);
  const { question, nextOffsets } = buildPlacementQuestion(startWorld, 0, {}, seed);

  return {
    age: safeAge,
    recommendedZone,
    currentQuestion: question,
    questionIndex: 0,
    maxQuestions: DEFAULT_MAX_QUESTIONS,
    isComplete: false,
    history: [],
    phase: 'search',
    lowWorld: 1,
    highWorld: 12,
    targetWorldCandidate: startWorld,
    probeCursor: 0,
    topicOffsetByWorld: nextOffsets,
    seed,
  };
}

/**
 * Record the learner's answer to the current placement question and advance
 * the adaptive binary search / prerequisite probe state machine.
 */
export function submitPlacementAnswer(
  state: PlacementState,
  isCorrect: boolean,
): PlacementState {
  if (state.isComplete || !state.currentQuestion) {
    return state;
  }

  const current = state.currentQuestion;
  const nextHistory: PlacementAnswerRecord[] = [
    ...state.history,
    {
      worldOrder: current.worldOrder,
      topicId: current.topicId,
      isCorrect,
    },
  ];
  const nextIndex = state.questionIndex + 1;

  if (nextIndex >= state.maxQuestions) {
    return {
      ...state,
      currentQuestion: null,
      questionIndex: nextIndex,
      isComplete: true,
      history: nextHistory,
    };
  }

  let nextPhase = state.phase;
  let nextLow = state.lowWorld;
  let nextHigh = state.highWorld;
  let nextCandidate = state.targetWorldCandidate;
  let nextProbeCursor = state.probeCursor;
  let nextWorld: number;

  if (state.phase === 'search') {
    if (isCorrect) {
      nextLow = Math.min(12, Math.max(state.lowWorld, current.worldOrder + 1));
    } else {
      nextHigh = Math.max(1, Math.min(state.highWorld, current.worldOrder));
    }
    if (nextLow > nextHigh) {
      nextLow = nextHigh;
    }

    if (nextLow >= nextHigh) {
      nextCandidate = nextLow;
      nextPhase = 'remedial-probe';
      nextWorld = nextCandidate > 1 ? nextCandidate - 1 : 1;
      nextProbeCursor = 1;
    } else {
      nextWorld = Math.floor((nextLow + nextHigh) / 2);
    }
  } else {
    if (nextCandidate > 1) {
      const lowerCount = nextCandidate - 1;
      const offset = state.probeCursor % lowerCount;
      nextWorld = nextCandidate - 1 - offset;
      nextProbeCursor = state.probeCursor + 1;
    } else {
      nextWorld = 1;
      nextProbeCursor = state.probeCursor + 1;
    }
  }

  const { question, nextOffsets } = buildPlacementQuestion(
    nextWorld,
    nextIndex,
    state.topicOffsetByWorld,
    state.seed,
  );

  return {
    ...state,
    currentQuestion: question,
    questionIndex: nextIndex,
    history: nextHistory,
    phase: nextPhase,
    lowWorld: nextLow,
    highWorld: nextHigh,
    targetWorldCandidate: nextCandidate,
    probeCursor: nextProbeCursor,
    topicOffsetByWorld: nextOffsets,
  };
}

/**
 * Compute final placement world, recommended zone, placed-out topics (`1..N-1`),
 * and weak prerequisite topics (`remedialTopicIds` / "Misi Tambal Fondasi").
 */
export function finalizePlacement(state: PlacementState): PlacementResult {
  const targetWorldNumber =
    state.phase === 'remedial-probe'
      ? state.targetWorldCandidate
      : Math.max(1, Math.min(12, Math.round((state.lowWorld + state.highWorld) / 2)));

  const failedLowerTopics = new Set<string>(
    state.history
      .filter((entry) => !entry.isCorrect && entry.worldOrder < targetWorldNumber)
      .map((entry) => entry.topicId),
  );

  const placedOutTopicIds: string[] = [];
  const remedialTopicIds: string[] = [];

  for (const topic of TOPICS) {
    const worldOrder = WORLD_ID_TO_ORDER.get(topic.worldId);
    if (worldOrder === undefined || worldOrder >= targetWorldNumber) {
      continue;
    }
    if (failedLowerTopics.has(topic.id)) {
      remedialTopicIds.push(topic.id);
    } else {
      placedOutTopicIds.push(topic.id);
    }
  }

  return {
    targetWorldNumber,
    recommendedZone: state.recommendedZone,
    placedOutTopicIds,
    remedialTopicIds,
  };
}
