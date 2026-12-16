import Dexie, { type Table } from 'dexie';
import type { ActivityEvent, TopicProgress, UserProfile } from '@mathquest/shared';

export interface KvEntry {
  key: string;
  value: unknown;
}

/**
 * Local-first IndexedDB database partitioned by `userId`.
 * Stores profiles, topic progress, append-only activity events, and KV metadata.
 */
export class MathQuestDb extends Dexie {
  profiles!: Table<UserProfile, string>;
  topicProgress!: Table<TopicProgress, [string, string]>;
  activityEvents!: Table<ActivityEvent, string>;
  kv!: Table<KvEntry, string>;

  constructor(name = 'mathquest_id_db') {
    super(name);
    this.version(1).stores({
      profiles: '&userId',
      topicProgress: '&[userId+topicId], userId, chapterId, status, nextReviewAt',
      activityEvents: '&eventId, userId, synced, timestamp',
      kv: '&key',
    });
  }
}

export const db = new MathQuestDb();
