export type TrophyRarity = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  rarity: TrophyRarity;
  xp: number;
  gameSlug?: string; // If undefined, it's a global platform achievement
  gameTitle?: string;
  isSecret?: boolean;
  isCustom?: boolean; // Custom in-game trophy created by game developer
  gameId?: string;
}

export interface CustomGameAchievement {
  id?: string;
  game_id: string;
  creator_id?: string;
  achievement_key: string;
  title: string;
  description: string;
  icon: string;
  rarity: TrophyRarity;
  xp: number;
  is_secret?: boolean;
  created_at?: string;
  gameSlug?: string;
  gameTitle?: string;
}

export function customAchievementToAchievement(
  ca: CustomGameAchievement,
  gameTitle?: string,
  gameSlug?: string
): Achievement {
  return {
    id: ca.achievement_key,
    title: ca.title,
    description: ca.description,
    icon: ca.icon || '🏆',
    rarity: ca.rarity || 'bronze',
    xp: Number(ca.xp) || 50,
    gameSlug: ca.gameSlug || gameSlug,
    gameTitle: ca.gameTitle || gameTitle,
    isSecret: ca.is_secret,
    isCustom: true,
    gameId: ca.game_id,
  };
}

export const DEFAULT_XP_BY_RARITY: Record<TrophyRarity, number> = {
  bronze: 50,
  silver: 100,
  gold: 200,
  platinum: 500,
};

export interface UnlockedAchievement {
  id: string;
  unlockedAt: string;
}

export const RARITY_CONFIG: Record<
  TrophyRarity,
  { label: string; color: string; border: string; bg: string; shadow: string }
> = {
  bronze: {
    label: 'Bronze',
    color: '#cd7f32',
    border: 'border-[#cd7f32]/40',
    bg: 'bg-[#cd7f32]/10',
    shadow: 'shadow-[#cd7f32]/20',
  },
  silver: {
    label: 'Silber',
    color: '#c0c0c0',
    border: 'border-[#c0c0c0]/40',
    bg: 'bg-[#c0c0c0]/10',
    shadow: 'shadow-[#c0c0c0]/20',
  },
  gold: {
    label: 'Gold',
    color: '#ffd700',
    border: 'border-[#ffd700]/50',
    bg: 'bg-[#ffd700]/15',
    shadow: 'shadow-[#ffd700]/30',
  },
  platinum: {
    label: 'Platin',
    color: '#00e5ff',
    border: 'border-[#00e5ff]/50',
    bg: 'bg-[#00e5ff]/15',
    shadow: 'shadow-[#00e5ff]/35',
  },
};

