# MathQuest ID V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build MathQuest ID V1 — an offline-first Android `.apk` math learning & gamified app for ages 5–20 (3 adaptive zones, 12 Worlds / 24 core Chapters / 72 Topics / 24 Boss Battles, 12 parameterized interactive simulators, procedural math engine, RPG progression, 4 Arena mini-games) paired with a lightweight Hono + Cloudflare D1 startup-gate server supporting remote developer switching between Opsi 1 and Opsi 2.

**Architecture:** npm workspaces TypeScript monorepo (`packages/shared`, `packages/curriculum`, `packages/math-engine`, `apps/server`, `apps/mobile`) keeping pure domain, curriculum, and deterministic procedural-math logic decoupled from React + Capacitor mobile UI and Hono + D1 HTTP handlers. All device progress uses `userId`-partitioned local-first storage (Dexie/IndexedDB + Capacitor Preferences) with an append-only `activity_events` log ready for V2 cloud sync.

**Tech Stack:** TypeScript 5.x, Node `v24.12.0`, npm workspaces, Vitest, Hono, Cloudflare Workers + D1 (`wrangler`), WebCrypto `PBKDF2` + HMAC-SHA256, React 19, Vite, Tailwind CSS, Zustand, KaTeX, Dexie, Capacitor Android (`@capacitor/app`, `@capacitor/preferences`, `@capacitor-community/text-to-speech`), Android SDK (`android-37.0`, `build-tools/36.0.0`, OpenJDK 25 JBR).

**Spec:** `docs/superpowers/specs/2026-12-16-math-zero-to-hero-design.md`

## Global Constraints

- Target ages `5–20` via 3 adaptive zones (`cilik`: 5–8, `petualang`: 9–14, `master`: 15–20); `cilik` buttons `>= 56×56 dp` (`min-h-[56px] min-w-[56px]`), max 1–2 short sentences per card, and automatic Indonesian TTS (`id-ID`).
- Target devices: Android 8.0+ (`minSdk = 26`); direct signed `.apk` distribution in V1 with `.apk` size `< 40 MB`, zero video/MP3 bundles, optional email (child-friendly 5–12), zero ads/third-party trackers, and zero pay-to-win mechanics.
- Local toolchain: Windows, Node `v24.12.0`, `JAVA_HOME=C:\Program Files\Android\Android Studio\jbr`, `ANDROID_HOME=C:\Users\Karina\AppData\Local\Android\Sdk` (`android-37.0`, `build-tools/36.0.0`).
- Startup Gate: `requireOnlineEveryLaunch = false` default (Opsi 1), remote-toggleable to `true` (Opsi 2) via `PATCH /api/admin/policy` with `X-Admin-Key`; mandatory online timeout `8000 ms`; Opsi 1 non-blocking startup check max `3000 ms`; max `5` initial login retries; friendly auto-close screen with specific Indonesian reason + `"Tutup Aplikasi Sekarang"` + `3s` countdown (`5s` with `updateUrl` copy/open on outdated version) calling Capacitor `App.exitApp()`.
- Auth & Session: `username + password + nama panggilan` (email optional), `PBKDF2` via WebCrypto, `30-day` session token with online auto-refresh and instant revocation via `is_active` + `token_version`; one-time recovery code generated on registration for `POST /api/auth/reset-password`.
- Curriculum V1: 12 Worlds × 2 core Chapters = 24 Chapters, 72 Topics + 24 Boss Battles, 12 parameterized interactive Explore simulators; Guided Free-Browse across Worlds, sequential `Explore → Learn → Practice → Boss Battle` within each Chapter; 3-level hints + Distractor Diagnosis; anti-frustration practice (no life lockout outside Boss Battle/Arena).
- Local-First Storage: all progress tables partitioned by `userId`; append-only `activity_events` with UUID `eventId`, `userId`, `timestamp`, and `synced: boolean`.
- Language: all UI copy, Indonesian real-world examples (Rupiah, warung, jarak kota, WIB/WITA/WIT), error messages, and TTS in Bahasa Indonesia tailored per zone.

## Review Focus

1. **Startup Gate timeout / unreachable server on initial activation or Opsi 2 (`requireOnlineEveryLaunch = true`):** Must abort within `8000 ms`, display a specific Indonesian connectivity error (never silent crash), and trigger the `3s` countdown + `App.exitApp()` (pinned in Task 5).
2. **Remote flip from Opsi 1 to Opsi 2 (`false → true`) for an already-activated offline user:** When online, `evaluateStartupGate` must persist `cachedPolicy.requireOnlineEveryLaunch = true` so the very next offline launch blocks and auto-closes instead of entering offline mode (pinned in Task 5).
3. **Shared-device multi-account switching (`userA` ↔ `userB`):** Switching accounts on one Android device must strictly isolate `topic_progress`, `user_profile` XP/coins/zone, and `activity_events` by `userId` with zero cross-contamination or overwrite (pinned in Task 4).
4. **Procedural math generator mathematical validity across all 72 topics:** No division by zero, no negative square roots in real-domain topics, no duplicate answer options, exact match between `correctAnswer` and answer evaluation, and non-empty 3-level hints across 20 deterministic seeds per topic (pinned in Task 3).
5. **Placement Test `placed_out` + `"Misi Tambal Fondasi"` vs. Guided Free-Browse jump straight to Dunia 12:** Jumping directly to Dunia 12 without taking placement must remain unlocked with a soft prerequisite badge, while finishing placement at World `N` must mark `1..N-1` (minus weak prerequisites) as `placed_out`, feed them into Arena topic selection, and flag weak topics as `"Misi Tambal Fondasi"` (pinned in Tasks 3 & 6).

---

## File Structure

