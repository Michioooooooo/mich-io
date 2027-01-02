import React from 'react';

export interface ThemeFont {
  id: string;
  label: string;
  category: string;
  fontFamily: string;
  headingClass: string;
  previewSample: string;
}

export const THEME_FONTS: ThemeFont[] = [
  {
    id: 'inter',
    label: 'Modern Clean',
    category: 'Standard',
    fontFamily: 'var(--font-geist-sans), system-ui, -apple-system, sans-serif',
    headingClass: 'font-black tracking-tight',
    previewSample: 'Pixel Quest 2026',
  },
  {
    id: 'press-start-2p',
    label: '8-Bit Retro Pixel',
    category: 'Arcade',
    fontFamily: "'Press Start 2P', monospace",
    headingClass: 'font-normal tracking-wider uppercase',
    previewSample: 'GAME OVER 1984',
  },
  {
    id: 'vt323',
    label: 'Terminal / DOS',
    category: 'Retro PC',
    fontFamily: "'VT323', monospace",
    headingClass: 'font-normal tracking-wide',
    previewSample: 'C:\\> START_GAME.EXE',
  },
  {
    id: 'cinzel',
    label: 'Dark Fantasy / RPG',
    category: 'Fantasy',
    fontFamily: "'Cinzel', Georgia, serif",
    headingClass: 'font-black tracking-widest uppercase',
    previewSample: 'LEGEND OF THE DRAGON',
  },
  {
    id: 'orbitron',
    label: 'Sci-Fi / Cyberpunk',
    category: 'Future',
    fontFamily: "'Orbitron', sans-serif",
    headingClass: 'font-black tracking-widest uppercase',
    previewSample: 'NEON PROTOCOL // 2099',
  },
  {
    id: 'creepster',
    label: 'Horror & Creepy',
    category: 'Horror',
    fontFamily: "'Creepster', cursive",
    headingClass: 'font-normal tracking-wider',
    previewSample: 'NIGHTMARE ESCAPE',
  },
  {
    id: 'fredoka',
    label: 'Cozy / Playful',
    category: 'Casual',
    fontFamily: "'Fredoka', sans-serif",
    headingClass: 'font-extrabold tracking-normal',
    previewSample: 'Slime Bakery Adventure',
  },
  {
    id: 'bungee',
    label: 'Arcade Block Action',
    category: 'Action',
    fontFamily: "'Bungee', sans-serif",
    headingClass: 'font-normal uppercase tracking-wide',
    previewSample: 'TURBO RACER 3000',
  },
];

export interface ThemePattern {
  id: string;
  label: string;
  icon: string;
  description: string;
}

export const THEME_PATTERNS: ThemePattern[] = [
  {
    id: 'none',
    label: 'Kein Muster',
    icon: '⬛',
    description: 'Minimaler, sauberer Farbverlauf ohne Textur',
  },
  {
    id: 'stars',
    label: 'Deep Space Stars',
    icon: '✨',
    description: 'Sternenfeld-Hintergrund für Weltraum- und Nacht-Games',
  },
  {
    id: 'cyber-grid',
    label: 'Synthwave Grid',
    icon: '🟩',
    description: 'Neon-Gitterlinien im 80er Sci-Fi / Matrix-Stil',
  },
  {
    id: 'scanlines',
    label: 'CRT Scanlines',
    icon: '📺',
    description: 'Retro Röhrenmonitor-Scanlines für Arcade-Klassiker',
  },
  {
    id: 'dots',
    label: 'Halftone Dots',
    icon: '🌊',
    description: 'Dezentes Punktraster wie im Comic-Druck',
  },
  {
    id: 'pixel-tiles',
    label: 'Pixel-Karos',
    icon: '👾',
    description: 'Retro-Schachbrett-Kacheln für 2D-Platformer',
  },
  {
    id: 'bricks',
    label: 'Dungeon Bricks',
    icon: '🧱',
    description: 'Steinwand-Muster für Roguelikes & Fantasy-Dungeons',
  },
  {
    id: 'black-hole',
    label: 'Schwarzes Loch',
    icon: '🕳️',
    description: 'Animierter Ereignishorizont mit glühender Akkretionsscheibe & Gravitationslinse',
  },
];

