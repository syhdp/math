import { create } from 'zustand';
import {
  awardSessionRewards,
  computeNextReviewAt,
  type ActivityEvent,
  type AgeZone,
  type AuthSession,
  type TopicProgress,
  type TopicStatus,
  type UserProfile,
} from '@mathquest/shared';
import { ttsService } from '../services/tts';
import { localStore } from '../storage/localStore';

export interface StageResultInput {
  topicId: string;
  chapterId: string;
  stage: 'explore' | 'learn' | 'practice' | 'boss';
  masteryScore?: number;
  earnedXp: number;
  earnedCoins: number;
  stars?: number;
  nowIso?: string;
}

export interface AppStoreState {
  session: AuthSession | null;
  profile: UserProfile | null;
  progressMap: Record<string, TopicProgress>;
  ttsEnabled: boolean;
  loadUserData: (session: AuthSession) => Promise<void>;
  createOrUpdateProfile: (profile: UserProfile) => Promise<void>;
  setZone: (zone: AgeZone) => Promise<void>;
  setTtsEnabled: (enabled: boolean) => void;
  recordStageResult: (input: StageResultInput) => Promise<void>;
  switchAccount: () => Promise<void>;
}

function createEventId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function resolveTopicStatus(
  existing: TopicProgress | undefined,
  stage: StageResultInput['stage'],
  masteryScore: number,
): TopicStatus {
  if ((stage === 'practice' || stage === 'boss') && masteryScore >= 80) {
    return 'mastered';
  }
  if (existing?.status === 'mastered') {
    return 'mastered';
  }
  if (existing?.status === 'placed_out' && stage !== 'practice' && stage !== 'boss') {
    return 'placed_out';
  }
  return 'in_progress';
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  session: null,
  profile: null,
  progressMap: {},
  ttsEnabled: true,

  async loadUserData(session) {
    await localStore.saveSession(session);
    const [profile, progressMap] = await Promise.all([
      localStore.getProfile(session.userId),
      localStore.getTopicProgressMap(session.userId),
    ]);
    set({ session, profile, progressMap });
  },

  async createOrUpdateProfile(profile) {
    await localStore.saveProfile(profile);
    set({ profile });
  },

  async setZone(zone) {
    const current = get().profile;
    if (!current) return;
    const updated: UserProfile = {
      ...current,
      activeZone: zone,
      updatedAt: new Date().toISOString(),
    };
    await localStore.saveProfile(updated);
    set({ profile: updated });
  },

  setTtsEnabled(enabled) {
    set({ ttsEnabled: enabled });
    if (!enabled) {
      void ttsService.stop();
    }
  },

  async recordStageResult(input) {
    const { profile, progressMap } = get();
    if (!profile) {
      throw new Error('Profil belajar aktif belum tersedia.');
    }

    const nowIso = input.nowIso ?? new Date().toISOString();
    const parsedMs = Date.parse(nowIso);
    const nowMs = Number.isNaN(parsedMs) ? Date.now() : parsedMs;

    const existing = progressMap[input.topicId];
    const nextMastery =
      input.masteryScore !== undefined
        ? Math.max(existing?.masteryScore ?? 0, input.masteryScore)
        : (existing?.masteryScore ?? 0);
    const nextStars = Math.max(existing?.bestStars ?? 0, input.stars ?? 0);
    const nextStatus = resolveTopicStatus(existing, input.stage, nextMastery);
    const nextReviewAt =
      input.masteryScore !== undefined || input.stage === 'practice' || input.stage === 'boss'
        ? computeNextReviewAt(nextMastery, nowMs)
        : (existing?.nextReviewAt ?? null);

    const nextProgress: TopicProgress = {
      userId: profile.userId,
      chapterId: input.chapterId,
      topicId: input.topicId,
      status: nextStatus,
      exploreDone: Boolean(existing?.exploreDone || input.stage === 'explore'),
      learnDone: Boolean(existing?.learnDone || input.stage === 'learn'),
      masteryScore: nextMastery,
      bestStars: nextStars,
      nextReviewAt,
      updatedAt: nowIso,
    };

    const updatedProfile = awardSessionRewards(
      profile,
      input.earnedXp,
      input.earnedCoins,
      nowIso,
    );

    const event: ActivityEvent = {
      eventId: createEventId(),
      userId: profile.userId,
      type: `stage_${input.stage}_completed`,
      topicId: input.topicId,
      chapterId: input.chapterId,
      xpEarned: input.earnedXp,
      coinsEarned: input.earnedCoins,
      payload: {
        stage: input.stage,
        masteryScore: input.masteryScore,
        stars: input.stars,
      },
      timestamp: nowIso,
      synced: false,
    };

    await Promise.all([
      localStore.upsertTopicProgress(nextProgress),
      localStore.saveProfile(updatedProfile),
      localStore.appendActivityEvent(event),
    ]);

    set((state) => ({
      profile: updatedProfile,
      progressMap: {
        ...state.progressMap,
        [input.topicId]: nextProgress,
      },
    }));
  },

  async switchAccount() {
    await localStore.clearActiveSession();
    void ttsService.stop();
    set({
      session: null,
      profile: null,
      progressMap: {},
    });
  },
}));
