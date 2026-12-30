export type CurrencyCode = 'AUD' | 'SGD' | 'JPY';
export type TransactionMode = 'add' | 'sub';
export type HairStyleId = 'bob' | 'twintails' | 'longwavy' | 'spacebuns';
export type AccessoryId = 'bow' | 'crown' | 'star' | 'catears' | 'glasses';
export type HeldMoneyKind = 'coin' | 'bill' | null;

export interface HistoryItem {
  type: TransactionMode;
  amount: number;
  ts: number;
  prevBal: number;
}

export interface BankState {
  balance: number;
  goal: number;
  history: HistoryItem[];
}

export interface AvatarState {
  hairStyle: HairStyleId;
  hairColor: string;
  outfitColor: string;
  accessories: AccessoryId[];
}

export interface AppState {
  activeCurrency: CurrencyCode;
  mode: TransactionMode;
  soundOn: boolean;
  banks: Record<CurrencyCode, BankState>;
  avatar: AvatarState;
}

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  quick: number[];
  defaultGoal: number;
  decimals: number;
  bodyTop: string;
  bodyBot: string;
  stroke: string;
  earInner: string;
  snoutTop: string;
  snoutBot: string;
  slotFill: string;
  blush: string;
  billColors: string[];
}

export const STORAGE_KEY = 'kawaii_piggy_pwa_v1';

export const CURRENCY_ORDER: CurrencyCode[] = ['AUD', 'SGD', 'JPY'];

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  AUD: {
    code: 'AUD',
    symbol: '$',
    label: 'AUD ($)',
    quick: [1, 5, 10, 20],
    defaultGoal: 100,
    decimals: 2,
    bodyTop: '#E5F7F1',
    bodyBot: '#B4E3D4',
    stroke: '#7CA89B',
    earInner: '#CBECE1',
    snoutTop: '#F0FCF8',
    snoutBot: '#C5E9DD',
    slotFill: '#6D998C',
    blush: '#F8A9BC',
    billColors: ['#CBEFD9', '#FADCE6', '#FDE9B2', '#D8ECFB'],
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    label: 'SGD (S$)',
    quick: [1, 5, 10, 20],
    defaultGoal: 100,
    decimals: 2,
    bodyTop: '#FFEDF2',
    bodyBot: '#F7C2D0',
    stroke: '#B97D8E',
    earInner: '#FBD2DE',
    snoutTop: '#FFF4F7',
    snoutBot: '#F7CDD9',
    slotFill: '#A66F7E',
    blush: '#F69EB8',
    billColors: ['#FADCE6', '#CBEFD9', '#E6DCFB', '#FDE9B2'],
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    label: 'JPY (¥)',
    quick: [100, 500, 1000, 5000],
    defaultGoal: 10000,
    decimals: 0,
    bodyTop: '#F3EEFF',
    bodyBot: '#C9B5F5',
    stroke: '#8D77B8',
    earInner: '#DDD0FB',
    snoutTop: '#F7F3FF',
    snoutBot: '#D5C3F9',
    slotFill: '#7C66A6',
    blush: '#F4A2C2',
    billColors: ['#D7F0C9', '#FAD6E4', '#E5DCFA', '#FDE9B2'],
  },
};

export const HAIR_STYLES: { id: HairStyleId; label: string }[] = [
  { id: 'bob', label: 'Bob' },
  { id: 'twintails', label: 'Twin Tails' },
  { id: 'longwavy', label: 'Long Wavy' },
  { id: 'spacebuns', label: 'Space Buns' },
];

export const HAIR_COLORS: { id: string; name: string }[] = [
  { id: '#6B483E', name: 'Cocoa' },
  { id: '#9C6A50', name: 'Chestnut' },
  { id: '#DFB168', name: 'Honey' },
  { id: '#F09BB8', name: 'Sakura Pink' },
  { id: '#B69CF6', name: 'Lavender' },
  { id: '#78CFAF', name: 'Mint' },
  { id: '#86C1F5', name: 'Sky Blue' },
  { id: '#F7AD89', name: 'Peach' },
];

export const OUTFIT_COLORS: { id: string; name: string }[] = [
  { id: '#F7A9C4', name: 'Pink' },
  { id: '#89D8BA', name: 'Mint' },
  { id: '#BDA5F7', name: 'Lavender' },
  { id: '#FCE08A', name: 'Butter' },
  { id: '#96CCF8', name: 'Sky' },
  { id: '#FBB99A', name: 'Peach' },
  { id: '#F593A2', name: 'Coral' },
  { id: '#DA96C4', name: 'Berry' },
];

export const ACCESSORIES: { id: AccessoryId; label: string }[] = [
  { id: 'bow', label: '🎀 Bow' },
  { id: 'crown', label: '👑 Crown' },
  { id: 'star', label: '⭐ Star Clip' },
  { id: 'catears', label: '🐱 Cat Ears' },
  { id: 'glasses', label: '👓 Glasses' },
];

export function createDefaultState(): AppState {
  return {
    activeCurrency: 'JPY',
    mode: 'add',
    soundOn: true,
    banks: {
      AUD: { balance: 0, goal: 100, history: [] },
      SGD: { balance: 0, goal: 100, history: [] },
      JPY: { balance: 0, goal: 10000, history: [] },
    },
    avatar: {
      hairStyle: 'twintails',
      hairColor: '#6B483E',
      outfitColor: '#F7A9C4',
      accessories: ['bow'],
    },
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const def = createDefaultState();
    const activeCurrency: CurrencyCode =
      parsed.activeCurrency && parsed.activeCurrency in CURRENCIES
        ? parsed.activeCurrency
        : def.activeCurrency;
    const mode: TransactionMode =
      parsed.mode === 'add' || parsed.mode === 'sub' ? parsed.mode : def.mode;
    return {
      ...def,
      ...parsed,
      activeCurrency,
      mode,
      soundOn: typeof parsed.soundOn === 'boolean' ? parsed.soundOn : def.soundOn,
      banks: {
        AUD: { ...def.banks.AUD, ...(parsed.banks?.AUD ?? {}) },
        SGD: { ...def.banks.SGD, ...(parsed.banks?.SGD ?? {}) },
        JPY: { ...def.banks.JPY, ...(parsed.banks?.JPY ?? {}) },
      },
      avatar: {
        ...def.avatar,
        ...(parsed.avatar ?? {}),
        accessories: Array.isArray(parsed.avatar?.accessories)
          ? parsed.avatar.accessories
          : def.avatar.accessories,
      },
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function fmtMoney(cur: CurrencyCode, val: number): string {
  const cfg = CURRENCIES[cur];
  const safe = Number.isFinite(val) ? Math.max(0, val) : 0;
  if (cfg.decimals === 0) {
    return cfg.symbol + Math.round(safe).toLocaleString('en-US');
  }
  const isWhole = Math.abs(safe - Math.round(safe)) < 0.005;
  return (
    cfg.symbol +
    safe.toLocaleString('en-US', {
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}

export function fmtAgo(ts: number): string {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function seeded(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