export interface ThemeBorderStyle {
  id: string;
  label: string;
  icon: string;
  description: string;
  cardClass: string;
  buttonClass: string;
}

export const THEME_BORDER_STYLES: ThemeBorderStyle[] = [
  {
    id: 'rounded',
    label: 'Modern Smooth',
    icon: '⭕',
    description: 'Weiche, abgerundete Ecken mit dezentem Rand (Standard)',
    cardClass: 'rounded-2xl border border-white/10 shadow-xl backdrop-blur-md',
    buttonClass: 'rounded-xl',
  },
  {
    id: 'sharp',
    label: 'Retro Pixel / Sharp',
    icon: '⏹️',
    description: 'Scharfe 90-Grad-Kanten wie bei Windows 95 oder GameBoy',
    cardClass: 'rounded-none border-2 border-white/30 shadow-none',
    buttonClass: 'rounded-none border-2 border-black/40',
  },
  {
    id: 'glow',
    label: 'Cyber Neon Glow',
    icon: '⚡',
    description: 'Auffälliger leuchtender Rand in der gewählten Akzentfarbe',
    cardClass: 'rounded-2xl border-2 backdrop-blur-md',
    buttonClass: 'rounded-xl shadow-lg',
  },
  {
    id: 'glass',
    label: 'Frosted Glass',
    icon: '💎',
    description: 'Transparenter Glaseffekt mit hoher Tiefenschärfe',
    cardClass: 'rounded-3xl border border-white/20 bg-white/5 backdrop-blur-xl shadow-2xl',
    buttonClass: 'rounded-2xl backdrop-blur-md border border-white/20',
  },
];

export type ButtonStyleId =
  | 'arcade-block'
  | 'neon-pill'
  | 'glass-modern'
  | 'pixel-retro'
  | 'royal-gold';

export interface ThemeButtonStyle {
  id: ButtonStyleId;
  label: string;
  icon: string;
  description: string;
  previewClass: string;
}

export const THEME_BUTTON_STYLES: ThemeButtonStyle[] = [
  {
    id: 'arcade-block',
    label: 'Arcade Brutal',
    icon: '🧱',
    description: 'Scharfe Ecken, fetter 3px-Rand & versetzter Hard-Shadow',
    previewClass:
      'rounded-[2px] border-2 border-white font-black uppercase tracking-wider shadow-[4px_4px_0_0_#000]',
  },
  {
    id: 'neon-pill',
    label: 'Neon Cyber Pill',
    icon: '⚡',
    description: 'Voll runde Pill-Buttons mit leuchtender Glow-Aura',
    previewClass:
      'rounded-full border-2 border-white/40 font-extrabold shadow-[0_0_18px_rgba(34,211,238,0.6)]',
  },
  {
    id: 'glass-modern',
    label: 'Frosted Glass',
    icon: '💎',
    description: 'Moderne, weiche Glas-Buttons mit feinem Lichtrand',
    previewClass:
      'rounded-2xl border border-white/30 backdrop-blur-md font-bold shadow-lg',
  },
  {
    id: 'pixel-retro',
    label: '8-Bit Retro',
    icon: '👾',
    description: 'Klassische Pixel-Optik mit eckiger Doppelkontur',
    previewClass:
      'rounded-none border-[3px] border-white font-mono font-black uppercase tracking-widest outline outline-2 outline-black',
  },
  {
    id: 'royal-gold',
    label: 'Comic / Skew Gold',
    icon: '👑',
    description: 'Schräge Action-Buttons mit Gold-Rand & starkem Pop',
    previewClass:
      'rounded-sm border-2 border-amber-300 font-black uppercase tracking-wide -skew-x-6 shadow-[4px_4px_0_0_#fbbf24]',
  },
];

const BUTTON_STYLES_SETTINGS_KEY = 'game_button_styles_v1';

