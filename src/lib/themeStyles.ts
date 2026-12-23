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
