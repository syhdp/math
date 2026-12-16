/**
 * Adaptive experience zone for MathQuest ID (ages 5-20).
 * - `cilik`: ages 5-8
 * - `petualang`: ages 9-14
 * - `master`: ages 15-20
 */
export type AgeZone = 'cilik' | 'petualang' | 'master';

/** Parameterized interactive Explore simulator identifiers across all 12 Worlds. */
export type SimulatorKind =
  | 'counting-blocks'
  | 'place-value'
  | 'fraction-bar'
  | 'geometry-measurer'
  | 'number-line'
  | 'ratio-bar'
  | 'algebra-balance'
  | 'pythagoras-net'
  | 'data-probability'
  | 'function-parabola'
  | 'unit-circle'
  | 'calculus-tangent-area';

/** Remote startup-gate policy returned by `GET /api/policy` and cached locally. */
export interface AppPolicy {
  minSupportedVersionCode: number;
  latestVersionCode: number;
  latestVersionName: string;
  requireOnlineEveryLaunch: boolean;
  requireInviteCode: boolean;
  maintenanceMode: boolean;
  policyMessage: string;
  updateUrl: string;
}

/** Authenticated device session stored locally per active account. */
export interface AuthSession {
  token: string;
  userId: string;
  username: string;
  displayName?: string;
  activatedAt: string;
  lastVerifiedAt: string;
}

/** Cosmetic avatar configuration purchased with earned study coins. */
export interface AvatarConfig {
  baseId: string;
  accessories: string[];
}

/** Local-first RPG learner profile partitioned by `userId`. */
export interface UserProfile {
  userId: string;
  displayName: string;
  age: number;
  activeZone: AgeZone;
  avatarConfig: AvatarConfig;
  totalXp: number;
  level: number;
  coins: number;
  currentStreak: number;
  streakFreezes: number;
  lastStudyDate: string | null;
  updatedAt: string;
}

/** Progression state of a single curriculum topic for a learner. */
export type TopicStatus =
  | 'available'
  | 'in_progress'
  | 'mastered'
  | 'placed_out'
  | 'remedial';

/** Topic mastery record partitioned by `(userId, topicId)`. */
export interface TopicProgress {
  userId: string;
  chapterId: string;
  topicId: string;
  status: TopicStatus;
  exploreDone: boolean;
  learnDone: boolean;
  masteryScore: number;
  bestStars: number;
  nextReviewAt: number | null;
  updatedAt: string;
}

/** Append-only local activity log entry ready for V2 cloud synchronization. */
export interface ActivityEvent {
  eventId: string;
  userId: string;
  type: string;
  topicId?: string;
  chapterId?: string;
  xpEarned?: number;
  coinsEarned?: number;
  payload?: Record<string, unknown>;
  timestamp: string;
  synced: boolean;
}

/** Structured step-by-step concept card shown in the Learn stage. */
export interface LearnCard {
  id: string;
  title: string;
  intuition: string;
  formulaKatex?: string;
  exampleProblem: string;
  exampleSteps: string[];
}

/** Curriculum definition for a single topic inside a chapter. */
export interface TopicDef {
  id: string;
  worldId: string;
  chapterId: string;
  order: number;
  title: string;
  summary: string;
  simulatorKind: SimulatorKind;
  simulatorParams: Record<string, number | string | boolean>;
  learnCards: LearnCard[];
  commonPitfall: string;
  prerequisiteTopicIds: string[];
  zoneTags?: AgeZone[];
}

/** Curriculum definition for a chapter containing core topics and a Boss Battle. */
export interface ChapterDef {
  id: string;
  worldId: string;
  order: number;
  title: string;
  description: string;
  bossName: string;
  gradeMapping: string;
  topicIds: string[];
}

/** Curriculum definition for one of the 12 Skill Tree worlds. */
export interface WorldDef {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  gradeRange: string;
  ageRange: string;
  defaultZone: AgeZone;
  description: string;
  chapterIds: string[];
}

/** Deterministically generated math problem with 3-level hints and distractor diagnosis. */
export interface GeneratedQuestion {
  id: string;
  topicId: string;
  difficulty: 1 | 2 | 3;
  prompt: string;
  promptKatex?: string;
  correctAnswer: string;
  choices?: string[];
  hints: [string, string, string];
  explanation: string;
  distractorFeedback?: Record<string, string>;
  isWordProblem?: boolean;
}

/** Question item used during the adaptive diagnostic placement test. */
export interface PlacementQuestion {
  id: string;
  worldOrder: number;
  topicId: string;
  question: GeneratedQuestion;
}

/** Outcome of finalizing the adaptive diagnostic placement test. */
export interface PlacementResult {
  targetWorldNumber: number;
  recommendedZone: AgeZone;
  placedOutTopicIds: string[];
  remedialTopicIds: string[];
}
