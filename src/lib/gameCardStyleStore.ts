'use client';

export type CardBorderStyle = 'solid' | 'glow' | 'gold' | 'dashed';
export type CardCornerStyle = 'sharp' | 'rounded' | 'pill';
export type CardHoverStyle = 'lift' | 'glow' | 'scale';

export interface GameCardStyle {
  enabled: boolean;
  bgFrom: string;
  bgTo: string;
  borderColor: string;
  glowColor: string;
  titleColor: string;
  badgeText: string;
  badgeBg: string;
  badgeTextColor: string;
  borderStyle: CardBorderStyle;
  corners: CardCornerStyle;
  hoverEffect: CardHoverStyle;
}

export const DEFAULT_GAME_CARD_STYLE: GameCardStyle = {
  enabled: false,
  bgFrom: '#12121e',
  bgTo: '#0c0f18',
  borderColor: '#38bdf8',
  glowColor: '#38bdf8',
  titleColor: '#ffffff',
  badgeText: '',
  badgeBg: '#38bdf8',
  badgeTextColor: '#06101c',
  borderStyle: 'glow',
  corners: 'rounded',
  hoverEffect: 'lift',
};

export const GAME_CARD_PRESETS: { name: string; emoji: string; style: GameCardStyle }[] = [
  {
    name: 'Ozean / Versunken',
    emoji: '🌊',
    style: {
      enabled: true,
      bgFrom: '#0a2538',
      bgTo: '#06101c',
      borderColor: '#38bdf8',
      glowColor: '#0ea5e9',
      titleColor: '#e0f2fe',
      badgeText: 'SEASON 2',
      badgeBg: '#38bdf8',
      badgeTextColor: '#04121f',
      borderStyle: 'glow',
      corners: 'rounded',
      hoverEffect: 'lift',
    },
  },
  {
    name: '24K Gold VIP',
    emoji: '👑',
    style: {
      enabled: true,
      bgFrom: '#261a06',
      bgTo: '#0f0c05',
      borderColor: '#fbbf24',
      glowColor: '#f59e0b',
      titleColor: '#fef08a',
      badgeText: 'FEATURED',
      badgeBg: '#fbbf24',
      badgeTextColor: '#000000',
      borderStyle: 'gold',
      corners: 'rounded',
      hoverEffect: 'lift',
    },
  },
  {
    name: 'Cyber Neon',
    emoji: '⚡',
    style: {
      enabled: true,
      bgFrom: '#1a0a2e',
      bgTo: '#070a1c',
      borderColor: '#e879f9',
      glowColor: '#d946ef',
      titleColor: '#f5d0fe',
      badgeText: 'CYBER EDITION',
      badgeBg: '#e879f9',
      badgeTextColor: '#090312',
      borderStyle: 'glow',
      corners: 'sharp',
      hoverEffect: 'scale',
    },
  },
  {
    name: 'Emerald Craft',
    emoji: '⛏️',
    style: {
      enabled: true,
      bgFrom: '#092418',
      bgTo: '#050f0b',
      borderColor: '#4ade80',
      glowColor: '#22c55e',
      titleColor: '#dcfce7',
      badgeText: 'UPDATE LIVE',
      badgeBg: '#4ade80',
      badgeTextColor: '#04140a',
      borderStyle: 'solid',
      corners: 'sharp',
      hoverEffect: 'lift',
    },
  },
  {
    name: 'Crimson Boss',
    emoji: '🔥',
    style: {
      enabled: true,
      bgFrom: '#2e0a12',
      bgTo: '#120509',
      borderColor: '#fb7185',
      glowColor: '#f43f5e',
      titleColor: '#ffe4e6',
      badgeText: 'HOT!',
      badgeBg: '#f43f5e',
      badgeTextColor: '#ffffff',
      borderStyle: 'glow',
      corners: 'rounded',
      hoverEffect: 'scale',
    },
  },
  {
    name: 'Void Nullpunkt',
    emoji: '◉',
    style: {
      enabled: true,
      bgFrom: '#130e3b',
      bgTo: '#06081a',
      borderColor: '#67e8f9',
      glowColor: '#a855f7',
      titleColor: '#ffffff',
      badgeText: 'LIMITED',
      badgeBg: '#a855f7',
      badgeTextColor: '#ffffff',
      borderStyle: 'glow',
      corners: 'pill',
      hoverEffect: 'glow',
    },
  },
  {
    name: 'Schwarzes Loch',
    emoji: '🕳️',
    style: {
      enabled: true,
      bgFrom: '#120814',
      bgTo: '#020206',
      borderColor: '#ff7a18',
      glowColor: '#ff7a18',
      titleColor: '#fff7ed',
      badgeText: 'SINGULARITY',
      badgeBg: '#ff7a18',
      badgeTextColor: '#09040a',
      borderStyle: 'glow',
      corners: 'rounded',
      hoverEffect: 'glow',
    },
  },
];

const SETTINGS_KEY = 'game_card_styles_v1';
const LOCAL_PREFIX = 'mich_game_card_style_';

