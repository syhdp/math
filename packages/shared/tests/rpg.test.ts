import { describe, expect, it } from 'vitest';
import {
  awardSessionRewards,
  calculateLevelFromXp,
  computeNextReviewAt,
  getRankTitle,
  xpForNextLevel,
} from '../src/rpg.js';
import type { UserProfile } from '../src/types.js';

describe('RPG & Spaced Repetition Core', () => {
  it('computes levels and Indonesian rank progression monotonically', () => {
    expect(calculateLevelFromXp(0)).toBe(1);
    expect(calculateLevelFromXp(150)).toBeGreaterThan(1);
    expect(getRankTitle(1)).toBe('Perintis Angka');
    expect(getRankTitle(20)).toBe('Penjelajah Pola');
    expect(getRankTitle(50)).toBe('Kesatria Aljabar');
    expect(getRankTitle(80)).toBe('Arsitek Geometri');
    expect(getRankTitle(100)).toBe('Grandmaster Kalkulus');
  });

  it('schedules shorter review intervals for low mastery and longer for high mastery', () => {
    const now = 1_700_000_000_000;
    const weakReview = computeNextReviewAt(40, now);
    const strongReview = computeNextReviewAt(95, now);
    expect(weakReview).toBe(now + 1 * 24 * 60 * 60 * 1000);
    expect(strongReview).toBe(now + 14 * 24 * 60 * 60 * 1000);
  });

  it('updates XP, coins, level, and streak when awarding session rewards', () => {
    const base: UserProfile = {
      userId: 'u-1',
      displayName: 'Budi',
      age: 12,
      activeZone: 'petualang',
      avatarConfig: { baseId: 'explorer', accessories: [] },
      totalXp: 90,
      level: 1,
      coins: 10,
      currentStreak: 0,
      streakFreezes: 1,
      lastStudyDate: null,
      updatedAt: '2026-12-15T00:00:00.000Z',
    };
    const updated = awardSessionRewards(base, 120, 25, '2026-12-16T10:00:00.000Z');
    expect(updated.totalXp).toBe(210);
    expect(updated.coins).toBe(35);
    expect(updated.level).toBe(calculateLevelFromXp(210));
    expect(updated.currentStreak).toBe(1);
  });

  it('computes xpForNextLevel thresholds and middle review intervals accurately', () => {
    expect(xpForNextLevel(1)).toBe(25);
    expect(xpForNextLevel(2)).toBe(100);
    expect(calculateLevelFromXp(xpForNextLevel(4))).toBe(5);

    const now = 1_700_000_000_000;
    const day = 24 * 60 * 60 * 1000;
    expect(computeNextReviewAt(50, now)).toBe(now + 3 * day);
    expect(computeNextReviewAt(74, now)).toBe(now + 3 * day);
    expect(computeNextReviewAt(75, now)).toBe(now + 7 * day);
    expect(computeNextReviewAt(89, now)).toBe(now + 7 * day);
    expect(computeNextReviewAt(90, now)).toBe(now + 14 * day);
  });

  it('handles Asia/Jakarta calendar day streaks and streak freeze consumption', () => {
    const base: UserProfile = {
      userId: 'u-2',
      displayName: 'Siti',
      age: 8,
      activeZone: 'cilik',
      avatarConfig: { baseId: 'sprout', accessories: [] },
      totalXp: 0,
      level: 1,
      coins: 0,
      currentStreak: 3,
      streakFreezes: 1,
      lastStudyDate: '2026-12-16',
      updatedAt: '2026-12-16T12:00:00.000Z',
    };

    // 2026-12-16T18:00:00Z is 2026-12-17T01:00:00+07:00 (next day in Jakarta)
    const nextDay = awardSessionRewards(base, 25, 5, '2026-12-16T18:00:00.000Z');
    expect(nextDay.currentStreak).toBe(4);
    expect(nextDay.lastStudyDate).toBe('2026-12-17');

    // Same Jakarta day (2026-12-17T15:00:00Z is 22:00 WIB on 2026-12-17) keeps streak
    const sameDay = awardSessionRewards(nextDay, 10, 2, '2026-12-17T15:00:00.000Z');
    expect(sameDay.currentStreak).toBe(4);
    expect(sameDay.streakFreezes).toBe(1);

    // Missed 1 day (studied on 2026-12-19 WIB) consumes 1 streak freeze and preserves streak
    const freezeUsed = awardSessionRewards(sameDay, 15, 3, '2026-12-19T03:00:00.000Z');
    expect(freezeUsed.currentStreak).toBe(5);
    expect(freezeUsed.streakFreezes).toBe(0);

    // Missed another day with 0 freezes resets streak to 1
    const reset = awardSessionRewards(freezeUsed, 15, 3, '2026-12-21T03:00:00.000Z');
    expect(reset.currentStreak).toBe(1);
    expect(reset.streakFreezes).toBe(0);
  });
});