export function getLocalGameButtonStyle(gameId: string): ButtonStyleId {
  if (typeof window === 'undefined' || !gameId) return 'arcade-block';
  try {
    const raw = localStorage.getItem(`mich_game_theme_${gameId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.buttonStyle) return parsed.buttonStyle as ButtonStyleId;
    }
  } catch {}
  return 'arcade-block';
}

export async function fetchGameButtonStyle(
  supabase: any,
  gameId: string
): Promise<ButtonStyleId> {
  const local = getLocalGameButtonStyle(gameId);
  if (!gameId) return local;
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', BUTTON_STYLES_SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const styleId = (data.value as Record<string, string>)[gameId] as ButtonStyleId | undefined;
      if (styleId && THEME_BUTTON_STYLES.some((b) => b.id === styleId)) {
        try {
          const raw = localStorage.getItem(`mich_game_theme_${gameId}`);
          const prev = raw ? JSON.parse(raw) : {};
          localStorage.setItem(
            `mich_game_theme_${gameId}`,
            JSON.stringify({ ...prev, buttonStyle: styleId })
          );
        } catch {}
        return styleId;
      }
    }
  } catch {}
  return local;
}

export async function saveGameButtonStyle(
  supabase: any,
  gameId: string,
  styleId: ButtonStyleId
): Promise<boolean> {
  if (!gameId) return false;
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(`mich_game_theme_${gameId}`);
      const prev = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        `mich_game_theme_${gameId}`,
        JSON.stringify({ ...prev, buttonStyle: styleId })
      );
      window.dispatchEvent(
        new CustomEvent('mich-button-style-updated', { detail: { gameId, styleId } })
      );
    } catch {}
  }

  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', BUTTON_STYLES_SETTINGS_KEY)
      .maybeSingle();

    const currentMap: Record<string, string> =
      data?.value && typeof data.value === 'object' ? { ...data.value } : {};
    currentMap[gameId] = styleId;

    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: BUTTON_STYLES_SETTINGS_KEY,
        value: currentMap,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export type PlayerFrameId = 'standard' | 'arcade' | 'gameboy' | 'hud' | 'vhs';
export type BadgeStyleId =
  | 'arcade-stamp'
  | 'comic-sticker'
  | 'holo-chip'
  | 'gold-plaque'
  | 'clean-minimal';

export interface ThemePlayerFrame {
  id: PlayerFrameId;
  label: string;
  icon: string;
  description: string;
  previewClass: string;
}

export const THEME_PLAYER_FRAMES: ThemePlayerFrame[] = [
  {
    id: 'standard',
    label: 'Clean Modern',
    icon: '⬛',
    description: 'Schlichter, rahmenloser Player-Look',
    previewClass: 'border border-white/20 rounded-xl bg-black',
  },
  {
    id: 'arcade',
    label: 'Arcade-Automat',
    icon: '🕹️',
    description: 'Dicker Spielhallen-Rahmen mit Neon-Marquee-Streifen',
    previewClass:
      'border-[4px] border-amber-400 rounded-md bg-black shadow-[0_0_20px_rgba(251,191,36,0.35)]',
  },
  {
    id: 'gameboy',
    label: 'GameBoy-Gehäuse',
    icon: '🎮',
    description: 'Retro-Handheld-Bezel mit Power-LED & mattem Rahmen',
    previewClass:
      'border-[5px] border-zinc-400 rounded-2xl bg-[#111b11] shadow-inner',
  },
  {
    id: 'hud',
    label: 'Sci-Fi Cockpit-HUD',
    icon: '🛸',
    description: 'Taktisches Cyan-Visier mit Ecken-Markierungen',
    previewClass:
      'border-2 border-cyan-400 rounded-sm bg-[#06121a] shadow-[0_0_18px_rgba(34,211,238,0.4)]',
  },
  {
    id: 'vhs',
    label: 'VHS / TV-Monitor',
    icon: '📺',
    description: '90er-Röhrenmonitor mit Scanlines & REC-Anzeige',
    previewClass:
      'border-[4px] border-rose-500/80 rounded-lg bg-[#090609] shadow-[0_0_16px_rgba(244,63,94,0.3)]',
  },
];

export interface ThemeBadgeStyle {
  id: BadgeStyleId;
  label: string;
  icon: string;
  description: string;
  previewClass: string;
}

export const THEME_BADGE_STYLES: ThemeBadgeStyle[] = [
  {
    id: 'arcade-stamp',
    label: 'Arcade-Stamp',
    icon: '🚧',
    description: 'Eckiger Stempel mit hartem Rand & Offset-Schatten',
    previewClass:
      'rounded-[2px] border-2 border-white font-mono font-black uppercase shadow-[2px_2px_0_0_#000]',
  },
  {
    id: 'comic-sticker',
    label: 'Comic-Sticker',
    icon: '💥',
    description: 'Leicht gekippter Sticker mit dicker weißer Kontur',
    previewClass:
      'rounded-md border-2 border-white font-black uppercase -rotate-2 shadow-[3px_3px_0_0_#000]',
  },
  {
    id: 'holo-chip',
    label: 'Holo-Chip',
    icon: '💠',
    description: 'Leuchtender Neon-Pill-Badge mit Schimmer-Rand',
    previewClass:
      'rounded-full border border-cyan-300/70 bg-cyan-500/20 font-extrabold shadow-[0_0_12px_rgba(34,211,238,0.45)]',
  },
  {
    id: 'gold-plaque',
    label: 'Gold-Plakette',
    icon: '🏅',
    description: 'Edel-Plakette in Gold mit edlem Kontrast',
    previewClass:
      'rounded-sm border-2 border-amber-300 bg-amber-500/20 text-amber-200 font-black uppercase tracking-wider',
  },
  {
    id: 'clean-minimal',
    label: 'Clean Tag',
    icon: '🏷️',
    description: 'Schlanker, moderner Minimal-Tag',
    previewClass:
      'rounded-lg border border-white/15 bg-white/10 font-bold',
  },
];

export interface ExtendedUiStyle {
  buttonStyle?: ButtonStyleId;
  playerFrame?: PlayerFrameId;
  badgeStyle?: BadgeStyleId;
}

const UI_STYLES_SETTINGS_KEY = 'game_ui_styles_v1';

export function getLocalGameUiStyles(gameId: string): Required<ExtendedUiStyle> {
  const defaults: Required<ExtendedUiStyle> = {
    buttonStyle: 'arcade-block',
    playerFrame: 'standard',
    badgeStyle: 'arcade-stamp',
  };
  if (typeof window === 'undefined' || !gameId) return defaults;
  try {
    const raw = localStorage.getItem(`mich_game_theme_${gameId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        buttonStyle: parsed?.buttonStyle || defaults.buttonStyle,
        playerFrame: parsed?.playerFrame || defaults.playerFrame,
        badgeStyle: parsed?.badgeStyle || defaults.badgeStyle,
      };
    }
  } catch {}
  return defaults;
}

