import { useEffect, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Gamepad2, Loader2, Map as MapIcon, Settings, User } from 'lucide-react';
import { ArenaHubScreen } from './features/arena/ArenaHubScreen';
import { LearningSessionShell, type LearningMode } from './features/learn/LearningSessionShell';
import { ChapterDetailScreen } from './features/map/ChapterDetailScreen';
import { DailyReviewBanner } from './features/map/DailyReviewBanner';
import { WorldMapScreen } from './features/map/WorldMapScreen';
import { ZONE_LABELS } from './features/map/progressionRules';
import { OnboardingFlow } from './features/onboarding/OnboardingFlow';
import { PlacementTestScreen } from './features/onboarding/PlacementTestScreen';
import { AvatarShopScreen } from './features/profile/AvatarShopScreen';
import { ProfileHubScreen } from './features/profile/ProfileHubScreen';
import { SettingsScreen } from './features/profile/SettingsScreen';
import { StartupGateScreen } from './gate/StartupGateScreen';
import { useAppStore } from './store/useAppStore';
import { ZoneProvider, useZone } from './theme/ZoneProvider';

export interface AppProps {
  appVersionCode?: number;
}

type RootTab = 'peta' | 'arena' | 'profil' | 'pengaturan';

interface ActiveSessionState {
  topicId: string;
  mode: LearningMode;
  chapterId?: string;
}

const NAV_ITEMS: ReadonlyArray<{ id: RootTab; label: string }> = [
  { id: 'peta', label: 'Peta' },
  { id: 'arena', label: 'Arena' },
  { id: 'profil', label: 'Profil' },
  { id: 'pengaturan', label: 'Pengaturan' },
];

function renderNavIcon(tab: RootTab) {
  switch (tab) {
    case 'peta':
      return <MapIcon className="h-4 w-4" aria-hidden="true" />;
    case 'arena':
      return <Gamepad2 className="h-4 w-4" aria-hidden="true" />;
    case 'profil':
      return <User className="h-4 w-4" aria-hidden="true" />;
    case 'pengaturan':
      return <Settings className="h-4 w-4" aria-hidden="true" />;
  }
}

interface AppShellContentProps {
  appVersionCode: number | null;
}