- `package.json`, `tsconfig.base.json`, `vitest.workspace.ts` — npm workspaces root, shared strict TypeScript config, unified Vitest runner.
- `packages/shared/` — Domain types (`AgeZone`, `AppPolicy`, `AuthSession`, `UserProfile`, `TopicProgress`, `ActivityEvent`, `WorldDef`, `ChapterDef`, `TopicDef`, `GeneratedQuestion`, `PlacementResult`) and pure RPG/spaced-repetition utilities.
- `packages/curriculum/` — Complete V1 catalog of 12 Worlds × 2 Chapters × 3 Topics = 72 Topics + 24 Boss Battles, Indonesian KaTeX `Learn` cards, and `SimulatorKind` bindings.
- `packages/math-engine/` — Deterministic PRNG, 12 parameterized procedural question/hint/distractor-diagnosis generators, Boss Battle builder, and Adaptive Placement Test state machine.
- `apps/server/` — Cloudflare Worker + Hono + D1 SQLite gate API (`GET /api/policy`, auth register/login/verify/reset-password, admin policy & user management).
- `apps/mobile/` — React 19 + Vite + Tailwind + Zustand + Dexie + KaTeX + Capacitor Android app (`StartupGate`, `AutoClose`, `ZoneProvider`, `TtsService`, 12 interactive `Explore` simulators, 4-stage learning loop, 4 Arena mini-games, RPG Profile/Shop/Settings, Android native Gradle build).

---

### Task 1: Monorepo Foundation, Shared Contracts & RPG Core

**Files:**
- Create: `package.json`, `tsconfig.base.json`, `vitest.workspace.ts`, `.gitignore`
- Create: `packages/shared/package.json`, `packages/shared/tsconfig.json`, `packages/shared/src/types.ts`, `packages/shared/src/rpg.ts`, `packages/shared/src/index.ts`
- Test: `packages/shared/tests/rpg.test.ts`

**Interfaces:**
- Consumes: None (root package).
- Produces:
  - Types in `packages/shared/src/types.ts`: `AgeZone`, `SimulatorKind`, `AppPolicy`, `AuthSession`, `UserProfile`, `TopicStatus` (`'available' | 'in_progress' | 'mastered' | 'placed_out' | 'remedial'`), `TopicProgress`, `ActivityEvent`, `LearnCard`, `TopicDef`, `ChapterDef`, `WorldDef`, `GeneratedQuestion`, `PlacementQuestion`, `PlacementResult`.
  - Functions in `packages/shared/src/rpg.ts`: `calculateLevelFromXp(totalXp: number): number`, `xpForNextLevel(level: number): number`, `getRankTitle(level: number): string`, `computeNextReviewAt(masteryScore: number, nowMs: number): number`, `awardSessionRewards(profile: UserProfile, earnedXp: number, earnedCoins: number, nowIso: string): UserProfile`.

- [ ] **Step 1: Write the failing test**

In `packages/shared/tests/rpg.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import {
  awardSessionRewards,
  calculateLevelFromXp,
  computeNextReviewAt,
  getRankTitle,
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
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test --workspace=@mathquest/shared`
Expected: FAIL because workspace files and `packages/shared/src/rpg.ts` do not exist yet.

- [ ] **Step 3: Initialize git repo, monorepo root, and implement `packages/shared`**

1. Run `git init` in `f:\math`, create `.gitignore` (ignoring `node_modules/`, `dist/`, `.wrangler/`, `apps/mobile/android/app/build/`, `*.apk`, `.env*`), `package.json` (`workspaces: ["packages/*", "apps/*"]`, root scripts `"test": "vitest run"`, `"typecheck"`, `"build"`), `tsconfig.base.json` (`strict: true`, `target: "ES2022"`, `moduleResolution: "Bundler"`), and `vitest.workspace.ts`.
2. Install root devDependencies (`typescript`, `vitest`).
3. Create `packages/shared/src/types.ts` defining all shared contracts (`AgeZone`, `SimulatorKind` union of 12 strings, `AppPolicy` matching spec JSON, `AuthSession`, `UserProfile`, `TopicProgress`, `ActivityEvent`, `WorldDef`, `ChapterDef`, `TopicDef`, `GeneratedQuestion`, `PlacementResult`).
4. Implement `calculateLevelFromXp`, `xpForNextLevel`, `getRankTitle`, `computeNextReviewAt`, and `awardSessionRewards` in `packages/shared/src/rpg.ts` (level curve `floor(1 + sqrt(totalXp / 25))` capped or unbounded 1–100+; review intervals: `<50` → 1 day, `50–74` → 3 days, `75–89` → 7 days, `>=90` → 14 days; streak increments on consecutive Jakarta calendar days).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test --workspace=@mathquest/shared`
Expected: PASS (all 3 tests in `packages/shared/tests/rpg.test.ts`).

- [ ] **Step 5: Commit**

```bash
git add .gitignore package.json tsconfig.base.json vitest.workspace.ts docs/ packages/shared/
git commit -m "chore: bootstrap monorepo and shared RPG domain core"
```

---

### Task 2: Startup Gate Server V1 — Hono + WebCrypto + Cloudflare D1

**Files:**
- Create: `apps/server/package.json`, `apps/server/tsconfig.json`, `apps/server/wrangler.toml`, `apps/server/migrations/0001_init.sql`
- Create: `apps/server/src/crypto.ts`, `apps/server/src/db.ts`, `apps/server/src/app.ts`, `apps/server/src/index.ts`
- Test: `apps/server/tests/gate-api.test.ts`

**Interfaces:**
- Consumes: `AppPolicy` from `@mathquest/shared`.
- Produces:
  - D1 schema in `apps/server/migrations/0001_init.sql`: tables `app_policy` (singleton row `id=1` with `require_online_every_launch DEFAULT 0`, `require_invite_code DEFAULT 0`, `min_supported_version_code DEFAULT 1`, `latest_version_code DEFAULT 1`, `latest_version_name`, `maintenance_mode DEFAULT 0`, `policy_message`, `update_url`) and `users` (`id`, `username UNIQUE`, `email`, `display_name`, `password_hash`, `recovery_code_hash`, `is_active DEFAULT 1`, `token_version DEFAULT 1`, `created_at`).
  - `hashPasswordPBKDF2(password: string, saltHex?: string): Promise<string>`, `verifyPasswordPBKDF2(password: string, stored: string): Promise<boolean>`, `signAuthToken(payload: TokenPayload, secret: string, ttlSeconds: number): Promise<string>`, `verifyAuthToken(token: string, secret: string): Promise<TokenPayload | null>` in `apps/server/src/crypto.ts`.
  - `createGateApp(): Hono<{ Bindings: Env }>` in `apps/server/src/app.ts` serving all 7 endpoints (`GET /api/policy`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/verify`, `POST /api/auth/reset-password`, `PATCH /api/admin/policy`, `PATCH /api/admin/users/:id`).