function normalize(raw: any): GameCardStyle {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_GAME_CARD_STYLE };
  return {
    enabled: Boolean(raw.enabled),
    bgFrom: typeof raw.bgFrom === 'string' && raw.bgFrom ? raw.bgFrom : DEFAULT_GAME_CARD_STYLE.bgFrom,
    bgTo: typeof raw.bgTo === 'string' && raw.bgTo ? raw.bgTo : DEFAULT_GAME_CARD_STYLE.bgTo,
    borderColor: typeof raw.borderColor === 'string' && raw.borderColor ? raw.borderColor : DEFAULT_GAME_CARD_STYLE.borderColor,
    glowColor: typeof raw.glowColor === 'string' && raw.glowColor ? raw.glowColor : DEFAULT_GAME_CARD_STYLE.glowColor,
    titleColor: typeof raw.titleColor === 'string' && raw.titleColor ? raw.titleColor : '#ffffff',
    badgeText: typeof raw.badgeText === 'string' ? raw.badgeText.slice(0, 24) : '',
    badgeBg: typeof raw.badgeBg === 'string' && raw.badgeBg ? raw.badgeBg : '#38bdf8',
    badgeTextColor: typeof raw.badgeTextColor === 'string' && raw.badgeTextColor ? raw.badgeTextColor : '#06101c',
    borderStyle: ['solid', 'glow', 'gold', 'dashed'].includes(raw.borderStyle) ? raw.borderStyle : 'glow',
    corners: ['sharp', 'rounded', 'pill'].includes(raw.corners) ? raw.corners : 'rounded',
    hoverEffect: ['lift', 'glow', 'scale'].includes(raw.hoverEffect) ? raw.hoverEffect : 'lift',
  };
}

export function getLocalGameCardStyle(gameId: string): GameCardStyle {
  if (typeof window === 'undefined' || !gameId) return { ...DEFAULT_GAME_CARD_STYLE };
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${gameId}`);
    if (raw) return normalize(JSON.parse(raw));
  } catch {}
  return { ...DEFAULT_GAME_CARD_STYLE };
}

export function setLocalGameCardStyle(gameId: string, style: GameCardStyle) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(`${LOCAL_PREFIX}${gameId}`, JSON.stringify(normalize(style)));
    window.dispatchEvent(new CustomEvent('mich-card-style-updated', { detail: { gameId } }));
  } catch {}
}

export async function fetchAllGameCardStyles(
  supabase: any
): Promise<Record<string, GameCardStyle>> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const out: Record<string, GameCardStyle> = {};
      for (const [k, v] of Object.entries(data.value as Record<string, any>)) {
        out[k] = normalize(v);
      }
      return out;
    }
  } catch {}
  return {};
}

export async function fetchGameCardStyle(
  supabase: any,
  gameId: string
): Promise<GameCardStyle> {
  if (!gameId) return { ...DEFAULT_GAME_CARD_STYLE };
  const map = await fetchAllGameCardStyles(supabase);
  if (map[gameId]) {
    setLocalGameCardStyle(gameId, map[gameId]);
    return map[gameId];
  }
  return getLocalGameCardStyle(gameId);
}

export async function saveGameCardStyle(
  supabase: any,
  gameId: string,
  style: GameCardStyle
): Promise<boolean> {
  const clean = normalize(style);
  setLocalGameCardStyle(gameId, clean);
  if (!gameId) return false;
  try {
    const existing = await fetchAllGameCardStyles(supabase);
    const next: Record<string, GameCardStyle> = { ...existing, [gameId]: clean };
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export function getCardStyleCss(style: GameCardStyle): {
  className: string;
  inlineStyle: React.CSSProperties;
} {
  const radiusClass =
    style.corners === 'sharp' ? 'rounded-md' : style.corners === 'pill' ? 'rounded-[2rem]' : 'rounded-2xl';
  const hoverClass =
    style.hoverEffect === 'scale'
      ? 'hover:scale-[1.025]'
      : style.hoverEffect === 'glow'
      ? 'hover:brightness-110'
      : 'hover:-translate-y-1.5';

  const borderW = style.borderStyle === 'gold' ? '2px' : '1.5px';
  const borderType = style.borderStyle === 'dashed' ? 'dashed' : 'solid';
  const shadow =
    style.borderStyle === 'glow'
      ? `0 0 26px ${style.glowColor}44, 0 10px 28px rgba(0,0,0,0.45)`
      : style.borderStyle === 'gold'
      ? `0 0 32px ${style.glowColor}55, inset 0 0 12px ${style.borderColor}22`
      : '0 10px 26px rgba(0,0,0,0.4)';

  return {
    className: `${radiusClass} ${hoverClass}`,
    inlineStyle: {
      background: `linear-gradient(180deg, ${style.bgFrom} 0%, ${style.bgTo} 100%)`,
      border: `${borderW} ${borderType} ${style.borderColor}`,
      boxShadow: shadow,
    },
  };
}
