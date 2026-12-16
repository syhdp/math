export type ShopItemKind = 'consumable' | 'accessory';

export type AccessorySlot = 'hat' | 'glasses' | 'frame' | 'aura' | 'companion';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  priceCoins: number;
  kind: ShopItemKind;
  slot?: AccessorySlot;
  accentColor: string;
}

export interface AvatarTierInfo {
  tier: number;
  title: string;
  auraColor: string;
}

/** Consumable item protecting daily study streaks using earned study coins only. */
export const STREAK_FREEZE_ITEM: ShopItem = {
  id: 'streak-freeze',
  name: 'Streak Freeze',
  description: 'Melindungi rentetan belajar harianmu otomatis jika terlewat 1 hari.',
  priceCoins: 50,
  kind: 'consumable',
  accentColor: '#38bdf8',
};

const COSMETIC_ACCESSORIES: readonly ShopItem[] = [
  {
    id: 'crown-nusantara',
    name: 'Mahkota Bintang',
    description: 'Mahkota emas berkilau sebagai hiasan kepala avatarmu.',
    priceCoins: 80,
    kind: 'accessory',
    slot: 'hat',
    accentColor: '#f59e0b',
  },
  {
    id: 'glasses-nexus',
    name: 'Kacamata Cendekia',
    description: 'Kacamata futuristik untuk tampilan pemikir matematika.',
    priceCoins: 60,
    kind: 'accessory',
    slot: 'glasses',
    accentColor: '#06b6d4',
  },
  {
    id: 'frame-batik-gold',
    name: 'Bingkai Emas Nusantara',
    description: 'Bingkai geometris keemasan di sekeliling potret avatarmu.',
    priceCoins: 100,
    kind: 'accessory',
    slot: 'frame',
    accentColor: '#eab308',
  },
  {
    id: 'aura-cyber-cyan',
    name: 'Aura Galaksi Siber',
    description: 'Cahaya orbit kosmik yang memancar di belakang avatar.',
    priceCoins: 120,
    kind: 'accessory',
    slot: 'aura',
    accentColor: '#22d3ee',
  },
  {
    id: 'companion-owl',
    name: 'Burung Hantu Penjaga',
    description: 'Rekan kecil bijaksana yang menemani petualangan belajarmu.',
    priceCoins: 150,
    kind: 'accessory',
    slot: 'companion',
    accentColor: '#a855f7',
  },
];

/** Complete coins-only shop catalog (zero real-money or pay-to-win items). */
export const SHOP_ITEMS: readonly ShopItem[] = [
  STREAK_FREEZE_ITEM,
  ...COSMETIC_ACCESSORIES,
];

const TIER_RULES: ReadonlyArray<{ minLevel: number; info: AvatarTierInfo }> = [
  {
    minLevel: 100,
    info: { tier: 5, title: 'Grandmaster Kalkulus', auraColor: '#f59e0b' },
  },
  {
    minLevel: 80,
    info: { tier: 4, title: 'Arsitek Geometri', auraColor: '#8b5cf6' },
  },
  {
    minLevel: 50,
    info: { tier: 3, title: 'Kesatria Aljabar', auraColor: '#06b6d4' },
  },
  {
    minLevel: 20,
    info: { tier: 2, title: 'Penjelajah Pola', auraColor: '#10b981' },
  },
  {
    minLevel: 1,
    info: { tier: 1, title: 'Perintis Angka', auraColor: '#4f46e5' },
  },
];

/** Resolve avatar evolution tier, rank title, and aura color from learner `level`. */
export function getAvatarTier(level: number): AvatarTierInfo {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  const matched = TIER_RULES.find((entry) => safeLevel >= entry.minLevel);
  return matched ? matched.info : TIER_RULES[TIER_RULES.length - 1].info;
}

/** Look up a shop catalog item by its identifier. */
export function getShopItemById(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}