- [ ] **Step 1: Write the failing test**

In `apps/server/tests/gate-api.test.ts` (using an in-memory D1 SQLite adapter via `better-sqlite3` or `@cloudflare/vitest-pool-workers` — keep a clean `D1Database`-compatible test shim in `tests/`):
```ts
describe('Startup Gate Server V1', () => {
  it('defaults policy to Opsi 1 (requireOnlineEveryLaunch: false) and lets admin toggle Opsi 2', async () => {
    const res1 = await app.request('/api/policy', {}, env);
    expect(res1.status).toBe(200);
    expect((await res1.json()).requireOnlineEveryLaunch).toBe(false);

    const deny = await app.request('/api/admin/policy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requireOnlineEveryLaunch: true }),
    }, env);
    expect(deny.status).toBe(401);

    const ok = await app.request('/api/admin/policy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': env.ADMIN_API_KEY },
      body: JSON.stringify({ requireOnlineEveryLaunch: true, minSupportedVersionCode: 2 }),
    }, env);
    expect(ok.status).toBe(200);

    const res2 = await app.request('/api/policy', {}, env);
    const body2 = await res2.json();
    expect(body2.requireOnlineEveryLaunch).toBe(true);
    expect(body2.minSupportedVersionCode).toBe(2);
  });

  it('registers without email, returns recoveryCode, logs in, verifies, resets password, and revokes tokens', async () => {
    const reg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'sari5', password: 'rahasia123', displayName: 'Sari' }),
    }, env);
    expect(reg.status).toBe(201);
    const regJson = await reg.json();
    expect(regJson.token).toBeTruthy();
    expect(regJson.recoveryCode).toMatch(/^[A-Z0-9-]{8,}$/);

    const verifyOk = await app.request('/api/auth/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${regJson.token}` },
    }, env);
    expect(verifyOk.status).toBe(200);

    const ban = await app.request(`/api/admin/users/${regJson.user.userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': env.ADMIN_API_KEY },
      body: JSON.stringify({ isActive: false }),
    }, env);
    expect(ban.status).toBe(200);

    const verifyBanned = await app.request('/api/auth/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${regJson.token}` },
    }, env);
    expect(verifyBanned.status).toBe(403);
  });

  it('enforces invite code only when requireInviteCode is enabled', async () => {
    await app.request('/api/admin/policy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': env.ADMIN_API_KEY },
      body: JSON.stringify({ requireInviteCode: true }),
    }, env);
    const noCode = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'dani1', password: 'rahasia123', displayName: 'Dani' }),
    }, env);
    expect(noCode.status).toBe(403);

    const withCode = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'dani1', password: 'rahasia123', displayName: 'Dani', inviteCode: env.INVITE_CODE }),
    }, env);
    expect(withCode.status).toBe(201);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test --workspace=@mathquest/server`
Expected: FAIL because `apps/server` does not exist yet.

- [ ] **Step 3: Implement D1 migration, WebCrypto auth utilities, and Hono routes**

1. Install `hono` and devDependencies (`wrangler`, `@cloudflare/workers-types`, `better-sqlite3` for Vitest D1 test shim) in `apps/server`.
2. Write `migrations/0001_init.sql` and `wrangler.toml` with `d1_databases` binding `DB`, `compatibility_date = "2026-12-01"`, and `[vars]` defaults.
3. Implement `src/crypto.ts` using WebCrypto `crypto.subtle` (`PBKDF2` SHA-256 100k iterations, HMAC-SHA256 JWT with `exp = 30 days`, `tokenVersion`, and `sub`).
4. Implement `src/app.ts` with CORS headers, `GET /api/policy`, `POST /api/auth/register` (optional `email`, optional `inviteCode` check when `requireInviteCode` is true, returns 30-day token + one-time `recoveryCode`), `POST /api/auth/login`, `POST /api/auth/verify` (checks `is_active === 1` and `payload.tokenVersion === user.token_version`, issues refreshed token if `< 15 days` remaining), `POST /api/auth/reset-password`, `PATCH /api/admin/policy`, and `PATCH /api/admin/users/:id` (all admin routes require `X-Admin-Key === env.ADMIN_API_KEY`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test --workspace=@mathquest/server`
Expected: PASS (all tests in `apps/server/tests/gate-api.test.ts`).

- [ ] **Step 5: Commit**

```bash
git add apps/server/
git commit -m "feat(server): implement Hono + D1 startup gate, auth, and admin policy endpoints"
```

---

### Task 3: 12-World Curriculum Catalog, 12-Family Procedural Math Engine, & Adaptive Placement

**Files:**
- Create: `packages/curriculum/package.json`, `packages/curriculum/tsconfig.json`, `packages/curriculum/src/worlds.ts`, `packages/curriculum/src/chapters-1-6.ts`, `packages/curriculum/src/chapters-7-12.ts`, `packages/curriculum/src/index.ts`
- Create: `packages/math-engine/package.json`, `packages/math-engine/tsconfig.json`, `packages/math-engine/src/prng.ts`, `packages/math-engine/src/generators/types.ts`, `packages/math-engine/src/generators/worlds-1-6.ts`, `packages/math-engine/src/generators/worlds-7-12.ts`, `packages/math-engine/src/boss-battle.ts`, `packages/math-engine/src/placement.ts`, `packages/math-engine/src/index.ts`
- Test: `packages/curriculum/tests/catalog.test.ts`, `packages/math-engine/tests/generators.test.ts`, `packages/math-engine/tests/placement.test.ts`

**Interfaces:**
- Consumes: `WorldDef`, `ChapterDef`, `TopicDef`, `SimulatorKind`, `GeneratedQuestion`, `PlacementQuestion`, `PlacementResult`, `TopicProgress` from `@mathquest/shared`.
- Produces:
  - `@mathquest/curriculum`: `WORLDS: readonly WorldDef[]` (12 Worlds), `CHAPTERS: readonly ChapterDef[]` (24 Chapters), `TOPICS: readonly TopicDef[]` (72 Topics with KaTeX `LearnCard[]`, Indonesian contextual examples, `commonPitfall`, `prerequisiteTopicIds`, `simulatorKind`, `simulatorParams`), `getTopicById(id: string)`, `getChapterTopics(chapterId: string)`.
  - `@mathquest/math-engine`: `generateQuestion(topicId: string, difficulty: 1 | 2 | 3, seed: number): GeneratedQuestion`, `generateBossBattle(chapterId: string, seed: number): GeneratedQuestion[]`, `evaluateAnswer(question: GeneratedQuestion, userAnswer: string): { isCorrect: boolean; diagnosticMessage?: string }`, `startPlacementTest(age: number): PlacementState`, `submitPlacementAnswer(state: PlacementState, isCorrect: boolean): PlacementState`, `finalizePlacement(state: PlacementState): PlacementResult`.

