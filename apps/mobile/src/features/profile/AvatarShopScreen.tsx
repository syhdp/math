import { useEffect, useRef, useState } from 'react';
import type { ActivityEvent, UserProfile } from '@mathquest/shared';
import { localStore } from '../../storage/localStore';
import { useAppStore } from '../../store/useAppStore';
import { useZone } from '../../theme/ZoneProvider';
import { AvatarEvolutionSvg } from './ProfileHubScreen';
import { SHOP_ITEMS, type ShopItem } from './avatarCatalog';

export interface AvatarShopScreenProps {
  onBack: () => void;
}

function createShopEventId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `shop-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Coins-only Avatar & Streak Freeze Shop.
 * Never uses real money or gameplay-power buffs; persists purchases atomically
 * via `createOrUpdateProfile` and records a `shop_purchase` `ActivityEvent`.
 */
export function AvatarShopScreen({ onBack }: AvatarShopScreenProps) {
  const { zone, buttonMinClass } = useZone();
  const profile = useAppStore((state) => state.profile);

  const [ownedByUser, setOwnedByUser] = useState<Record<string, Set<string>>>({});
  const [activeActionId, setActiveActionId] = useState<string | null>(null);
  const mutatingRef = useRef(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isMutating = activeActionId !== null;

  const userId = profile?.userId ?? '';

  useEffect(() => {
    if (!userId) return;
    let active = true;

    void localStore
      .getActivityEvents(userId)
      .then((events) => {
        if (!active) return;
        const purchasedIds = new Set<string>();
        for (const event of events) {
          if (event.type === 'shop_purchase' && typeof event.payload?.itemId === 'string') {
            purchasedIds.add(event.payload.itemId);
          }
        }
        setOwnedByUser((prev) => {
          const existing = prev[userId] ?? new Set<string>();
          const merged = new Set([...existing, ...purchasedIds]);
          return { ...prev, [userId]: merged };
        });
      })
      .catch(() => {
        // Non-fatal: equipped accessories on profile remain recognized as owned
      });

    return () => {
      active = false;
    };
  }, [userId]);

  if (!profile) {
    return (
      <main className="mx-auto max-w-3xl p-4 sm:p-6">
        <section className="rounded-mq-card border border-mq-border bg-mq-surface p-6 text-center shadow-sm">
          <p className="text-sm text-mq-muted">Masuk ke profil terlebih dahulu untuk membuka toko.</p>
          <button
            type="button"
            onClick={onBack}
            className={`mt-4 rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-semibold text-mq-text ${buttonMinClass}`}
          >
            Kembali
          </button>
        </section>
      </main>
    );
  }

  const equippedSet = new Set(profile.avatarConfig.accessories);
  const ownedSet = new Set([
    ...(ownedByUser[profile.userId] ?? []),
    ...profile.avatarConfig.accessories,
  ]);

  async function handleBuyItem(item: ShopItem) {
    if (mutatingRef.current || activeActionId !== null) return;

    const latestProfile = useAppStore.getState().profile;
    if (!latestProfile) return;

    const latestEquipped = new Set(latestProfile.avatarConfig.accessories);
    const latestOwned = new Set([
      ...(ownedByUser[latestProfile.userId] ?? []),
      ...latestProfile.avatarConfig.accessories,
    ]);

    if (latestProfile.coins < item.priceCoins) return;
    if (item.kind === 'accessory' && latestOwned.has(item.id)) return;

    mutatingRef.current = true;
    setActiveActionId(item.id);
    setErrorMessage(null);
    setFeedback(null);

    try {
      const nowIso = new Date().toISOString();
      const nextCoins = latestProfile.coins - item.priceCoins;
      const updatedProfile: UserProfile =
        item.kind === 'consumable'
          ? {
              ...latestProfile,
              coins: nextCoins,
              streakFreezes: latestProfile.streakFreezes + 1,
              updatedAt: nowIso,
            }
          : {
              ...latestProfile,
              coins: nextCoins,
              avatarConfig: {
                ...latestProfile.avatarConfig,
                accessories: latestEquipped.has(item.id)
                  ? latestProfile.avatarConfig.accessories
                  : [...latestProfile.avatarConfig.accessories, item.id],
              },
              updatedAt: nowIso,
            };

      const purchaseEvent: ActivityEvent = {
        eventId: createShopEventId(),
        userId: latestProfile.userId,
        type: 'shop_purchase',
        coinsEarned: -item.priceCoins,
        payload: {
          itemId: item.id,
          kind: item.kind,
          priceCoins: item.priceCoins,
        },
        timestamp: nowIso,
        synced: false,
      };

      await localStore.appendActivityEvent(purchaseEvent);
      await useAppStore.getState().createOrUpdateProfile(updatedProfile);

      if (item.kind === 'accessory') {
        setOwnedByUser((prev) => {
          const nextUserOwned = new Set(prev[latestProfile.userId] ?? []);
          nextUserOwned.add(item.id);
          return { ...prev, [latestProfile.userId]: nextUserOwned };
        });
        setFeedback(`${item.name} berhasil dibeli dan langsung dipasang!`);
      } else {
        setFeedback('Streak Freeze berhasil dibeli! Rentetan belajarmu makin aman.');
      }
    } catch {
      setErrorMessage('Gagal menyimpan pembelian. Silakan coba lagi.');
    } finally {
      mutatingRef.current = false;
      setActiveActionId(null);
    }
  }

  async function handleToggleAccessory(item: ShopItem) {
    if (mutatingRef.current || activeActionId !== null || item.kind !== 'accessory') return;

    const latestProfile = useAppStore.getState().profile;
    if (!latestProfile) return;

    mutatingRef.current = true;
    setActiveActionId(item.id);
    setErrorMessage(null);
    setFeedback(null);

    try {
      const nowIso = new Date().toISOString();
      const isCurrentlyEquipped = latestProfile.avatarConfig.accessories.includes(item.id);
      const nextAccessories = isCurrentlyEquipped
        ? latestProfile.avatarConfig.accessories.filter((id) => id !== item.id)
        : [...latestProfile.avatarConfig.accessories, item.id];

      const updatedProfile: UserProfile = {
        ...latestProfile,
        avatarConfig: {
          ...latestProfile.avatarConfig,
          accessories: nextAccessories,
        },
        updatedAt: nowIso,
      };

      await useAppStore.getState().createOrUpdateProfile(updatedProfile);
      setOwnedByUser((prev) => {
        const nextUserOwned = new Set(prev[latestProfile.userId] ?? []);
        nextUserOwned.add(item.id);
        return { ...prev, [latestProfile.userId]: nextUserOwned };
      });
      setFeedback(
        isCurrentlyEquipped
          ? `${item.name} dilepas dari avatar.`
          : `${item.name} dipasang ke avatar!`,
      );
    } catch {
      setErrorMessage('Gagal memperbarui tampilan avatar.');
    } finally {
      mutatingRef.current = false;
      setActiveActionId(null);
    }
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-mq-card border border-mq-border bg-mq-surface p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className={`rounded-xl border border-mq-border bg-mq-surface-2 px-4 py-2 text-sm font-semibold text-mq-text hover:border-mq-primary ${buttonMinClass}`}
          >
            Kembali
          </button>
          <div>
            <h1 className="text-xl font-bold text-mq-text">Toko Avatar &amp; Pelindung</h1>
            <p className="text-xs text-mq-muted">
              {zone === 'cilik'
                ? 'Pakai koin bintangmu untuk menghias avatar!'
                : 'Semua item dibeli hanya dengan Koin belajar — tanpa uang nyata.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-mq-surface-2 px-3.5 py-1.5 text-sm font-bold text-mq-gold">
            {profile.coins} Koin
          </span>
          <span className="rounded-full bg-mq-surface-2 px-3.5 py-1.5 text-xs font-semibold text-mq-accent">
            Streak Freeze: {profile.streakFreezes}
          </span>
        </div>
      </header>

      <section className="flex flex-col items-center gap-4 rounded-mq-card border border-mq-border bg-mq-surface p-5 shadow-sm sm:flex-row">
        <AvatarEvolutionSvg
          level={profile.level}
          accessories={profile.avatarConfig.accessories}
          displayName={profile.displayName}
          size={112}
        />
        <div className="space-y-1 text-center sm:text-left">
          <h2 className="text-base font-bold text-mq-text">Pratinjau Avatarmu</h2>
          <p className="text-xs text-mq-muted">
            Aksesori bersifat kosmetik murni dan dapat dipasang atau dilepas kapan saja tanpa biaya ulang.
          </p>
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-400 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {errorMessage}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-mq-accent bg-mq-surface-2 px-4 py-3 text-sm font-medium text-mq-text"
        >
          {feedback}
        </div>
      )}

      <section aria-label="Daftar item toko" className="grid gap-3 sm:grid-cols-2">
        {SHOP_ITEMS.map((item) => {
          const isAccessory = item.kind === 'accessory';
          const isOwned = isAccessory && ownedSet.has(item.id);
          const isEquipped = isAccessory && equippedSet.has(item.id);
          const canAfford = profile.coins >= item.priceCoins;

          return (
            <article
              key={item.id}
              data-testid={`shop-item-${item.id}`}
              className="flex flex-col justify-between gap-3 rounded-mq-card border border-mq-border bg-mq-surface p-4 shadow-sm"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-mq-text">{item.name}</h3>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold text-mq-text"
                    style={{ backgroundColor: `${item.accentColor}26` }}
                  >
                    {item.kind === 'consumable' ? `Dimiliki: ${profile.streakFreezes}` : isEquipped ? 'Terpasang' : isOwned ? 'Dimiliki' : `${item.priceCoins} Koin`}
                  </span>
                </div>
                <p className="text-xs text-mq-muted">{item.description}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-sm font-bold text-mq-gold">{item.priceCoins} Koin</span>

                {isOwned ? (
                  <button
                    type="button"
                    disabled={isMutating}
                    aria-pressed={isEquipped}
                    onClick={() => void handleToggleAccessory(item)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition ${buttonMinClass} ${
                      isMutating ? 'cursor-not-allowed opacity-60 ' : ''
                    }${
                      isEquipped
                        ? 'border border-mq-border bg-mq-surface-2 text-mq-text hover:border-mq-primary'
                        : 'bg-mq-primary text-mq-primary-fg hover:opacity-95'
                    }`}
                  >
                    {isEquipped ? 'Lepas' : 'Pakai'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isMutating || !canAfford}
                    onClick={() => void handleBuyItem(item)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition ${buttonMinClass} ${
                      !isMutating && canAfford
                        ? 'bg-mq-primary text-mq-primary-fg hover:opacity-95'
                        : 'cursor-not-allowed border border-mq-border bg-mq-surface-2 text-mq-muted opacity-60'
                    }`}
                  >
                    {canAfford ? `Beli (${item.priceCoins} Koin)` : `Beli • Koin Kurang`}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}