export const ACHIEVEMENTS: Achievement[] = [
  // --- PLATFORM ACHIEVEMENTS ---
  {
    id: 'play-first-game',
    title: 'Erster Tastendruck',
    description: 'Starte dein erstes Web-Spiel im Browser auf mich.io.',
    icon: '🎮',
    rarity: 'bronze',
    xp: 50,
  },
  {
    id: 'play-3-games',
    title: 'Arcade-Abenteurer',
    description: 'Spiele mindestens 3 verschiedene Spiele auf der Plattform.',
    icon: '🕹️',
    rarity: 'silver',
    xp: 100,
  },
  {
    id: 'fullscreen-master',
    title: 'Kino-Feeling',
    description: 'Aktiviere den Vollbildmodus in einem Web-Spiel.',
    icon: '🖥️',
    rarity: 'bronze',
    xp: 50,
  },
  {
    id: 'night-owl',
    title: 'Nachtschicht-Gamer',
    description: 'Spiele ein Spiel nach 22:00 Uhr am Abend.',
    icon: '🌙',
    rarity: 'silver',
    xp: 100,
  },
  {
    id: 'creator-fan',
    title: 'Fan-Treue',
    description: 'Besuche das Profil eines Entwicklers.',
    icon: '👑',
    rarity: 'bronze',
    xp: 50,
  },
  {
    id: 'trophy-hunter',
    title: 'Trophäen-Jäger',
    description: 'Schalte mindestens 5 beliebige Trophäen auf mich.io frei.',
    icon: '🏆',
    rarity: 'gold',
    xp: 250,
  },
  {
    id: 'legend-collector',
    title: 'Platin-Legende',
    description: 'Erreiche 700 Gamer-XP auf mich.io.',
    icon: '✨',
    rarity: 'platinum',
    xp: 500,
  },

  // --- MINEBLOCK ACHIEVEMENTS ---
  {
    id: 'mineblock-run',
    title: 'Voxel-Pionier',
    description: 'Betritt die unendliche Blockwelt von Mineblock.',
    icon: '⛏️',
    rarity: 'bronze',
    xp: 50,
    gameSlug: 'mineblock',
    gameTitle: 'Mineblock',
  },
  {
    id: 'first_block',
    title: 'Erster Schritt',
    description: 'Baue deinen ersten Block in der Voxel-Welt ab.',
    icon: '🏆',
    rarity: 'silver',
    xp: 100,
    gameSlug: 'mineblock',
    gameTitle: 'Mineblock',
  },
  {
    id: 'sprite_companion',
    title: 'Wächter der Elemente',
    description: 'Rufe einen Elementar-Sprite in Chapter 7 Season 3 herbei.',
    icon: '✨',
    rarity: 'gold',
    xp: 200,
    gameSlug: 'mineblock',
    gameTitle: 'Mineblock',
  },
  {
    id: 'mineblock-cavern',
    title: 'Höhlenforscher',
    description: 'Steige tief in die unterirdischen Minen hinab.',
    icon: '🔦',
    rarity: 'silver',
    xp: 100,
    gameSlug: 'mineblock',
    gameTitle: 'Mineblock',
  },
  {
    id: 'mineblock-diamond',
    title: 'Diamantenrausch',
    description: 'Schürfe die seltensten Edelsteine der Oberwelt.',
    icon: '💎',
    rarity: 'gold',
    xp: 200,
    gameSlug: 'mineblock',
    gameTitle: 'Mineblock',
  },

  // --- FIGURENSTARS ACHIEVEMENTS ---
  {
    id: 'figurenstars-run',
    title: 'Anpfiff!',
    description: 'Starte Figurenstars und betritt das Spielfeld.',
    icon: '⚽',
    rarity: 'bronze',
    xp: 50,
    gameSlug: 'figurenstars',
    gameTitle: 'Figurenstars',
  },
  {
    id: 'figurenstars-champion',
    title: 'Rumble Champion',
    description: 'Erlange den Titel des Sternen-Champions in Figurenstars.',
    icon: '🌟',
    rarity: 'gold',
    xp: 200,
    gameSlug: 'figurenstars',
    gameTitle: 'Figurenstars',
  },

  // --- COOKIE CLICKER ACHIEVEMENTS ---
  {
    id: 'cookie-first',
    title: 'Süßer Anfang',
    description: 'Backe deinen allerersten Keks in Cookie Clicker.',
    icon: '🍪',
    rarity: 'bronze',
    xp: 50,
    gameSlug: 'cookie-clicker',
    gameTitle: 'Cookie Clicker',
  },
  {
    id: 'cookie-grandma',
    title: 'Omas Geheimrezept',
    description: 'Heuere deine erste Großmutter zur Keks-Produktion an.',
    icon: '👵',
    rarity: 'silver',
    xp: 100,
    gameSlug: 'cookie-clicker',
    gameTitle: 'Cookie Clicker',
  },
];

// Calculate Gamer Level from Total XP (Level up every 150 XP)
export function calculateLevel(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const XP_PER_LEVEL = 150;
  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const currentLevelXp = totalXp % XP_PER_LEVEL;
  const nextLevelXp = XP_PER_LEVEL;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));

  return {
    level,
    currentLevelXp,
    nextLevelXp,
    progressPercent,
  };
}

// Play pleasant web audio chime on achievement unlock (zero external assets needed)
export function playAchievementSound() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 (major chord chime)
    const startTime = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime + idx * 0.09);

      gain.gain.setValueAtTime(0, startTime + idx * 0.09);
      gain.gain.linearRampToValueAtTime(0.2, startTime + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + idx * 0.09 + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime + idx * 0.09);
      osc.stop(startTime + idx * 0.09 + 0.45);
    });
  } catch {
    // AudioContext might be blocked before first user gesture
  }
}
