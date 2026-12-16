import { TOPICS } from '@mathquest/curriculum';
import { getRankTitle, xpForNextLevel } from '@mathquest/shared';
import { useAppStore } from '../../store/useAppStore';
import { useZone } from '../../theme/ZoneProvider';
import { isTopicCleared } from '../map/progressionRules';
import { getAvatarTier, getShopItemById } from './avatarCatalog';

export interface ProfileHubScreenProps {
  onOpenShop: () => void;
}

export interface AvatarEvolutionSvgProps {
  level: number;
  accessories: readonly string[];
  displayName?: string;
  size?: number;
}

/**
 * Evolving SVG avatar tied to `getAvatarTier(level)` and equipped cosmetic accessories.
 */
export function AvatarEvolutionSvg({
  level,
  accessories,
  displayName = 'Avatar Pelajar',
  size = 132,
}: AvatarEvolutionSvgProps) {
  const tierInfo = getAvatarTier(level);
  const equipped = new Set(accessories);

  return (
    <svg
      data-testid="avatar-svg"
      width={size}
      height={size}
      viewBox="0 0 140 140"
      role="img"
      aria-label={`Avatar ${displayName} Tahap ${tierInfo.tier}`}
      className="shrink-0"
    >
      <defs>
        <radialGradient id={`mq-avatar-glow-${tierInfo.tier}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={tierInfo.auraColor} stopOpacity="0.45" />
          <stop offset="100%" stopColor={tierInfo.auraColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Base evolution aura scaled by tier */}
      <circle
        cx="70"
        cy="70"
        r={48 + tierInfo.tier * 3}
        fill={`url(#mq-avatar-glow-${tierInfo.tier})`}
      />

      {/* Equipped: Aura Galaksi Siber */}
      {equipped.has('aura-cyber-cyan') && (
        <g>
          <circle
            cx="70"
            cy="70"
            r="60"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2.5"
            strokeDasharray="8 5"
          />
          <circle cx="20" cy="36" r="3.5" fill="#22d3ee" />
          <circle cx="122" cy="102" r="3.5" fill="#22d3ee" />
        </g>
      )}

      {/* Equipped: Bingkai Emas Nusantara */}
      {equipped.has('frame-batik-gold') ? (
        <rect
          x="12"
          y="12"
          width="116"
          height="116"
          rx="26"
          fill="none"
          stroke="#eab308"
          strokeWidth="4"
        />
      ) : (
        <circle
          cx="70"
          cy="70"
          r="52"
          fill="none"
          stroke={tierInfo.auraColor}
          strokeWidth={1.5 + tierInfo.tier * 0.5}
          strokeOpacity="0.65"
        />
      )}

      {/* Evolution wings/crests for tier >= 3 and tier >= 5 */}
      {tierInfo.tier >= 3 && (
        <path
          d="M28 74 L16 62 L24 84 Z M112 74 L124 62 L116 84 Z"
          fill={tierInfo.auraColor}
          opacity="0.85"
        />
      )}
      {tierInfo.tier >= 5 && (
        <polygon
          points="70,12 75,24 88,24 77,31 81,43 70,36 59,43 63,31 52,24 65,24"
          fill="#f59e0b"
          opacity="0.9"
        />
      )}

      {/* Avatar body & head */}
      <path
        d="M42 114 C42 93, 98 93, 98 114 Z"
        fill={tierInfo.auraColor}
      />
      <circle
        cx="70"
        cy="66"
        r="26"
        fill="#fde68a"
        stroke={tierInfo.auraColor}
        strokeWidth="3"
      />

      {/* Eyes & smile */}
      <circle cx="61" cy="64" r="3" fill="#0f172a" />
      <circle cx="79" cy="64" r="3" fill="#0f172a" />
      <path
        d="M62 74 Q70 81 78 74"
        fill="none"
        stroke="#0f172a"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Tier 2+ collar emblem */}
      {tierInfo.tier >= 2 && (
        <polygon points="70,96 76,105 70,112 64,105" fill="#ffffff" opacity="0.9" />
      )}

      {/* Equipped: Kacamata Cendekia */}
      {equipped.has('glasses-nexus') && (
        <g stroke="#06b6d4" strokeWidth="2.5" fill="rgba(6,182,212,0.18)">
          <rect x="52" y="57" width="15" height="11" rx="3" />
          <rect x="73" y="57" width="15" height="11" rx="3" />
          <line x1="67" y1="62" x2="73" y2="62" />
        </g>
      )}

      {/* Equipped: Mahkota Bintang */}
      {equipped.has('crown-nusantara') && (
        <polygon
          points="50,43 56,28 70,38 84,28 90,43"
          fill="#f59e0b"
          stroke="#b45309"
          strokeWidth="2"
        />
      )}

      {/* Equipped: Burung Hantu Penjaga */}
      {equipped.has('companion-owl') && (
        <g transform="translate(96, 84)">
          <ellipse cx="14" cy="16" rx="11" ry="13" fill="#a855f7" />
          <circle cx="10" cy="12" r="3.2" fill="#ffffff" />
          <circle cx="18" cy="12" r="3.2" fill="#ffffff" />
          <circle cx="10" cy="12" r="1.4" fill="#0f172a" />
          <circle cx="18" cy="12" r="1.4" fill="#0f172a" />
          <polygon points="14,14 11.5,18 16.5,18" fill="#facc15" />
        </g>
      )}
    </svg>
  );
}

const HUB_COPY = {
  cilik: {
    heading: 'Profil Jagoanku',
    subtitle: 'Lihat avatar keren, koin bintang, dan rentetan belajarmu!',
    shopCta: 'Buka Toko Avatar',
  },
  petualang: {
    heading: 'Markas Petualang',
    subtitle: 'Pantau evolusi avatar, peringkat RPG, dan koleksi perlengkapanmu.',
    shopCta: 'Buka Toko Avatar & Streak',
  },
  master: {
    heading: 'Profil & Statistik RPG',
    subtitle: 'Ringkasan progres level, XP kumulatif, penguasaan topik, dan kosmetik.',
    shopCta: 'Buka Toko Avatar & Streak',
  },
} as const;

/**
 * RPG Progression Hub displaying evolving SVG avatar, level, XP bar toward `xpForNextLevel`,
 * rank title, coins, daily streak, streak freezes, and mastered topic count.
 */
export function ProfileHubScreen({ onOpenShop }: ProfileHubScreenProps) {
  const { zone, buttonMinClass } = useZone();
  const profile = useAppStore((state) => state.profile);
  const progressMap = useAppStore((state) => state.progressMap);

  if (!profile) {
    return (
      <main className="mx-auto max-w-3xl p-4 sm:p-6">
        <section className="rounded-mq-card border border-mq-border bg-mq-surface p-6 text-center shadow-sm">
          <p className="text-sm text-mq-muted">Profil belajar belum tersedia.</p>
        </section>
      </main>
    );
  }

  const copy = HUB_COPY[zone];
  const rankTitle = getRankTitle(profile.level);
  const tierInfo = getAvatarTier(profile.level);
  const nextLevelXp = xpForNextLevel(profile.level);
  const prevLevelXp = profile.level <= 1 ? 0 : xpForNextLevel(profile.level - 1);
  const xpSpan = Math.max(1, nextLevelXp - prevLevelXp);
  const xpPercent = Math.max(
    0,
    Math.min(100, Math.round(((profile.totalXp - prevLevelXp) / xpSpan) * 100)),
  );

  const masteredCount = Object.values(progressMap).filter((item) =>
    isTopicCleared(item),
  ).length;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 p-4 sm:p-6">
      <section className="flex flex-col gap-5 rounded-mq-card border border-mq-border bg-mq-surface p-6 shadow-sm">
        <header className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-mq-primary">
            {copy.heading}
          </span>
          <h1 className="text-2xl font-bold text-mq-text">{profile.displayName}</h1>
          <p className="text-sm text-mq-muted">{copy.subtitle}</p>
        </header>

        <div className="flex flex-col items-center gap-5 rounded-2xl border border-mq-border bg-mq-surface-2 p-5 sm:flex-row">
          <AvatarEvolutionSvg
            level={profile.level}
            accessories={profile.avatarConfig.accessories}
            displayName={profile.displayName}
          />

          <div className="flex w-full flex-1 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-mq-primary px-3 py-1 text-xs font-bold text-mq-primary-fg">
                Level {profile.level}
              </span>
              <span className="rounded-full border border-mq-border bg-mq-surface px-3 py-1 text-xs font-semibold text-mq-text">
                {rankTitle}
              </span>
              <span className="rounded-full bg-mq-surface px-3 py-1 text-xs font-medium text-mq-muted">
                Evolusi Tahap {tierInfo.tier}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-mq-text">
                <span>Progres XP</span>
                <span>
                  {profile.totalXp} / {nextLevelXp} XP
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Progres XP menuju level berikutnya"
                aria-valuenow={profile.totalXp}
                aria-valuemin={prevLevelXp}
                aria-valuemax={nextLevelXp}
                className="h-3 w-full overflow-hidden rounded-full border border-mq-border bg-mq-surface"
              >
                <div
                  className="h-full rounded-full bg-mq-primary transition-all"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
              <p className="text-xs text-mq-muted">
                Butuh {Math.max(0, nextLevelXp - profile.totalXp)} XP lagi untuk Level{' '}
                {profile.level + 1}.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-mq-border bg-mq-surface-2 p-3.5">
            <p className="text-xs text-mq-muted">Koin Belajar</p>
            <p className="mt-1 text-lg font-bold text-mq-gold">{profile.coins} Koin</p>
          </div>
          <div className="rounded-xl border border-mq-border bg-mq-surface-2 p-3.5">
            <p className="text-xs text-mq-muted">Streak Harian</p>
            <p className="mt-1 text-lg font-bold text-mq-text">{profile.currentStreak} Hari</p>
          </div>
          <div className="rounded-xl border border-mq-border bg-mq-surface-2 p-3.5">
            <p className="text-xs text-mq-muted">Streak Freeze</p>
            <p className="mt-1 text-lg font-bold text-mq-accent">
              {profile.streakFreezes} Pelindung
            </p>
          </div>
          <div className="rounded-xl border border-mq-border bg-mq-surface-2 p-3.5">
            <p className="text-xs text-mq-muted">Topik Dikuasai</p>
            <p className="mt-1 text-lg font-bold text-mq-text">
              {masteredCount} / {TOPICS.length}
            </p>
          </div>
        </div>

        {profile.avatarConfig.accessories.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-mq-text">Aksesori Terpasang</h2>
            <div className="flex flex-wrap gap-2">
              {profile.avatarConfig.accessories.map((accId) => {
                const item = getShopItemById(accId);
                return (
                  <span
                    key={accId}
                    className="rounded-full border border-mq-border bg-mq-surface-2 px-3 py-1 text-xs font-medium text-mq-text"
                  >
                    {item ? item.name : accId}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-1">
          <button
            type="button"
            onClick={onOpenShop}
            className={`w-full rounded-xl bg-mq-primary px-5 py-3 text-sm font-bold text-mq-primary-fg shadow-sm transition hover:opacity-95 sm:w-auto ${buttonMinClass}`}
          >
            {copy.shopCta}
          </button>
        </div>
      </section>
    </main>
  );
}
