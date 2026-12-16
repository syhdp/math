import { useEffect, useState } from 'react';
import type { AgeZone, PlacementResult, UserProfile } from '@mathquest/shared';
import { ttsService } from '../../services/tts';
import { useAppStore } from '../../store/useAppStore';
import { ZoneProvider, useZone } from '../../theme/ZoneProvider';
import { ZONE_LABELS, resolveZoneFromAge } from '../map/progressionRules';
import { PlacementTestScreen } from './PlacementTestScreen';

export interface OnboardingFlowProps {
  onCompleted: (targetWorldNumber?: number) => void;
}

const ZONES: readonly AgeZone[] = ['cilik', 'petualang', 'master'];

function clampAge(value: number): number {
  if (!Number.isFinite(value)) return 10;
  return Math.max(5, Math.min(20, Math.round(value)));
}

/**
 * Age-adaptive onboarding flow (`5–20` years): recommends a Zone (`Cilik`, `Petualang`, `Master`),
 * offers direct Dunia 1 entry for ages `5–7` (and optionally all ages) or the adaptive Placement Test,
 * and persists `UserProfile` via `useAppStore.createOrUpdateProfile`.
 */
export function OnboardingFlow({ onCompleted }: OnboardingFlowProps) {
  const { isCilik, buttonMinClass } = useZone();
  const session = useAppStore((state) => state.session);
  const profile = useAppStore((state) => state.profile);
  const ttsEnabled = useAppStore((state) => state.ttsEnabled);
  const createOrUpdateProfile = useAppStore((state) => state.createOrUpdateProfile);

  const initialAge = profile?.age ?? 10;
  const [age, setAge] = useState<number>(initialAge);
  const [ageInputText, setAgeInputText] = useState<string>(String(initialAge));
  const [selectedZone, setSelectedZone] = useState<AgeZone>(
    profile?.activeZone ?? resolveZoneFromAge(initialAge),
  );
  const [displayName, setDisplayName] = useState<string>(
    profile?.displayName ?? session?.displayName ?? session?.username ?? 'Pelajar MathQuest',
  );
  const [step, setStep] = useState<'setup' | 'placement'>('setup');
  const [isSaving, setIsSaving] = useState(false);

  const recommendedZone = resolveZoneFromAge(age);
  const effectiveIsCilik = isCilik || selectedZone === 'cilik';
  const effectiveBtnClass = effectiveIsCilik ? 'min-h-[56px] min-w-[56px]' : buttonMinClass;
  const preferDirectStart = age <= 7;

  useEffect(() => {
    if (!ttsEnabled || selectedZone !== 'cilik' || step !== 'setup') return;
    void ttsService.speak(
      'Halo! Pilih usiamu lalu ayo mulai petualangan dari Dunia 1.',
      'cilik',
    );
  }, [selectedZone, step, ttsEnabled]);

  function applyAge(nextRawAge: number) {
    const safeAge = clampAge(nextRawAge);
    setAge(safeAge);
    setAgeInputText(String(safeAge));
    setSelectedZone(resolveZoneFromAge(safeAge));
  }

  function handleAgeInputChange(rawValue: string) {
    setAgeInputText(rawValue);
    const trimmed = rawValue.trim();
    if (trimmed === '') return;

    const parsed = Number(trimmed);
    if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 20) {
      const safeAge = Math.round(parsed);
      setAge(safeAge);
      setSelectedZone(resolveZoneFromAge(safeAge));
    }
  }

  function commitAgeInput(): { committedAge: number; zoneToUse: AgeZone } {
    const trimmed = ageInputText.trim();
    const parsed = trimmed === '' ? NaN : Number(trimmed);
    const committedAge = Number.isFinite(parsed) ? clampAge(parsed) : clampAge(age);

    setAgeInputText(String(committedAge));
    if (committedAge !== age) {
      const nextZone = resolveZoneFromAge(committedAge);
      setAge(committedAge);
      setSelectedZone(nextZone);
      return { committedAge, zoneToUse: nextZone };
    }

    return { committedAge, zoneToUse: selectedZone };
  }

  function buildProfile(zoneToSave: AgeZone, ageToSave: number): UserProfile {
    const nowIso = new Date().toISOString();
    const userId = session?.userId ?? profile?.userId ?? 'local-learner';
    const cleanName = displayName.trim() || 'Pelajar MathQuest';

    return {
      userId,
      displayName: cleanName,
      age: ageToSave,
      activeZone: zoneToSave,
      avatarConfig: profile?.avatarConfig ?? { baseId: 'garuda', accessories: [] },
      totalXp: profile?.totalXp ?? 0,
      level: profile?.level ?? 1,
      coins: profile?.coins ?? 0,
      currentStreak: profile?.currentStreak ?? 0,
      streakFreezes: profile?.streakFreezes ?? 0,
      lastStudyDate: profile?.lastStudyDate ?? null,
      updatedAt: nowIso,
    };
  }

  async function handleStartFromWorldOne() {
    if (isSaving) return;
    const { committedAge, zoneToUse } = commitAgeInput();
    setIsSaving(true);
    try {
      await createOrUpdateProfile(buildProfile(zoneToUse, committedAge));
      onCompleted(1);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleStartPlacement() {
    if (isSaving) return;
    const { committedAge, zoneToUse } = commitAgeInput();
    setIsSaving(true);
    try {
      await createOrUpdateProfile(buildProfile(zoneToUse, committedAge));
      setStep('placement');
    } finally {
      setIsSaving(false);
    }
  }

  function handlePlacementComplete(result: PlacementResult) {
    onCompleted(result.targetWorldNumber);
  }

  if (step === 'placement') {
    return (
      <ZoneProvider zone={selectedZone} className="p-4 sm:p-6">
        <PlacementTestScreen
          age={age}
          onComplete={handlePlacementComplete}
          onCancel={() => setStep('setup')}
        />
      </ZoneProvider>
    );
  }

  const startWorldOneBtn = (
    <button
      key="start-world-1"
      type="button"
      disabled={isSaving}
      onClick={() => void handleStartFromWorldOne()}
      className={`rounded-xl px-5 py-3 font-semibold transition ${effectiveBtnClass} ${
        preferDirectStart
          ? 'bg-mq-primary text-mq-primary-fg shadow-sm'
          : 'border border-mq-border bg-mq-surface text-mq-text hover:border-mq-primary'
      }`}
    >
      Mulai dari Awal (Dunia 1)
    </button>
  );

  const startPlacementBtn = (
    <button
      key="start-placement"
      type="button"
      disabled={isSaving}
      onClick={() => void handleStartPlacement()}
      className={`rounded-xl px-5 py-3 font-semibold transition ${effectiveBtnClass} ${
        !preferDirectStart
          ? 'bg-mq-primary text-mq-primary-fg shadow-sm'
          : 'border border-mq-border bg-mq-surface text-mq-text hover:border-mq-primary'
      }`}
    >
      Ikuti Tes Penempatan (8–12 Soal)
    </button>
  );

  return (
    <main data-zone={selectedZone} className="mx-auto max-w-xl p-4 sm:p-6">
      <section className="flex flex-col gap-5 rounded-mq-card border border-mq-border bg-mq-surface p-6 shadow-sm">
        <header className="space-y-1">
          <span className="inline-block rounded-full bg-mq-surface-2 px-3 py-1 text-xs font-semibold text-mq-primary">
            MathQuest ID
          </span>
          <h1 className="text-2xl font-bold text-mq-text">
            {effectiveIsCilik ? 'Ayo Kenalan Dulu!' : 'Atur Profil Belajarmu'}
          </h1>
          <p className="text-sm text-mq-muted">
            {effectiveIsCilik
              ? 'Pilih usiamu supaya pulau belajarmu pas dan seru.'
              : 'Pilih usia dan zona tampilan untuk menyesuaikan tantangan dari Dunia 1 sampai Dunia 12.'}
          </p>
        </header>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="onboarding-name" className="text-sm font-semibold text-mq-text">
            Nama Panggilan
          </label>
          <input
            id="onboarding-name"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Masukkan namamu"
            className="rounded-xl border border-mq-border bg-mq-surface px-4 py-2.5 text-mq-text"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="onboarding-age" className="text-sm font-semibold text-mq-text">
            Usia (5–20 tahun)
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Kurangi usia"
              onClick={() => applyAge(age - 1)}
              className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 font-bold text-mq-text ${effectiveBtnClass}`}
            >
              -
            </button>
            <input
              id="onboarding-age"
              type="number"
              min={5}
              max={20}
              value={ageInputText}
              onChange={(e) => handleAgeInputChange(e.target.value)}
              onBlur={() => {
                commitAgeInput();
              }}
              className="w-24 rounded-xl border border-mq-border bg-mq-surface px-3 py-2.5 text-center text-lg font-bold text-mq-text"
            />
            <button
              type="button"
              aria-label="Tambah usia"
              onClick={() => applyAge(age + 1)}
              className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 font-bold text-mq-text ${effectiveBtnClass}`}
            >
              +
            </button>
            <span className="text-sm font-medium text-mq-muted">{age} tahun</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-mq-text">Zona Belajar</span>
            <span className="text-xs font-medium text-mq-primary">
              Rekomendasi: {ZONE_LABELS[recommendedZone].name}
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            {ZONES.map((z) => {
              const meta = ZONE_LABELS[z];
              const isSelected = selectedZone === z;
              return (
                <button
                  key={z}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedZone(z)}
                  className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition ${effectiveBtnClass} ${
                    isSelected
                      ? 'border-mq-primary bg-mq-surface-2 text-mq-text'
                      : 'border-mq-border bg-mq-surface text-mq-muted hover:border-mq-primary'
                  }`}
                >
                  <span className="text-sm font-bold text-mq-text">{meta.name}</span>
                  <span className="text-xs text-mq-muted">{meta.range}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-2">
          {preferDirectStart ? (
            <>
              {startWorldOneBtn}
              {startPlacementBtn}
            </>
          ) : (
            <>
              {startPlacementBtn}
              {startWorldOneBtn}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