export async function fetchGameUiStyles(
  supabase: any,
  gameId: string
): Promise<Required<ExtendedUiStyle>> {
  const local = getLocalGameUiStyles(gameId);
  if (!gameId) return local;
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', UI_STYLES_SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const remote = (data.value as Record<string, ExtendedUiStyle>)[gameId];
      if (remote && typeof remote === 'object') {
        const merged: Required<ExtendedUiStyle> = {
          buttonStyle: remote.buttonStyle || local.buttonStyle,
          playerFrame: remote.playerFrame || local.playerFrame,
          badgeStyle: remote.badgeStyle || local.badgeStyle,
        };
        try {
          const raw = localStorage.getItem(`mich_game_theme_${gameId}`);
          const prev = raw ? JSON.parse(raw) : {};
          localStorage.setItem(
            `mich_game_theme_${gameId}`,
            JSON.stringify({ ...prev, ...merged })
          );
        } catch {}
        return merged;
      }
    }
  } catch {}
  return local;
}

export async function saveGameUiStyles(
  supabase: any,
  gameId: string,
  patch: ExtendedUiStyle
): Promise<boolean> {
  if (!gameId) return false;
  const current = getLocalGameUiStyles(gameId);
  const merged: Required<ExtendedUiStyle> = {
    buttonStyle: patch.buttonStyle || current.buttonStyle,
    playerFrame: patch.playerFrame || current.playerFrame,
    badgeStyle: patch.badgeStyle || current.badgeStyle,
  };

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(`mich_game_theme_${gameId}`);
      const prev = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        `mich_game_theme_${gameId}`,
        JSON.stringify({ ...prev, ...merged })
      );
      window.dispatchEvent(
        new CustomEvent('mich-ui-styles-updated', { detail: { gameId, styles: merged } })
      );
    } catch {}
  }

  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', UI_STYLES_SETTINGS_KEY)
      .maybeSingle();

    const currentMap: Record<string, ExtendedUiStyle> =
      data?.value && typeof data.value === 'object' ? { ...data.value } : {};
    currentMap[gameId] = merged;

    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: UI_STYLES_SETTINGS_KEY,
        value: currentMap,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export interface QuickPreset {
  id: string;
  name: string;
  icon: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  font: string;
  pattern: string;
  borderStyle: string;
  vipOnly?: boolean;
  shopItemId?: string;
  exclusiveOnly?: boolean;
}