function AppShellContent({ appVersionCode }: AppShellContentProps) {
  const { zone, isCilik, buttonMinClass } = useZone();
  const session = useAppStore((state) => state.session);
  const profile = useAppStore((state) => state.profile);

  const [activeTab, setActiveTab] = useState<RootTab>('peta');
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSessionState | null>(null);
  const [showPlacement, setShowPlacement] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [isCompletingOnboarding, setIsCompletingOnboarding] = useState(
    () => session !== null && profile === null,
  );

  useEffect(() => {
    if (!session) {
      setIsCompletingOnboarding(false);
      return;
    }
    if (profile === null) {
      setIsCompletingOnboarding(true);
    }
  }, [session, profile]);

  function resetNavigation() {
    setActiveTab('peta');
    setActiveChapterId(null);
    setActiveSession(null);
    setShowPlacement(false);
    setShowShop(false);
  }

  if (!session) {
    if (appVersionCode === null) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-mq-bg pt-safe pb-safe">
          <div className="flex w-full justify-center p-6">
            <section className="flex w-full max-w-sm flex-col items-center gap-3 rounded-mq-card border border-mq-border bg-mq-surface p-6 text-center shadow-sm">
              <Loader2 className="h-8 w-8 animate-spin text-mq-primary" aria-hidden="true" />
              <h1 className="text-lg font-bold text-mq-text">MathQuest ID</h1>
              <p className="text-sm text-mq-muted">Memeriksa versi aplikasi...</p>
            </section>
          </div>
        </main>
      );
    }

    return (
      <StartupGateScreen
        appVersionCode={appVersionCode}
        onAuthenticated={(authSession) => {
          resetNavigation();
          if (useAppStore.getState().session?.userId !== authSession.userId) {
            void useAppStore.getState().loadUserData(authSession);
          }
        }}
      />
    );
  }

  if (!profile || isCompletingOnboarding) {
    return (
      <div className="min-h-screen bg-mq-bg pt-safe pb-safe">
        <OnboardingFlow
          onCompleted={() => {
            setIsCompletingOnboarding(false);
            resetNavigation();
          }}
        />
      </div>
    );
  }

  if (activeSession) {
    return (
      <div className="min-h-screen bg-mq-bg pt-safe pb-safe">
        <LearningSessionShell
          topicId={activeSession.topicId}
          mode={activeSession.mode}
          chapterId={activeSession.chapterId}
          onExit={() => setActiveSession(null)}
        />
      </div>
    );
  }

  if (showPlacement) {
    return (
      <div className="min-h-screen bg-mq-bg pt-safe pb-safe">
        <PlacementTestScreen
          age={profile.age}
          onComplete={() => setShowPlacement(false)}
          onCancel={() => setShowPlacement(false)}
        />
      </div>
    );
  }

  if (showShop) {
    return (
      <div className="min-h-screen bg-mq-bg pt-safe pb-safe">
        <AvatarShopScreen onBack={() => setShowShop(false)} />
      </div>
    );
  }

  const isMaster = zone === 'master';

  return (
    <div className="flex min-h-screen flex-col bg-mq-bg text-mq-text">
      <header
        data-testid="app-top-header"
        className="sticky top-0 z-20 border-b border-mq-border bg-mq-surface/95 pt-safe backdrop-blur"
      >
        <div
          className={`mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 ${
            isMaster ? 'py-2' : 'py-3'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className={`font-extrabold text-mq-text ${isMaster ? 'text-base' : 'text-lg'}`}>
              MathQuest ID
            </span>
            <span className="rounded-full bg-mq-surface-2 px-2.5 py-0.5 text-[11px] font-semibold text-mq-primary">
              {ZONE_LABELS[zone].name}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="rounded-lg bg-mq-surface-2 px-2.5 py-1 text-mq-text">
              Lv. {profile.level}
            </span>
            <span className="rounded-lg bg-mq-surface-2 px-2.5 py-1 text-mq-primary">
              {profile.totalXp} XP
            </span>
            <span className="rounded-lg bg-mq-surface-2 px-2.5 py-1 text-mq-gold">
              {profile.coins} Koin
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 pb-24">
        {activeTab === 'peta' &&
          (activeChapterId ? (
            <ChapterDetailScreen
              chapterId={activeChapterId}
              onBack={() => setActiveChapterId(null)}
              onOpenSession={(topicId, mode, chapterId) =>
                setActiveSession({ topicId, mode, chapterId })
              }
            />
          ) : (
            <>
              <div className="mx-auto max-w-4xl px-4 pt-4 sm:px-6">
                <DailyReviewBanner
                  onStartReview={(topicId, chapterId) =>
                    setActiveSession({ topicId, mode: 'practice', chapterId })
                  }
                />
              </div>
              <WorldMapScreen
                onSelectChapter={(chapterId) => setActiveChapterId(chapterId)}
                onOpenSession={(topicId, mode, chapterId) =>
                  setActiveSession({ topicId, mode, chapterId })
                }
                onStartPlacement={() => setShowPlacement(true)}
              />
            </>
          ))}

        {activeTab === 'arena' && <ArenaHubScreen />}

        {activeTab === 'profil' && <ProfileHubScreen onOpenShop={() => setShowShop(true)} />}

        {activeTab === 'pengaturan' && <SettingsScreen onSwitchedAccount={resetNavigation} />}
      </div>

      <nav
        aria-label="Navigasi Utama"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-mq-border bg-mq-surface/95 pb-safe backdrop-blur"
      >
        <div
          className={`mx-auto grid max-w-4xl grid-cols-4 gap-1.5 ${
            isMaster ? 'px-2 py-1.5' : 'px-3 py-2'
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'peta') {
                    setActiveChapterId(null);
                  }
                }}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl font-bold transition ${buttonMinClass} ${
                  isCilik ? 'text-sm' : isMaster ? 'px-2 py-1 text-xs' : 'px-2 py-1.5 text-xs'
                } ${
                  isActive
                    ? 'bg-mq-primary text-mq-primary-fg shadow-sm'
                    : 'bg-mq-surface-2/60 text-mq-muted hover:text-mq-text'
                }`}
              >
                {renderNavIcon(item.id)}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function getEnvFallbackVersionCode(): number {
  const parsed = Number(import.meta.env.VITE_APP_VERSION_CODE ?? 1);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * Root MathQuest ID mobile shell wiring StartupGate -> Onboarding -> 4-tab
 * adaptive navigation (`Peta`, `Arena`, `Profil`, `Pengaturan`) and modal flows.
 */
export function App({ appVersionCode }: AppProps) {
  const zone = useAppStore((state) => state.profile?.activeZone ?? 'petualang');
  const envFallbackVersionCode = getEnvFallbackVersionCode();

  const [resolvedVersionCode, setResolvedVersionCode] = useState<number | null>(() => {
    if (appVersionCode !== undefined) {
      return appVersionCode;
    }
    if (!Capacitor.isNativePlatform()) {
      return envFallbackVersionCode;
    }
    return null;
  });

  useEffect(() => {
    if (appVersionCode !== undefined) {
      setResolvedVersionCode(appVersionCode);
      return;
    }
    if (!Capacitor.isNativePlatform()) {
      setResolvedVersionCode(envFallbackVersionCode);
      return;
    }

    let cancelled = false;
    void CapacitorApp.getInfo()
      .then((info) => {
        if (cancelled) return;
        const parsed = Number(info.build);
        setResolvedVersionCode(
          Number.isFinite(parsed) && parsed > 0 ? parsed : envFallbackVersionCode,
        );
      })
      .catch(() => {
        if (cancelled) return;
        setResolvedVersionCode(envFallbackVersionCode);
      });

    return () => {
      cancelled = true;
    };
  }, [appVersionCode, envFallbackVersionCode]);

  return (
    <ZoneProvider zone={zone}>
      <AppShellContent appVersionCode={resolvedVersionCode} />
    </ZoneProvider>
  );
}

export default App;
