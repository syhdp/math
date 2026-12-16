import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type {
  ActivityEvent,
  AppPolicy,
  AuthSession,
  TopicProgress,
  UserProfile,
} from '@mathquest/shared';
import { MathQuestDb } from '../src/storage/db';
import { createLocalStore, localStore } from '../src/storage/localStore';
import { useAppStore } from '../src/store/useAppStore';

describe('localStore & useAppStore userId-partitioned storage', () => {
  beforeEach(async () => {
    await useAppStore.getState().switchAccount();
    useAppStore.getState().setTtsEnabled(true);
  });

  it('strictly isolates userA and userB data across account switching', async () => {
    const sessionA: AuthSession = {
      token: 'tok-a',
      userId: 'userA',
      username: 'sari_cilik',
      displayName: 'Sari',
      activatedAt: '2026-12-16T01:00:00.000Z',
      lastVerifiedAt: '2026-12-16T01:00:00.000Z',
    };
    const profileA: UserProfile = {
      userId: 'userA',
      displayName: 'Sari',
      age: 7,
      activeZone: 'cilik',
      avatarConfig: { baseId: 'kancil', accessories: ['topi-bintang'] },
      totalXp: 250,
      level: 4,
      coins: 55,
      currentStreak: 3,
      streakFreezes: 1,
      lastStudyDate: '2026-12-16',
      updatedAt: '2026-12-16T01:05:00.000Z',
    };
    const progressA: TopicProgress = {
      userId: 'userA',
      chapterId: 'w1-c1',
      topicId: 'w1-c1-t1',
      status: 'mastered',
      exploreDone: true,
      learnDone: true,
      masteryScore: 95,
      bestStars: 3,
      nextReviewAt: 1797465600000,
      updatedAt: '2026-12-16T01:05:00.000Z',
    };
    const eventA: ActivityEvent = {
      eventId: 'evt-userA-1',
      userId: 'userA',
      type: 'stage_practice_completed',
      topicId: 'w1-c1-t1',
      chapterId: 'w1-c1',
      xpEarned: 50,
      coinsEarned: 15,
      timestamp: '2026-12-16T01:05:00.000Z',
      synced: false,
    };

    await localStore.saveProfile(profileA);
    await localStore.upsertTopicProgress(progressA);
    await localStore.appendActivityEvent(eventA);
    await useAppStore.getState().loadUserData(sessionA);

    expect(useAppStore.getState().profile?.totalXp).toBe(250);
    expect(useAppStore.getState().progressMap['w1-c1-t1']?.status).toBe('mastered');

    // Switch account -> clears in-memory state while keeping userA persisted
    await useAppStore.getState().switchAccount();
    expect(useAppStore.getState().session).toBeNull();
    expect(useAppStore.getState().profile).toBeNull();
    expect(useAppStore.getState().progressMap).toEqual({});
    expect(await localStore.getActiveSession()).toBeNull();

    // Load and create userB
    const sessionB: AuthSession = {
      token: 'tok-b',
      userId: 'userB',
      username: 'bima_master',
      displayName: 'Bima',
      activatedAt: '2026-12-16T02:00:00.000Z',
      lastVerifiedAt: '2026-12-16T02:00:00.000Z',
    };
    const profileB: UserProfile = {
      userId: 'userB',
      displayName: 'Bima',
      age: 17,
      activeZone: 'master',
      avatarConfig: { baseId: 'astronot', accessories: [] },
      totalXp: 40,
      level: 2,
      coins: 10,
      currentStreak: 1,
      streakFreezes: 0,
      lastStudyDate: '2026-12-16',
      updatedAt: '2026-12-16T02:00:00.000Z',
    };
    const progressB: TopicProgress = {
      userId: 'userB',
      chapterId: 'w10-c1',
      topicId: 'w10-c1-t1',
      status: 'in_progress',
      exploreDone: true,
      learnDone: false,
      masteryScore: 45,
      bestStars: 1,
      nextReviewAt: null,
      updatedAt: '2026-12-16T02:05:00.000Z',
    };
    const eventB: ActivityEvent = {
      eventId: 'evt-userB-1',
      userId: 'userB',
      type: 'stage_explore_completed',
      topicId: 'w10-c1-t1',
      chapterId: 'w10-c1',
      xpEarned: 15,
      coinsEarned: 5,
      timestamp: '2026-12-16T02:05:00.000Z',
      synced: false,
    };

    await localStore.saveProfile(profileB);
    await localStore.upsertTopicProgress(progressB);
    await localStore.appendActivityEvent(eventB);
    await useAppStore.getState().loadUserData(sessionB);

    const userBMap = await localStore.getTopicProgressMap('userB');
    expect(Object.keys(userBMap)).toEqual(['w10-c1-t1']);
    expect(userBMap['w1-c1-t1']).toBeUndefined();
    expect(Object.keys(useAppStore.getState().progressMap)).toEqual(['w10-c1-t1']);
    expect(useAppStore.getState().profile?.activeZone).toBe('master');
    expect((await localStore.getActivityEvents('userB')).map((e) => e.eventId)).toEqual([
      'evt-userB-1',
    ]);

    // Switch back to userA and verify zero loss or contamination
    await useAppStore.getState().switchAccount();
    await useAppStore.getState().loadUserData(sessionA);

    const restoredProfileA = useAppStore.getState().profile;
    const restoredProgressA = useAppStore.getState().progressMap;
    expect(restoredProfileA?.totalXp).toBe(250);
    expect(restoredProfileA?.activeZone).toBe('cilik');
    expect(Object.keys(restoredProgressA)).toEqual(['w1-c1-t1']);
    expect(restoredProgressA['w1-c1-t1']?.status).toBe('mastered');
    expect(restoredProgressA['w10-c1-t1']).toBeUndefined();
    expect((await localStore.getActivityEvents('userA')).map((e) => e.eventId)).toEqual([
      'evt-userA-1',
    ]);
  });

  it('caches policy, bulk upserts progress, updates zone, and records stage results', async () => {
    const isolatedDb = new MathQuestDb(`test-db-${Date.now()}`);
    const store = createLocalStore(isolatedDb);

    const policy: AppPolicy = {
      minSupportedVersionCode: 1,
      latestVersionCode: 2,
      latestVersionName: '1.1.0',
      requireOnlineEveryLaunch: false,
      requireInviteCode: false,
      maintenanceMode: false,
      policyMessage: '',
      updateUrl: 'https://mathquest.id/update',
    };
    await store.saveCachedPolicy(policy);
    expect(await store.getCachedPolicy()).toEqual(policy);

    await store.bulkUpsertTopicProgress([
      {
        userId: 'u-bulk',
        chapterId: 'w1-c1',
        topicId: 'w1-c1-t1',
        status: 'placed_out',
        exploreDone: false,
        learnDone: false,
        masteryScore: 100,
        bestStars: 3,
        nextReviewAt: null,
        updatedAt: '2026-12-16T03:00:00.000Z',
      },
      {
        userId: 'u-bulk',
        chapterId: 'w1-c1',
        topicId: 'w1-c1-t2',
        status: 'remedial',
        exploreDone: false,
        learnDone: false,
        masteryScore: 30,
        bestStars: 0,
        nextReviewAt: null,
        updatedAt: '2026-12-16T03:00:00.000Z',
      },
    ]);
    const bulkMap = await store.getTopicProgressMap('u-bulk');
    expect(Object.keys(bulkMap).sort()).toEqual(['w1-c1-t1', 'w1-c1-t2']);

    // Use default useAppStore to verify setZone & recordStageResult
    const session: AuthSession = {
      token: 'tok-c',
      userId: 'userC',
      username: 'adi',
      activatedAt: '2026-12-16T04:00:00.000Z',
      lastVerifiedAt: '2026-12-16T04:00:00.000Z',
    };
    await useAppStore.getState().loadUserData(session);
    await useAppStore.getState().createOrUpdateProfile({
      userId: 'userC',
      displayName: 'Adi',
      age: 11,
      activeZone: 'petualang',
      avatarConfig: { baseId: 'garuda', accessories: [] },
      totalXp: 0,
      level: 1,
      coins: 0,
      currentStreak: 0,
      streakFreezes: 0,
      lastStudyDate: null,
      updatedAt: '2026-12-16T04:00:00.000Z',
    });

    await useAppStore.getState().setZone('cilik');
    expect(useAppStore.getState().profile?.activeZone).toBe('cilik');

    await useAppStore.getState().recordStageResult({
      topicId: 'w2-c1-t1',
      chapterId: 'w2-c1',
      stage: 'practice',
      masteryScore: 90,
      earnedXp: 100,
      earnedCoins: 25,
      stars: 3,
      nowIso: '2026-12-16T04:10:00.000Z',
    });

    const updatedProfile = useAppStore.getState().profile;
    expect(updatedProfile?.totalXp).toBe(100);
    expect(updatedProfile?.level).toBe(3);
    expect(updatedProfile?.coins).toBe(25);
    expect(updatedProfile?.currentStreak).toBe(1);

    const updatedProgress = useAppStore.getState().progressMap['w2-c1-t1'];
    expect(updatedProgress?.status).toBe('mastered');
    expect(updatedProgress?.masteryScore).toBe(90);
    expect(updatedProgress?.bestStars).toBe(3);
    expect(updatedProgress?.nextReviewAt).toBeTypeOf('number');

    const events = await localStore.getActivityEvents('userC');
    expect(events).toHaveLength(1);
    expect(events[0].synced).toBe(false);
    expect(events[0].xpEarned).toBe(100);
    expect(events[0].eventId.length).toBeGreaterThan(8);
  });
});