export const QUICK_THEME_PRESETS: QuickPreset[] = [
  {
    id: 'retro-arcade',
    name: 'Retro Arcade',
    icon: '👾',
    bgColor: '#080812',
    textColor: '#ffffff',
    accentColor: '#00ff88',
    font: 'press-start-2p',
    pattern: 'pixel-tiles',
    borderStyle: 'sharp',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk 2099',
    icon: '🚀',
    bgColor: '#0c071d',
    textColor: '#f1f5f9',
    accentColor: '#ff007f',
    font: 'orbitron',
    pattern: 'cyber-grid',
    borderStyle: 'glow',
  },
  {
    id: 'dark-fantasy',
    name: 'Dark Fantasy',
    icon: '⚔️',
    bgColor: '#120b0b',
    textColor: '#fef3c7',
    accentColor: '#eab308',
    font: 'cinzel',
    pattern: 'bricks',
    borderStyle: 'glass',
  },
  {
    id: 'terminal',
    name: 'Hacker Terminal',
    icon: '📟',
    bgColor: '#050a06',
    textColor: '#4ade80',
    accentColor: '#22c55e',
    font: 'vt323',
    pattern: 'scanlines',
    borderStyle: 'sharp',
  },
  {
    id: 'spooky',
    name: 'Haunted Horror',
    icon: '🎃',
    bgColor: '#0a0505',
    textColor: '#e2e8f0',
    accentColor: '#ef4444',
    font: 'creepster',
    pattern: 'stars',
    borderStyle: 'sharp',
  },
  {
    id: 'cozy',
    name: 'Cozy Indie',
    icon: '🧸',
    bgColor: '#171520',
    textColor: '#fce7f3',
    accentColor: '#f43f5e',
    font: 'fredoka',
    pattern: 'dots',
    borderStyle: 'rounded',
  },
  {
    id: 'black-hole',
    name: 'Schwarzes Loch',
    icon: '🕳️',
    bgColor: '#020206',
    textColor: '#f8fafc',
    accentColor: '#ff7a18',
    font: 'orbitron',
    pattern: 'black-hole',
    borderStyle: 'glow',
  },
  {
    id: 'vip-diamond',
    name: 'Diamond Frost',
    icon: '💎',
    bgColor: '#061326',
    textColor: '#e0f2fe',
    accentColor: '#22d3ee',
    font: 'orbitron',
    pattern: 'cyber-grid',
    borderStyle: 'glow',
    vipOnly: true,
  },
  {
    id: 'vip-royal-gold',
    name: 'Royal Gold',
    icon: '👑',
    bgColor: '#140f06',
    textColor: '#fef3c7',
    accentColor: '#fbbf24',
    font: 'cinzel',
    pattern: 'stars',
    borderStyle: 'glow',
    vipOnly: true,
  },
  {
    id: 'vip-neon-tokyo',
    name: 'Neon Tokyo',
    icon: '🌆',
    bgColor: '#11061c',
    textColor: '#fce7f3',
    accentColor: '#a855f7',
    font: 'orbitron',
    pattern: 'scanlines',
    borderStyle: 'glow',
    vipOnly: true,
  },
  {
    id: 'vip-aurora',
    name: 'Aurora Borealis',
    icon: '🌌',
    bgColor: '#051414',
    textColor: '#d1fae5',
    accentColor: '#10b981',
    font: 'fredoka',
    pattern: 'dots',
    borderStyle: 'glass',
    vipOnly: true,
  },
  {
    id: 'vip-blood-moon',
    name: 'Crimson Eclipse',
    icon: '🩸',
    bgColor: '#140509',
    textColor: '#ffe4e6',
    accentColor: '#f43f5e',
    font: 'creepster',
    pattern: 'bricks',
    borderStyle: 'sharp',
    vipOnly: true,
  },
  {
    id: 'vip-vaporwave',
    name: 'Vaporwave Sunset',
    icon: '🌴',
    bgColor: '#190b28',
    textColor: '#f5d0fe',
    accentColor: '#f472b6',
    font: 'press-start-2p',
    pattern: 'pixel-tiles',
    borderStyle: 'glow',
    vipOnly: true,
  },
  {
    id: 'shop-synthwave',
    name: 'Synthwave Horizon',
    icon: '🌆',
    bgColor: '#120624',
    textColor: '#fdf2f8',
    accentColor: '#f472b6',
    font: 'orbitron',
    pattern: 'cyber-grid',
    borderStyle: 'glow',
    shopItemId: 'theme-synthwave',
  },
  {
    id: 'shop-arctic',
    name: 'Polar-Eiswelt',
    icon: '🏔️',
    bgColor: '#061426',
    textColor: '#e0f2fe',
    accentColor: '#38bdf8',
    font: 'orbitron',
    pattern: 'stars',
    borderStyle: 'glass',
    shopItemId: 'theme-arctic',
  },
  {
    id: 'shop-matrix',
    name: 'Matrix-Code',
    icon: '📟',
    bgColor: '#030b05',
    textColor: '#bbf7d0',
    accentColor: '#22c55e',
    font: 'vt323',
    pattern: 'scanlines',
    borderStyle: 'sharp',
    shopItemId: 'theme-matrix',
  },
  {
    id: 'shop-volcano',
    name: 'Vulkan-Schmiede',
    icon: '🌋',
    bgColor: '#180705',
    textColor: '#ffedd5',
    accentColor: '#f97316',
    font: 'bungee',
    pattern: 'bricks',
    borderStyle: 'glow',
    shopItemId: 'theme-volcano',
  },
  {
    id: 'shop-marvel',
    name: 'Marvel',
    icon: '🛡️',
    bgColor: '#1c0508',
    textColor: '#fef2f2',
    accentColor: '#ed1d24',
    font: 'bungee',
    pattern: 'cyber-grid',
    borderStyle: 'glow',
    shopItemId: 'theme-marvel',
  },
  {
    id: 'exclusive-nullpunkt',
    name: 'Nullpunkt (Fortnite)',
    icon: '◉',
    bgColor: '#111847',
    textColor: '#f0f9ff',
    accentColor: '#67e8f9',
    font: 'orbitron',
    pattern: 'stars',
    borderStyle: 'glow',
    shopItemId: 'theme-nullpunkt-tim',
    exclusiveOnly: true,
  },
];