- [ ] **Step 1: Write the failing tests (including Review Focus #4 & #5)**

1. In `packages/curriculum/tests/catalog.test.ts`: assert `WORLDS.length === 12`, `CHAPTERS.length === 24` (2 per World), `TOPICS.length === 72` (3 per Chapter), every topic has unique `id`, non-empty `learnCards` in Indonesian, `commonPitfall`, valid `simulatorKind` across all 12 families, and valid `prerequisiteTopicIds`.
2. In `packages/math-engine/tests/generators.test.ts` (**Review Focus #4**): loop over ALL 72 `TOPICS`, difficulties `1, 2, 3`, and 20 deterministic seeds (`1..20` — 4,320 generated questions!) asserting:
   - `prompt` and `correctAnswer` contain no `NaN`, `Infinity`, `undefined`, or `/ 0`
   - `hints.length === 3` and every hint is non-empty Indonesian text
   - when `choices` is present: unique choices (`new Set(choices).size === choices.length`), `choices.includes(correctAnswer)`, and every `distractorFeedback` key exists in `choices` and differs from `correctAnswer`
   - `generateBossBattle(chapterId, 42)` returns 5 questions including 1 word-problem (`isWordProblem: true`).
3. In `packages/math-engine/tests/placement.test.ts` (**Review Focus #5**): assert:
   - `finalizePlacement` placing a student at World `5` marks all topics in Worlds `1..4` as `'placed_out'` EXCEPT any prerequisite topic answered wrong, which is returned in `remedialTopicIds` (`"Misi Tambal Fondasi"`)
   - placing a student at World `1` leaves `placedOutTopicIds` empty.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test --workspace=@mathquest/curriculum --workspace=@mathquest/math-engine`
Expected: FAIL because `@mathquest/curriculum` and `@mathquest/math-engine` do not exist yet.

- [ ] **Step 3: Implement complete 72-topic curriculum, 12 generator families, Boss Battle, and Placement Test**

1. Create `packages/curriculum` defining all 12 Worlds matching spec §5.3 verbatim (Pulau Angka through Cakrawala Kalkulus & Aljabar Linear Awal), 2 core Chapters per World (24 total), 3 Topics per Chapter (72 total) with rich Indonesian `LearnCard[]` (intuisi, rumus KaTeX, contoh Rupiah/warung/jarak/WIB, `commonPitfall`) and `simulatorKind` + `simulatorParams`.
2. Implement `packages/math-engine/src/prng.ts` (`mulberry32(seed)`), deterministic generators for all 12 Worlds (Worlds 1–6 in `worlds-1-6.ts`, Worlds 7–12 in `worlds-7-12.ts`) parameterized by `topicId` and `difficulty`, each guaranteeing non-zero denominators, integer/clean rational or exact KaTeX answers, 3 progressive hints, and `distractorFeedback` diagnosis map (e.g., `1/2 + 1/3 = 2/5` → `"Penyebut tidak boleh langsung dijumlahkan—samakan penyebutnya dulu menjadi 6!"`, `-(x - 3) = -x - 3` → `"Tanda minus di luar kurung membalik tanda semua suku di dalam kurung."`).
3. Implement `boss-battle.ts` (4 mixed topic questions + 1 contextual Indonesian story problem per Chapter) and `placement.ts` (8–12 adaptive binary/stepwise questions spanning Worlds 1–12 returning `targetWorldNumber`, `placedOutTopicIds`, `remedialTopicIds`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test --workspace=@mathquest/curriculum --workspace=@mathquest/math-engine`
Expected: PASS (catalog checks + 4,320 procedural generator invariant checks + placement tests).

- [ ] **Step 5: Commit**

```bash
git add packages/curriculum/ packages/math-engine/
git commit -m "feat(curriculum,math-engine): add 12-world 72-topic catalog, procedural generators, and adaptive placement"
```

---

### Task 4: Mobile App Shell, `userId`-Partitioned Local-First Store, 3-Zone Theme & TTS Service

**Files:**
- Create: `apps/mobile/package.json`, `apps/mobile/tsconfig.json`, `apps/mobile/vite.config.ts`, `apps/mobile/index.html`, `apps/mobile/tailwind.config.ts`, `apps/mobile/src/styles/zones.css`
- Create: `apps/mobile/src/storage/db.ts`, `apps/mobile/src/storage/localStore.ts`, `apps/mobile/src/store/useAppStore.ts`
- Create: `apps/mobile/src/services/tts.ts`, `apps/mobile/src/theme/ZoneProvider.tsx`
- Test: `apps/mobile/tests/local-store.test.ts`, `apps/mobile/tests/zone-theme.test.tsx`

**Interfaces:**
- Consumes: `@mathquest/shared`, `@mathquest/curriculum`.
- Produces:
  - `apps/mobile/src/storage/localStore.ts`: `LocalStore` (`getActiveSession`, `saveSession`, `clearActiveSession`, `getCachedPolicy`, `saveCachedPolicy`, `getProfile(userId)`, `saveProfile(profile)`, `getTopicProgressMap(userId)`, `upsertTopicProgress(progress)`, `appendActivityEvent(event)`, `getActivityEvents(userId)`).
  - `apps/mobile/src/store/useAppStore.ts`: Zustand store exposing `session`, `profile`, `progressMap`, `setZone(zone: AgeZone)`, `recordStageResult(...)`, `switchAccount()`.
  - `apps/mobile/src/services/tts.ts`: `ttsService.speak(text: string, zone: AgeZone)`, `ttsService.stop()`, auto-speaking for `cilik` using `@capacitor-community/text-to-speech` (`lang: 'id-ID'`) with Web Speech fallback.
  - `apps/mobile/src/theme/ZoneProvider.tsx`: applies `data-zone="cilik" | "petualang" | "master"` CSS tokens (`cilik` enforces `min-h-[56px] min-w-[56px]` interactive hit targets).

- [ ] **Step 1: Write the failing tests (including Review Focus #3)**

1. In `apps/mobile/tests/local-store.test.ts` (**Review Focus #3**): using `fake-indexeddb` in Vitest:
   - Save profile, `topic_progress`, and `activity_events` for `userA` (`cilik`, 250 XP, `w1-c1-t1` mastered)
   - Call `switchAccount()` and sign in `userB` (`master`, 40 XP, `w10-c1-t1` in progress)
   - Assert `getTopicProgressMap('userB')` has zero entries from `userA`; switch back to `userA` and assert `userA`'s 250 XP, `cilik` zone, mastered topic, and `activity_events` are completely intact.
2. In `apps/mobile/tests/zone-theme.test.tsx`: render `ZoneProvider` with `'cilik'` vs `'master'`, verify `data-zone` attribute, button min-size class for `'cilik'`, and verify `ttsService.speak` triggers `id-ID` speech automatically when zone is `'cilik'` and stays silent by default in `'master'` unless forced.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test --workspace=@mathquest/mobile`
Expected: FAIL because `apps/mobile` does not exist yet.

- [ ] **Step 3: Implement mobile workspace, Dexie `userId`-partitioned DB, Zustand store, 3-Zone CSS, and TTS service**

1. Scaffold `apps/mobile` with React 19, Vite, Tailwind CSS, Zustand, Dexie, KaTeX, Lucide icons, `@capacitor/core`, `@capacitor/app`, `@capacitor/preferences`, `@capacitor-community/text-to-speech`, and Vitest + `@testing-library/react` + `fake-indexeddb`.
2. Configure Dexie tables (`profiles`, `topicProgress` keyed by `[userId+topicId]`, `activityEvents` indexed by `userId` and `synced`) plus Preferences/localStorage wrappers for `authSession` and `cachedPolicy`.
3. Implement `ZoneProvider` + `zones.css` (warm rounded high-contrast palette for `cilik`, vibrant RPG adventure palette for `petualang`, sleek dark sci-fi/strategy palette for `master`).
4. Implement `TtsService` wrapping `@capacitor-community/text-to-speech` (`id-ID`) with safe Web Speech / no-op fallback in non-native tests.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test --workspace=@mathquest/mobile`
Expected: PASS (all tests in `local-store.test.ts` and `zone-theme.test.tsx`).

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/
git commit -m "feat(mobile): add userId-partitioned local store, 3-zone theme provider, and id-ID TTS service"
```

---

### Task 5: Startup Gate State Machine, Auth/Recovery UI, & Friendly Auto-Close

**Files:**
- Create: `apps/mobile/src/gate/gateApi.ts`, `apps/mobile/src/gate/startupGate.ts`, `apps/mobile/src/gate/StartupGateScreen.tsx`, `apps/mobile/src/gate/AutoCloseScreen.tsx`
- Test: `apps/mobile/tests/startup-gate.test.ts`, `apps/mobile/tests/autoclose-ui.test.tsx`

**Interfaces:**
- Consumes: `AppPolicy`, `AuthSession` from `@mathquest/shared`; `LocalStore` from Task 4.
- Produces:
  - `GateApiClient` (`fetchPolicy(timeoutMs)`, `login(...)`, `register(...)`, `verifySession(token, timeoutMs)`, `resetPassword(...)`).
  - `evaluateStartupGate(deps: GateDeps): Promise<GateDecision>` returning `'ALLOW_ONLINE' | 'ALLOW_OFFLINE' | 'REQUIRE_LOGIN' | 'AUTO_CLOSE'` with specific `reasonCode` (`'OFFLINE_REQUIRED' | 'VERSION_OUTDATED' | 'MAINTENANCE' | 'AUTH_REVOKED' | 'LOGIN_MAX_RETRIES'`) and Indonesian message.
  - `<StartupGateScreen />` and `<AutoCloseScreen />` calling Capacitor `App.exitApp()` after `3s` countdown (`5s` when `updateUrl` is present on outdated version) or immediately on `"Tutup Aplikasi Sekarang"`.

- [ ] **Step 1: Write the failing tests (including Review Focus #1 & #2)**

1. In `apps/mobile/tests/startup-gate.test.ts`:
   - **Review Focus #1:** No local session + server times out / rejects within `8000 ms` → returns `{ outcome: 'AUTO_CLOSE', reasonCode: 'OFFLINE_REQUIRED' }` with Indonesian message.
   - **Opsi 1 offline launch:** Valid local session + `cachedPolicy.requireOnlineEveryLaunch === false` + offline → returns `{ outcome: 'ALLOW_OFFLINE' }`.
   - **Review Focus #2:** Valid local session + online check sees `PATCH`-updated `requireOnlineEveryLaunch: true` → persists `cachedPolicy.requireOnlineEveryLaunch = true`; next launch while offline returns `{ outcome: 'AUTO_CLOSE', reasonCode: 'OFFLINE_REQUIRED' }` instead of `ALLOW_OFFLINE`.
   - Outdated `appVersionCode < minSupportedVersionCode` → returns `AUTO_CLOSE` with `VERSION_OUTDATED` and `updateUrl`; banned/revoked token → `AUTO_CLOSE` with `AUTH_REVOKED`.
2. In `apps/mobile/tests/autoclose-ui.test.tsx`:
   - Initial login form enforces max `5` failed password attempts before transitioning to `<AutoCloseScreen />`.
   - `<AutoCloseScreen />` renders specific Indonesian message, `"Tutup Aplikasi Sekarang"`, counts down `3` seconds using fake timers, and invokes `exitApp()` once; outdated-version variant renders update button and `5`s countdown.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test --workspace=@mathquest/mobile -- tests/startup-gate.test.ts tests/autoclose-ui.test.tsx`
Expected: FAIL because `src/gate/` files do not exist yet.

- [ ] **Step 3: Implement `gateApi.ts`, `startupGate.ts`, `StartupGateScreen.tsx`, and `AutoCloseScreen.tsx`**

Implement `AbortController` timeouts (`8000 ms` mandatory online, `3000 ms` Opsi 1 check), exact state machine matching Spec §5.1.B, login/register/reset-password tabs (displaying one-time recovery code modal upon registration so the child/parent saves it), optional invite code field shown when `policy.requireInviteCode === true`, and `<AutoCloseScreen />` wired to `@capacitor/app` `App.exitApp()`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test --workspace=@mathquest/mobile -- tests/startup-gate.test.ts tests/autoclose-ui.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/gate/ apps/mobile/tests/startup-gate.test.ts apps/mobile/tests/autoclose-ui.test.tsx
git commit -m "feat(mobile): implement Startup Gate (Opsi 1/Opsi 2), auth recovery UI, and friendly auto-close"
```

---

### Task 6: Onboarding, Adaptive Placement Flow, & Guided Free-Browse 12-World Map

**Files:**
- Create: `apps/mobile/src/features/onboarding/OnboardingFlow.tsx`, `apps/mobile/src/features/onboarding/PlacementTestScreen.tsx`
- Create: `apps/mobile/src/features/map/WorldMapScreen.tsx`, `apps/mobile/src/features/map/ChapterDetailScreen.tsx`, `apps/mobile/src/features/map/progressionRules.ts`
- Test: `apps/mobile/tests/world-map.test.tsx`

**Interfaces:**
- Consumes: `WORLDS`, `CHAPTERS`, `TOPICS` from `@mathquest/curriculum`; `startPlacementTest`, `submitPlacementAnswer`, `finalizePlacement` from `@mathquest/math-engine`; `useAppStore` from Task 4.
- Produces:
  - `getTopicStageAvailability(chapterTopics: TopicDef[], progressMap: Record<string, TopicProgress>, topicId: string)` and `getWorldPrerequisiteHint(world: WorldDef, progressMap: Record<string, TopicProgress>)`.
  - `<OnboardingFlow />`, `<PlacementTestScreen />`, `<WorldMapScreen />`, `<ChapterDetailScreen />`.

- [ ] **Step 1: Write the failing test (including Review Focus #5)**

In `apps/mobile/tests/world-map.test.tsx` (**Review Focus #5**):
- Render `<WorldMapScreen />` for a brand-new 17-year-old user who skipped the Placement Test: assert Dunia 12 (*Cakrawala Kalkulus & Aljabar Linear Awal*) is clickable/accessible (NOT hard-locked) and renders its soft prerequisite badge (`"Disarankan kuasai ..."`).
- Render `<WorldMapScreen />` after `finalizePlacement` placed a user at Dunia 5 with a weak fraction topic: assert that weak topic shows the `"Misi Tambal Fondasi"` badge, and `cilik` onboarding offers `"Mulai dari Awal (Dunia 1)"` directly.
- Assert inside `<ChapterDetailScreen />`, Topic 2's `Learn` stage requires `Explore` done, while Topic 1's `Boss Battle` opens after its chapter topics reach practice threshold.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test --workspace=@mathquest/mobile -- tests/world-map.test.tsx`
Expected: FAIL because `src/features/onboarding` and `src/features/map` do not exist yet.

- [ ] **Step 3: Implement Onboarding, Placement Test UI, and 3-Zone Adaptive World Map**

Build `<OnboardingFlow />` (age selector `5–20` auto-mapping zone, direct Dunia 1 option for ages 5–7, optional Placement Test for ages 8–20), `<PlacementTestScreen />` (saves `placed_out` and `remedial` statuses to `localStore`), `<WorldMapScreen />` (renders 12 Worlds styled per zone: visual island cards for `cilik`, RPG kingdom map for `petualang`, clean Skill Tree nodes for `master`), and `<ChapterDetailScreen />` showing the 4 stages + `Boss Battle`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test --workspace=@mathquest/mobile -- tests/world-map.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/features/onboarding/ apps/mobile/src/features/map/ apps/mobile/tests/world-map.test.tsx
git commit -m "feat(mobile): implement age onboarding, adaptive placement, and guided free-browse 12-world map"
```

---

### Task 7: 12 Parameterized Interactive Explore Simulators

**Files:**
- Create: `apps/mobile/src/features/simulators/SimulatorHost.tsx`
- Create: `apps/mobile/src/features/simulators/sims-1-6.tsx` (`CountingBlocksSim`, `PlaceValueArithmeticSim`, `FractionBarPizzaSim`, `GeometryMeasurerSim`, `NumberLineIntegerSim`, `RatioSocialBarSim`)
- Create: `apps/mobile/src/features/simulators/sims-7-12.tsx` (`AlgebraBalanceSim`, `Pythagoras3DNetSim`, `DataChartProbabilitySim`, `FunctionParabolaPlotterSim`, `UnitCircleTrigSim`, `CalculusTangentAreaSim`)
- Test: `apps/mobile/tests/simulators.test.tsx`

**Interfaces:**
- Consumes: `SimulatorKind`, `TopicDef` from `@mathquest/shared`.
- Produces: `<SimulatorHost kind={topic.simulatorKind} params={topic.simulatorParams} zone={zone} onComplete={() => void} />` dispatching all 12 `SimulatorKind` values cleanly with touch/pointer-friendly SVG/Canvas controls.

- [ ] **Step 1: Write the failing test**

In `apps/mobile/tests/simulators.test.tsx`:
- Iterate over all 12 `SimulatorKind` values, render `<SimulatorHost />` with representative `params`, assert zero render errors, assert Indonesian exploration prompt is visible, and simulate user interaction (e.g. clicking blocks in `counting-blocks`, adjusting slider in `function-parabola` or `calculus-tangent-area`, balancing weight in `algebra-balance`) to assert `onComplete` becomes enabled and fires when exploration goal is met.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test --workspace=@mathquest/mobile -- tests/simulators.test.tsx`
Expected: FAIL because `src/features/simulators/` does not exist yet.

- [ ] **Step 3: Implement `SimulatorHost` and all 12 parameterized SVG interactive simulators**

Implement lightweight, crisp SVG manipulatives (no heavy WebGL/bundle bloat):
- Worlds 1–6 (`sims-1-6.tsx`): interactive fruit/block counter, base-10 carry/borrow visualizer, clickable fraction bars/pizza slices, draggable grid perimeter/area ruler, interactive negative/positive thermometer & number line, proportional scale/Rupiah discount bar.
- Worlds 7–12 (`sims-7-12.tsx`): two-pan algebra balance scale, draggable right-triangle Pythagoras squares / 3D net fold slider, interactive bar-chart mean/median & spinner probability, live $ax^2+bx+c$ SVG plotter with sliders, draggable unit-circle angle showing $\sin/\cos$ projections & wave, live secant-to-tangent slope & Riemann-sum area plotter.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test --workspace=@mathquest/mobile -- tests/simulators.test.tsx`
Expected: PASS (all 12 simulator kinds verified).

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/features/simulators/ apps/mobile/tests/simulators.test.tsx
git commit -m "feat(mobile): build all 12 parameterized interactive Explore simulators"
```

---

### Task 8: 4-Stage Learning Loop — KaTeX `Learn`, Adaptive `Practice`, & `Boss Battle`

**Files:**
- Create: `apps/mobile/src/components/KaTeXText.tsx`, `apps/mobile/src/components/ZoneKeypad.tsx`
- Create: `apps/mobile/src/features/learn/LearnStageView.tsx`, `apps/mobile/src/features/learn/PracticeStageView.tsx`, `apps/mobile/src/features/learn/BossBattleView.tsx`, `apps/mobile/src/features/learn/LearningSessionShell.tsx`
- Test: `apps/mobile/tests/learning-loop.test.tsx`

**Interfaces:**
- Consumes: `TopicDef` (`@mathquest/curriculum`), `generateQuestion`, `generateBossBattle`, `evaluateAnswer` (`@mathquest/math-engine`), `SimulatorHost` (Task 7), `ttsService` (Task 4), `useAppStore` (Task 4).
- Produces: `<LearningSessionShell topicId={string} mode={'explore' | 'learn' | 'practice' | 'boss'} chapterId?: string onExit={() => void} />`.

- [ ] **Step 1: Write the failing test**

In `apps/mobile/tests/learning-loop.test.tsx`:
- `LearnStageView`: renders KaTeX formula cleanly, shows Indonesian example & `"Jebakan Umum (Hati-hati!)"`, and invokes `ttsService.speak` automatically in `cilik` zone.
- `PracticeStageView`:
  - Stepping through hints reveals Hint 1 → Hint 2 → Hint 3 sequentially.
  - Choosing a known distractor displays the specific Indonesian `distractorFeedback` diagnosis rather than generic `"Salah!"`.
  - Answering wrong 10 times in a row NEVER locks out the player (anti-frustration rule), and adapts difficulty down to level 1.
- `BossBattleView`: renders Player HP & Boss HP bars; losing shows weak topic recommendations and allows immediate `"Coba Lagi"` with zero cooldown timer.

- [ ] **Step 2: Run test to verify they fail**

Run: `npm test --workspace=@mathquest/mobile -- tests/learning-loop.test.tsx`
Expected: FAIL because `src/features/learn/` and components do not exist yet.

- [ ] **Step 3: Implement KaTeX wrapper, ZoneKeypads, and 4-Stage Learning Loop**

Build `<KaTeXText />` (rendering inline `$...$` and display `$$...$$` locally from bundled KaTeX CSS/fonts), `<ZoneKeypad />` (large pictorial/number tiles for `cilik`, clean digit/fraction pad for `petualang`, scientific keypad with $\pi$, $\sqrt{\phantom{x}}$, `/`, `^`, `-` for `master`), and the 4 views persisting mastery, XP, coins, and `activity_events` via `useAppStore`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test --workspace=@mathquest/mobile -- tests/learning-loop.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/components/ apps/mobile/src/features/learn/ apps/mobile/tests/learning-loop.test.tsx
git commit -m "feat(mobile): implement KaTeX Learn cards, 3-hint adaptive Practice, and Boss Battle"
```

---

### Task 9: RPG Progression Hub, Avatar Shop, Daily Streak & Spaced-Repetition Reviews

**Files:**
- Create: `apps/mobile/src/features/profile/avatarCatalog.ts`, `apps/mobile/src/features/profile/ProfileHubScreen.tsx`, `apps/mobile/src/features/profile/AvatarShopScreen.tsx`, `apps/mobile/src/features/profile/SettingsScreen.tsx`
- Create: `apps/mobile/src/features/map/DailyReviewBanner.tsx`
- Test: `apps/mobile/tests/profile-shop.test.tsx`

**Interfaces:**
- Consumes: `getRankTitle`, `xpForNextLevel` (`@mathquest/shared`); `useAppStore` (Task 4).
- Produces: `<ProfileHubScreen />`, `<AvatarShopScreen />` (coins-only cosmetics & *Streak Freeze*, zero real-money/pay-to-win items), `<DailyReviewBanner />` (surfaces topics where `nextReviewAt <= Date.now()`), `<SettingsScreen />` (live zone switcher `cilik` / `petualang` / `master`, TTS toggle, and `"Keluar / Ganti Akun"`).

- [ ] **Step 1: Write the failing test**

In `apps/mobile/tests/profile-shop.test.tsx`:
- Buying a *Streak Freeze* (cost `50` coins) when user has `120` coins deducts coins to `70` and increments `streakFreezes`; attempting to buy with `20` coins disables purchase cleanly.
- Switching zone in `<SettingsScreen />` from `petualang` to `master` updates `activeZone` without modifying `totalXp` or `topic_progress`.
- `<DailyReviewBanner />` lists only topics whose `nextReviewAt <= now`.

- [ ] **Step 2: Run test to verify they fail**

Run: `npm test --workspace=@mathquest/mobile -- tests/profile-shop.test.tsx`
Expected: FAIL because `src/features/profile/` does not exist yet.

- [ ] **Step 3: Implement Profile Hub, Avatar Evolution SVG, Coins-Only Shop, Daily Review Banner & Settings**

Implement evolving SVG avatar tiers tied to `level`, coins-only shop (`avatarCatalog.ts` + *Streak Freeze*), spaced-repetition review launcher, and Settings screen wired to `switchAccount()` + Startup Gate return.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test --workspace=@mathquest/mobile -- tests/profile-shop.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/features/profile/ apps/mobile/src/features/map/DailyReviewBanner.tsx apps/mobile/tests/profile-shop.test.tsx
git commit -m "feat(mobile): add RPG profile hub, coins-only avatar shop, review banner, and settings"
```

---

### Task 10: Mode Arena Mini-Games — 4 Cross-Level Mini-Games

**Files:**
- Create: `apps/mobile/src/features/arena/arenaPool.ts`, `apps/mobile/src/features/arena/SpeedRushGame.tsx`, `apps/mobile/src/features/arena/MathMatchGame.tsx`, `apps/mobile/src/features/arena/ErrorHunterGame.tsx`, `apps/mobile/src/features/arena/VisualPuzzleGame.tsx`, `apps/mobile/src/features/arena/ArenaHubScreen.tsx`
- Create: `apps/mobile/src/App.tsx`, `apps/mobile/src/main.tsx`
- Test: `apps/mobile/tests/arena.test.tsx`

**Interfaces:**
- Consumes: `TOPICS` (`@mathquest/curriculum`), `generateQuestion` (`@mathquest/math-engine`), `SimulatorHost` (Task 7), `useAppStore` (Task 4), `StartupGateScreen` (Task 5), `OnboardingFlow` (Task 6), `WorldMapScreen` (Task 6), `LearningSessionShell` (Task 8), `ProfileHubScreen` (Task 9).
- Produces:
  - `selectArenaTopics(progressMap: Record<string, TopicProgress>): TopicDef[]` (includes `mastered`, `in_progress`, and `placed_out` topics; falls back to World 1 foundational topics for brand-new users).
  - 4 playable mini-game components integrated into `<ArenaHubScreen />` and the bottom navigation shell in `apps/mobile/src/App.tsx` (Peta, Arena, Profil, Pengaturan).

- [ ] **Step 1: Write the failing test**

In `apps/mobile/tests/arena.test.tsx`:
- `selectArenaTopics` returns Dunia 1 starter topics when `progressMap` is empty, and includes `placed_out` Dunia `1..4` topics when a user completes placement at Dunia 5.
- `<SpeedRushGame />`: increments combo multiplier on consecutive correct answers and awards XP/coins on 60s timer completion.
- `<MathMatchGame />`: matches equivalent pairs (e.g. `1/2` ↔ `50%` or equation ↔ graph/root) and clears matched cards.
- `<ErrorHunterGame />`: displays 3–5 step worked solution in Indonesian and identifies whether user tapped the exact buggy step line.
- `<VisualPuzzleGame />`: renders visual target puzzle (balance/fraction/curve) and completes on target match.

- [ ] **Step 2: Run test to verify they fail**

Run: `npm test --workspace=@mathquest/mobile -- tests/arena.test.tsx`
Expected: FAIL because `src/features/arena/` and `src/App.tsx` do not exist yet.

- [ ] **Step 3: Implement `arenaPool.ts`, 4 mini-games, `ArenaHubScreen`, and root `App.tsx` navigation**

Wire all tabs (`Peta`, `Arena`, `Profil`, `Pengaturan`) behind `<StartupGateScreen />` and `<OnboardingFlow />` in `src/App.tsx`, keeping `cilik` bottom nav buttons `>= 56px` and `master` nav sleek and compact.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test --workspace=@mathquest/mobile -- tests/arena.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/features/arena/ apps/mobile/src/App.tsx apps/mobile/src/main.tsx apps/mobile/tests/arena.test.tsx
git commit -m "feat(mobile): add 4 Arena mini-games and root application navigation"
```

---

### Task 11: Capacitor Android Packaging, `.apk` Build & Local Gate Server E2E Verification

**Files:**
- Create: `apps/mobile/capacitor.config.ts`, `apps/mobile/.env.example`
- Generated & Configured: `apps/mobile/android/` (via `npx cap add android`), `apps/mobile/android/app/build.gradle` (`minSdkVersion = 26`, `versionCode = 1`, `versionName = "1.0.0"`), `apps/mobile/android/app/src/debug/res/xml/network_security_config.xml` (cleartext allowed ONLY in `debug` build for local `wrangler dev` LAN testing; release enforces HTTPS).

**Interfaces:**
- Consumes: built Vite bundle `apps/mobile/dist/`, `apps/server` Hono worker.
- Produces: buildable Android debug/release `.apk` at `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk` (size `< 40 MB`) verified against local `wrangler dev` D1 gate server.

- [ ] **Step 1: Write build & size verification assertions**

Verify requirements before wiring Gradle:
1. `npm run typecheck` and `npm test` pass across all 5 workspaces with 0 failures.
2. `npm run build --workspace=@mathquest/mobile` outputs `apps/mobile/dist/` with bundled KaTeX assets (`< 15 MB` web dist).

- [ ] **Step 2: Configure Capacitor Android project and local SDK environment**

1. Install `@capacitor/cli` and `@capacitor/android` in `apps/mobile`.
2. Create `apps/mobile/capacitor.config.ts` (`appId: 'id.mathquest.app'`, `appName: 'MathQuest ID'`, `webDir: 'dist'`).
3. Build web bundle (`npm run build --workspace=@mathquest/mobile`), run `npx cap add android` inside `apps/mobile`, set `minSdkVersion = 26`, `versionCode = 1`, `versionName = "1.0.0"` in `android/variables.gradle` / `android/app/build.gradle`, and add debug-only `network_security_config.xml` for `10.0.2.2` / LAN testing.
4. Set `$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"` and `$env:ANDROID_HOME = "C:\Users\Karina\AppData\Local\Android\Sdk"`, verify Gradle compatibility with OpenJDK 25 / Android SDK 37, and run `npx cap sync android`.

- [ ] **Step 3: Build `.apk` and verify size & local Gate Server E2E flow**

1. Run `.\gradlew.bat assembleDebug` in `apps/mobile\android` and verify exit code `0` and `.apk` size `< 40 MB` (`(Get-Item app\build\outputs\apk\debug\app-debug.apk).Length`).
2. Start local gate server (`npx wrangler d1 migrations apply mathquest-db --local` + `npx wrangler dev --port 8787` in `apps/server`), smoke-test `GET /api/policy` (`requireOnlineEveryLaunch: false`) → `POST /api/auth/register` → `PATCH /api/admin/policy` (`requireOnlineEveryLaunch: true`) → `GET /api/policy` (`true`), then run full `npm test` across the monorepo.

- [ ] **Step 4: Commit**

```bash
git add apps/mobile/capacitor.config.ts apps/mobile/.env.example apps/mobile/android/ apps/mobile/package.json
git commit -m "build(android): configure Capacitor Android project and verify .apk + gate server"
```
