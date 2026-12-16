import type { UserProfile } from './types.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

const RANK_THRESHOLDS: ReadonlyArray<{ minLevel: number; title: string }> = [
  { minLevel: 100, title: 'Grandmaster Kalkulus' },
  { minLevel: 80, title: 'Arsitek Geometri' },
  { minLevel: 50, title: 'Kesatria Aljabar' },
  { minLevel: 20, title: 'Penjelajah Pola' },
  { minLevel: 1, title: 'Perintis Angka' },
];

const REVIEW_INTERVAL_RULES: ReadonlyArray<{ minScore: number; days: number }> = [
  { minScore: 90, days: 14 },
  { minScore: 75, days: 7 },
  { minScore: 50, days: 3 },
  { minScore: -Infinity, days: 1 },
];

/** Compute learner RPG level from cumulative XP using `floor(1 + sqrt(xp / 25))`. */
export function calculateLevelFromXp(totalXp: number): number {
  const safeXp = Number.isFinite(totalXp) ? Math.max(0, totalXp) : 0;
  return Math.floor(1 + Math.sqrt(safeXp / 25));
}

/** Return total cumulative XP required to reach `level + 1`. */
export function xpForNextLevel(level: number): number {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return 25 * safeLevel ** 2;
}

/** Return the Indonesian RPG rank title corresponding to `level`. */
export function getRankTitle(level: number): string {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  const matched = RANK_THRESHOLDS.find((entry) => safeLevel >= entry.minLevel);
  return matched ? matched.title : 'Perintis Angka';
}

/** Compute the next spaced-repetition review epoch timestamp (ms) from mastery score (0-100). */
export function computeNextReviewAt(masteryScore: number, nowMs: number): number {
  const safeScore = Number.isFinite(masteryScore) ? masteryScore : 0;
  const rule = REVIEW_INTERVAL_RULES.find((entry) => safeScore >= entry.minScore);
  const days = rule ? rule.days : 1;
  return nowMs + days * MS_PER_DAY;
}

function parseJakartaCalendarDay(dateInput: string): { dayNumber: number; dateStr: string } {
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const utcMs = Date.UTC(year, month - 1, day);
    if (Number.isNaN(utcMs)) {
      throw new Error(`Invalid date string: ${dateInput}`);
    }
    return {
      dayNumber: Math.floor(utcMs / MS_PER_DAY),
      dateStr: dateInput,
    };
  }

  const parsedMs = Date.parse(dateInput);
  if (Number.isNaN(parsedMs)) {
    throw new Error(`Invalid ISO timestamp: ${dateInput}`);
  }
  const shiftedMs = parsedMs + JAKARTA_OFFSET_MS;
  const dateStr = new Date(shiftedMs).toISOString().slice(0, 10);
  const dayNumber = Math.floor(shiftedMs / MS_PER_DAY);
  return { dayNumber, dateStr };
}

/**
 * Return an updated `UserProfile` after awarding session XP and coins,
 * updating level and Asia/Jakarta (UTC+7) daily study streak.
 */
export function awardSessionRewards(
  profile: UserProfile,
  earnedXp: number,
  earnedCoins: number,
  nowIso: string,
): UserProfile {
  const safeXp = Number.isFinite(earnedXp) ? Math.max(0, earnedXp) : 0;
  const safeCoins = Number.isFinite(earnedCoins) ? Math.max(0, earnedCoins) : 0;
  const totalXp = profile.totalXp + safeXp;
  const coins = profile.coins + safeCoins;
  const level = calculateLevelFromXp(totalXp);

  const today = parseJakartaCalendarDay(nowIso);
  let currentStreak = profile.currentStreak;
  let streakFreezes = profile.streakFreezes;

  if (profile.lastStudyDate === null) {
    currentStreak = 1;
  } else {
    const lastDay = parseJakartaCalendarDay(profile.lastStudyDate);
    const dayDiff = today.dayNumber - lastDay.dayNumber;

    if (dayDiff === 1) {
      currentStreak = profile.currentStreak + 1;
    } else if (dayDiff > 1) {
      const missedDays = dayDiff - 1;
      if (profile.currentStreak > 0 && streakFreezes >= missedDays) {
        streakFreezes -= missedDays;
        currentStreak = profile.currentStreak + 1;
      } else {
        currentStreak = 1;
      }
    }
  }

  return {
    ...profile,
    totalXp,
    level,
    coins,
    currentStreak,
    streakFreezes,
    lastStudyDate: today.dateStr,
    updatedAt: nowIso,
  };
}
