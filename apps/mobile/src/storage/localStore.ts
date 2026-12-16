import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type {
  ActivityEvent,
  AppPolicy,
  AuthSession,
  TopicProgress,
  UserProfile,
} from '@mathquest/shared';
import { db, type MathQuestDb } from './db';

const ACTIVE_SESSION_KEY = 'active_session';
const CACHED_POLICY_KEY = 'cached_policy';

export interface LocalStore {
  getActiveSession(): Promise<AuthSession | null>;
  saveSession(session: AuthSession): Promise<void>;
  clearActiveSession(): Promise<void>;
  getCachedPolicy(): Promise<AppPolicy | null>;
  saveCachedPolicy(policy: AppPolicy): Promise<void>;
  getProfile(userId: string): Promise<UserProfile | null>;
  saveProfile(profile: UserProfile): Promise<void>;
  getTopicProgressMap(userId: string): Promise<Record<string, TopicProgress>>;
  upsertTopicProgress(progress: TopicProgress): Promise<void>;
  bulkUpsertTopicProgress(items: TopicProgress[]): Promise<void>;
  appendActivityEvent(event: ActivityEvent): Promise<void>;
  getActivityEvents(userId: string): Promise<ActivityEvent[]>;
}

function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Create a `userId`-partitioned local-first store backed by Dexie IndexedDB
 * with native `@capacitor/preferences` mirroring for session/policy KV entries.
 */
export function createLocalStore(dbInstance: MathQuestDb = db): LocalStore {
  async function readKv<T>(key: string): Promise<T | null> {
    const entry = await dbInstance.kv.get(key);
    if (entry && entry.value !== undefined && entry.value !== null) {
      return entry.value as T;
    }

    if (isNativePlatform()) {
      try {
        const pref = await Preferences.get({ key });
        if (pref.value) {
          const parsed = JSON.parse(pref.value) as T;
          await dbInstance.kv.put({ key, value: parsed });
          return parsed;
        }
      } catch {
        // Fallback cleanly to null if native preferences are unavailable
      }
    }

    return null;
  }

  async function writeKv<T>(key: string, value: T): Promise<void> {
    await dbInstance.kv.put({ key, value });
    if (isNativePlatform()) {
      try {
        await Preferences.set({ key, value: JSON.stringify(value) });
      } catch {
        // Dexie kv remains durable even if Preferences mirror fails
      }
    }
  }

  async function removeKv(key: string): Promise<void> {
    await dbInstance.kv.delete(key);
    if (isNativePlatform()) {
      try {
        await Preferences.remove({ key });
      } catch {
        // Ignore Preferences cleanup failure
      }
    }
  }

  return {
    getActiveSession: () => readKv<AuthSession>(ACTIVE_SESSION_KEY),
    saveSession: (session) => writeKv(ACTIVE_SESSION_KEY, session),
    clearActiveSession: () => removeKv(ACTIVE_SESSION_KEY),

    getCachedPolicy: () => readKv<AppPolicy>(CACHED_POLICY_KEY),
    saveCachedPolicy: (policy) => writeKv(CACHED_POLICY_KEY, policy),

    async getProfile(userId) {
      const profile = await dbInstance.profiles.get(userId);
      return profile ?? null;
    },

    async saveProfile(profile) {
      await dbInstance.profiles.put(profile);
    },

    async getTopicProgressMap(userId) {
      const items = await dbInstance.topicProgress.where('userId').equals(userId).toArray();
      const map: Record<string, TopicProgress> = {};
      for (const item of items) {
        map[item.topicId] = item;
      }
      return map;
    },

    async upsertTopicProgress(progress) {
      await dbInstance.topicProgress.put(progress);
    },

    async bulkUpsertTopicProgress(items) {
      if (items.length === 0) return;
      await dbInstance.topicProgress.bulkPut(items);
    },

    async appendActivityEvent(event) {
      await dbInstance.activityEvents.put(event);
    },

    async getActivityEvents(userId) {
      return dbInstance.activityEvents.where('userId').equals(userId).sortBy('timestamp');
    },
  };
}

export const localStore: LocalStore = createLocalStore();
