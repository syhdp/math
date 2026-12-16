import { useState } from 'react';
import type { AgeZone } from '@mathquest/shared';
import { useAppStore } from '../../store/useAppStore';
import { useZone } from '../../theme/ZoneProvider';
import { ZONE_LABELS } from '../map/progressionRules';

export interface SettingsScreenProps {
  onSwitchedAccount: () => void;
}

const ZONES: readonly AgeZone[] = ['cilik', 'petualang', 'master'];

const ZONE_DESCRIPTIONS: Readonly<Record<AgeZone, string>> = {
  cilik: 'Tombol ekstra besar, warna cerah ramah anak, dan suara pemandu otomatis.',
  petualang: 'Gaya petualangan RPG dengan misi penjaga bab dan tantangan seimbang.',
  master: 'Tampilan ringkas gelap bergaya strategi untuk fokus tingkat lanjut.',
};

/**
 * Settings screen providing live adaptive zone switching (`cilik` | `petualang` | `master`),
 * Text-to-Speech (TTS) toggle, and account switching ("Keluar / Ganti Akun").
 */
export function SettingsScreen({ onSwitchedAccount }: SettingsScreenProps) {
  const { zone, buttonMinClass } = useZone();
  const session = useAppStore((state) => state.session);
  const profile = useAppStore((state) => state.profile);
  const ttsEnabled = useAppStore((state) => state.ttsEnabled);
  const setZone = useAppStore((state) => state.setZone);
  const setTtsEnabled = useAppStore((state) => state.setTtsEnabled);
  const switchAccount = useAppStore((state) => state.switchAccount);

  const [isUpdatingZone, setIsUpdatingZone] = useState(false);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);

  const activeZone: AgeZone = profile?.activeZone ?? zone;

  async function handleSelectZone(nextZone: AgeZone) {
    if (isUpdatingZone || nextZone === activeZone) return;
    setIsUpdatingZone(true);
    try {
      await setZone(nextZone);
    } finally {
      setIsUpdatingZone(false);
    }
  }

  async function handleSwitchAccount() {
    if (isSwitchingAccount) return;
    setIsSwitchingAccount(true);
    try {
      await switchAccount();
      onSwitchedAccount();
    } finally {
      setIsSwitchingAccount(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 p-4 sm:p-6">
      <section className="flex flex-col gap-5 rounded-mq-card border border-mq-border bg-mq-surface p-6 shadow-sm">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold text-mq-text">Pengaturan</h1>
          <p className="text-sm text-mq-muted">
            Sesuaikan zona tampilan, suara pemandu, atau ganti akun belajar.
          </p>
        </header>

        <div className="flex flex-col gap-2.5">
          <div>
            <h2 className="text-base font-bold text-mq-text">Zona Tampilan Belajar</h2>
            <p className="text-xs text-mq-muted">
              Mengubah zona tidak mengubah XP, Koin, maupun progres belajarmu.
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {ZONES.map((z) => {
              const meta = ZONE_LABELS[z];
              const isSelected = activeZone === z;
              return (
                <button
                  key={z}
                  type="button"
                  disabled={isUpdatingZone}
                  aria-pressed={isSelected}
                  onClick={() => void handleSelectZone(z)}
                  className={`flex flex-col items-start gap-1 rounded-xl border px-4 py-3 text-left transition ${buttonMinClass} ${
                    isSelected
                      ? 'border-mq-primary bg-mq-surface-2 text-mq-text shadow-sm'
                      : 'border-mq-border bg-mq-surface text-mq-muted hover:border-mq-primary'
                  }`}
                >
                  <span className="text-sm font-bold text-mq-text">{meta.name}</span>
                  <span className="text-xs font-medium text-mq-primary">{meta.range}</span>
                  <span className="text-xs text-mq-muted">{ZONE_DESCRIPTIONS[z]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-mq-border bg-mq-surface-2 p-4">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-mq-text">Suara Pemandu (TTS)</h2>
            <p className="text-xs text-mq-muted">
              Bacakan teks panduan dan soal dalam Bahasa Indonesia secara otomatis di Zona Cilik.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={ttsEnabled}
            aria-label="Aktifkan Suara Pemandu TTS"
            onClick={() => setTtsEnabled(!ttsEnabled)}
            className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition ${buttonMinClass} ${
              ttsEnabled
                ? 'bg-mq-primary text-mq-primary-fg'
                : 'border border-mq-border bg-mq-surface text-mq-muted'
            }`}
          >
            {ttsEnabled ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-mq-border bg-mq-surface-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-mq-text">Akun Aktif</h2>
            <p className="text-xs text-mq-muted">
              {profile?.displayName ?? session?.displayName ?? session?.username ?? 'Belum masuk'}
              {session?.username ? ` (@${session.username})` : ''}
            </p>
          </div>

          <button
            type="button"
            disabled={isSwitchingAccount}
            onClick={() => void handleSwitchAccount()}
            className={`shrink-0 rounded-xl border border-red-400 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100 ${buttonMinClass}`}
          >
            Keluar / Ganti Akun
          </button>
        </div>
      </section>
    </main>
  );
}