// Returns the CSS background style properties for the selected pattern & wallpaper
export function getPatternStyles(
  pattern: string = 'none',
  bgImage?: string | null,
  bgDim: number = 0
): { backgroundImage?: string; backgroundSize?: string; backgroundRepeat?: string; backgroundPosition?: string } {
  const layers: string[] = [];
  const sizes: string[] = [];

  // 1. Dimmer overlay (if set)
  if (bgDim > 0) {
    const dimAlpha = Math.min(0.95, Math.max(0.1, bgDim / 100));
    layers.push(`linear-gradient(rgba(0, 0, 0, ${dimAlpha}), rgba(0, 0, 0, ${dimAlpha}))`);
    sizes.push('100% 100%');
  }

  // 2. Pattern Layer
  switch (pattern) {
    case 'stars':
      layers.push(
        'radial-gradient(1.5px 1.5px at 20px 30px, #ffffff, rgba(0,0,0,0))',
        'radial-gradient(1px 1px at 50px 80px, #ffffff, rgba(0,0,0,0))',
        'radial-gradient(1.5px 1.5px at 90px 40px, #ffffff, rgba(0,0,0,0))',
        'radial-gradient(2px 2px at 150px 130px, #ffffff, rgba(0,0,0,0))'
      );
      sizes.push('200px 200px', '200px 200px', '200px 200px', '200px 200px');
      break;

    case 'cyber-grid':
      layers.push(
        'linear-gradient(to right, rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
        'linear-gradient(to bottom, rgba(255, 255, 255, 0.08) 1px, transparent 1px)'
      );
      sizes.push('36px 36px', '36px 36px');
      break;

    case 'scanlines':
      layers.push('linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.5) 50%)');
      sizes.push('100% 4px');
      break;

    case 'dots':
      layers.push('radial-gradient(rgba(255, 255, 255, 0.15) 1.5px, transparent 1.5px)');
      sizes.push('22px 22px');
      break;

    case 'pixel-tiles':
      layers.push(
        'linear-gradient(45deg, rgba(255, 255, 255, 0.04) 25%, transparent 25%)',
        'linear-gradient(-45deg, rgba(255, 255, 255, 0.04) 25%, transparent 25%)',
        'linear-gradient(45deg, transparent 75%, rgba(255, 255, 255, 0.04) 75%)',
        'linear-gradient(-45deg, transparent 75%, rgba(255, 255, 255, 0.04) 75%)'
      );
      sizes.push('28px 28px', '28px 28px', '28px 28px', '28px 28px');
      break;

    case 'bricks':
      layers.push(
        'linear-gradient(335deg, rgba(255, 255, 255, 0.04) 23px, transparent 23px)',
        'linear-gradient(155deg, rgba(255, 255, 255, 0.04) 23px, transparent 23px)'
      );
      sizes.push('58px 58px', '58px 58px');
      break;

    case 'black-hole':
      layers.push(
        'radial-gradient(circle at 50% 42%, #000000 0%, #000000 9%, rgba(255, 190, 110, 0.9) 10.5%, rgba(255, 122, 24, 0.52) 15%, rgba(168, 85, 247, 0.2) 26%, rgba(4, 3, 12, 0.94) 50%, #020206 100%)',
        'radial-gradient(1.5px 1.5px at 24px 36px, rgba(255,255,255,0.85), rgba(0,0,0,0))',
        'radial-gradient(1px 1px at 88px 110px, rgba(255,220,170,0.75), rgba(0,0,0,0))',
        'radial-gradient(1.5px 1.5px at 142px 48px, rgba(216,180,254,0.7), rgba(0,0,0,0))',
        'radial-gradient(1px 1px at 182px 158px, rgba(255,255,255,0.6), rgba(0,0,0,0))'
      );
      sizes.push('100% 100%', '220px 220px', '220px 220px', '220px 220px', '220px 220px');
      break;

    default:
      break;
  }

  // 3. Custom Wallpaper image (if provided)
  if (bgImage && bgImage.trim().length > 0) {
    layers.push(`url('${bgImage.trim()}')`);
    sizes.push('cover');
  }

  if (layers.length === 0) {
    return {};
  }

  return {
    backgroundImage: layers.join(', '),
    backgroundSize: sizes.join(', '),
    backgroundRepeat: 'repeat',
    backgroundPosition: 'top center',
  };
}

// Google Fonts link tag to import all custom fonts cleanly
export const GOOGLE_FONTS_LINK =
  'https://fonts.googleapis.com/css2?family=Bungee&family=Cinzel:wght@700;900&family=Creepster&family=Fredoka:wght@600;700&family=Orbitron:wght@700;900&family=Press+Start+2P&family=VT323&display=swap';
