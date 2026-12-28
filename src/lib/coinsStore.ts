'use client';

import { TrophyRarity } from './achievements';
import { getUnlockedAchievements, getAllAchievements } from './achievementsStore';
import { createClient } from './supabase/client';
import { isPremiumUser } from './premiumStore';

export const COIN_REWARDS_BY_RARITY: Record<TrophyRarity, number> = {
  bronze: 10,
  silver: 25,
  gold: 50,
  platinum: 125,
};

export type SoundPackKind = 'retro' | 'scifi' | 'piano' | 'jingle' | 'sleigh_bells' | 'doom_synth';
export type ProfileEffectKind = 'stars' | 'matrix' | 'gold' | 'sakura' | 'xmas_gold' | 'doomsday_rift' | 'iron_man_arc' | 'mc_blocks' | 'silvester_fireworks' | 'zero_point' | 'mb_wave3_rift';

export function isZeroPointExclusiveUser(username?: string | null): boolean {
  if (!username) return false;
  return username.replace(/^@+/, '').trim().toLowerCase() === 'timadmin';
}

export const XMAS_SALE_START_MS = new Date('2026-12-24T00:00:00+01:00').getTime();
export const XMAS_SALE_END_MS = new Date('2026-12-24T23:59:59+01:00').getTime();
export const XMAS_DISCOUNT_PERCENT = 50;

export const WINTERFEST_VAULT_START_ISO = '2026-12-27T23:30:00+01:00';
export const WINTERFEST_VAULT_END_ISO = '2026-12-28T00:30:00+01:00';

export function isWinterfestVaultActive(nowMs: number = Date.now()): boolean {
  return (
    nowMs >= new Date(WINTERFEST_VAULT_START_ISO).getTime() &&
    nowMs <= new Date(WINTERFEST_VAULT_END_ISO).getTime()
  );
}

export function isXmasSaleActive(_nowMs: number = Date.now()): boolean {
  return false;
}

export function getEffectiveShopPrice(item: ShopItem): number {
  if (item.realMoneyOnly || item.price <= 0) return item.price;
  if (isXmasSaleActive()) {
    return Math.max(1, Math.round(item.price * ((100 - XMAS_DISCOUNT_PERCENT) / 100)));
  }
  return item.price;
}

export function getEffectiveMysteryBoxPrice(): number {
  return isXmasSaleActive() ? 50 : 100;
}

export interface ShopItem {
  id: string;
  type:
    | 'frame'
    | 'title'
    | 'boost'
    | 'name_glow'
    | 'gadget'
    | 'game_theme'
    | 'profile_effect'
    | 'sound_pack';
  name: string;
  description: string;
  icon: string;
  price: number;
  originalPrice?: number;
  discountBadge?: string;
  realMoneyOnly?: boolean;
  limitedXmasOnly?: boolean;
  isDoomEvent?: boolean;
  isIronManEvent?: boolean;
  isMinecraftEvent?: boolean;
  isWinterfestVault?: boolean;
  isSilvesterEvent?: boolean;
  isMineblockWave3?: boolean;
  exclusiveFor?: string;
  requiredBankTier?: 'silver' | 'gold' | 'platinum' | 'black';
  rarity: TrophyRarity;
  frameClass?: string;
  badgeColor?: string;
  glowClass?: string;
  previewBg?: string;
  previewAccent?: string;
  effectKind?: ProfileEffectKind;
  soundPackId?: SoundPackKind;
}

export const SHOP_ITEMS: ShopItem[] = [
  // --- AVATAR FRAMES ---
  {
    id: 'frame-fire',
    type: 'frame',
    name: 'Inferno-Flamme',
    description: 'Glühender animierter Feuer-Rahmen für dein Profilbild.',
    icon: '🔥',
    price: 150,
    rarity: 'silver',
    frameClass: 'ring-2 ring-orange-500 shadow-[0_0_18px_rgba(249,115,22,0.85)]',
  },
  {
    id: 'frame-cyber',
    type: 'frame',
    name: 'Cyber-Neon',
    description: 'Elektrisierender Cyan-Neon-Rahmen im Cyberpunk-Stil.',
    icon: '⚡',
    price: 200,
    rarity: 'gold',
    frameClass: 'ring-2 ring-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.85)]',
  },
  {
    id: 'frame-pixel-gold',
    type: 'frame',
    name: 'Retro Pixel-Gold',
    description: 'Edelster 24-Karat Gold-Rahmen für echte Arcade-Champions.',
    icon: '👾',
    price: 180,
    originalPrice: 300,
    discountBadge: '🔥 DEAL -40%',
    rarity: 'gold',
    frameClass: 'ring-2 ring-amber-400 shadow-[0_0_22px_rgba(251,191,36,0.8)]',
  },
  {
    id: 'frame-galaxy',
    type: 'frame',
    name: 'Galaxie-Aura',
    description: 'Kosmischer Violett-Schimmer aus den Tiefen des Alls.',
    icon: '🌌',
    price: 400,
    requiredBankTier: 'platinum',
    rarity: 'platinum',
    frameClass: 'ring-2 ring-purple-500 shadow-[0_0_25px_rgba(168,85,247,0.9)]',
  },
  {
    id: 'frame-crown',
    type: 'frame',
    name: 'Königliche Krone',
    description: 'Der ultimative VIP-Rahmen mit Platin-Glanz.',
    icon: '👑',
    price: 500,
    requiredBankTier: 'black',
    rarity: 'platinum',
    frameClass: 'ring-2 ring-yellow-300 shadow-[0_0_28px_rgba(253,224,71,0.95)]',
  },
  {
    id: 'frame-diamond-mythic',
    type: 'frame',
    name: 'Diamant-Mythic-Rahmen',
    description: 'Exklusiver Echtgeld-Rahmen mit eisblauem Diamant-Schimmer.',
    icon: '💎',
    price: 0,
    realMoneyOnly: true,
    rarity: 'platinum',
    frameClass: 'ring-2 ring-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.95)]',
  },
  {
    id: 'frame-emerald-toxic',
    type: 'frame',
    name: 'Toxic-Smaragd',
    description: 'Leuchtend grüner Smaragd-Rahmen für echte Gamer.',
    icon: '🧪',
    price: 220,
    rarity: 'gold',
    frameClass: 'ring-2 ring-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.85)]',
  },
  {
    id: 'frame-crimson-pulse',
    type: 'frame',
    name: 'Blutmond-Aura',
    description: 'Tiefroter Energie-Ring für Horror- & Action-Fans.',
    icon: '🩸',
    price: 280,
    rarity: 'platinum',
    frameClass: 'ring-2 ring-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.9)]',
  },
  {
    id: 'frame-rainbow-prism',
    type: 'frame',
    name: 'Prisma-Regenbogen',
    description: 'Schillernder Magenta-Violett-Schimmer für Sammler.',
    icon: '🌈',
    price: 450,
    requiredBankTier: 'black',
    rarity: 'platinum',
    frameClass: 'ring-2 ring-fuchsia-400 shadow-[0_0_26px_rgba(232,121,249,0.95)]',
  },
  {
    id: 'frame-glitch-rgb',
    type: 'frame',
    name: 'Glitch RGB-Ring',
    description: 'Futuristischer Cyan-Magenta-Dual-Ring für echte Tech-Fans.',
    icon: '📺',
    price: 340,
    rarity: 'platinum',
    frameClass: 'ring-2 ring-fuchsia-500 shadow-[-4px_0_18px_rgba(34,211,238,0.85),4px_0_18px_rgba(244,63,94,0.85)]',
  },
  {
    id: 'frame-void-purple',
    type: 'frame',
    name: 'Void-Energie',
    description: 'Tiefdunkler Violett-Aura-Rahmen wie aus einer anderen Dimension.',
    icon: '🕳️',
    price: 380,
    requiredBankTier: 'platinum',
    rarity: 'platinum',
    frameClass: 'ring-2 ring-violet-400 shadow-[0_0_30px_rgba(139,92,246,0.95)]',
  },
  {
    id: 'frame-sunset-wave',
    type: 'frame',
    name: 'Sunset-Vaporwave',
    description: 'Warmer Pink-Orange-Retrowave-Ring mit 80er-Flair.',
    icon: '🌅',
    price: 240,
    rarity: 'gold',
    frameClass: 'ring-2 ring-pink-400 shadow-[0_0_24px_rgba(251,146,60,0.85)]',
  },
  {
    id: 'frame-dragon-jade',
    type: 'frame',
    name: 'Drachen-Jade',
    description: 'Seltener Smaragd-Jade-Ring mit schimmerndem Neon-Glanz.',
    icon: '🐉',
    price: 260,
    rarity: 'gold',
    frameClass: 'ring-2 ring-teal-300 shadow-[0_0_24px_rgba(45,212,191,0.9)]',
  },

  // --- GAMER TITLES ---
  {
    id: 'title-arcade',
    type: 'title',
    name: 'Arcade-Pionier',
    description: 'Zeige allen, dass du ein echter Retro-Zocker bist.',
    icon: '🕹️',
    price: 75,
    rarity: 'bronze',
    badgeColor: '#cd7f32',
  },
  {
    id: 'title-hunter',
    type: 'title',
    name: 'Trophäen-Jäger',
    description: 'Für engagierte Sammler seltener Erfolge.',
    icon: '🏆',
    price: 120,
    rarity: 'silver',
    badgeColor: '#c0c0c0',
  },
  {
    id: 'title-bug',
    type: 'title',
    name: 'Bug-Flüsterer',
    description: 'Findet jeden Glitch, bevor der Entwickler es tut.',
    icon: '🐛',
    price: 150,
    rarity: 'silver',
    badgeColor: '#34d399',
  },
  {
    id: 'title-speedrun',
    type: 'title',
    name: 'Speedrun-Gott',
    description: 'Jede Millisekunde zählt auf der Jagd nach dem Rekord.',
    icon: '⚡',
    price: 160,
    originalPrice: 250,
    discountBadge: '🔥 DEAL -35%',
    rarity: 'gold',
    badgeColor: '#ffd700',
  },
  {
    id: 'title-legend',
    type: 'title',
    name: 'Indie-Legende',
    description: 'Der prestigeträchtigste Titel auf mich.io.',
    icon: '💎',
    price: 400,
    requiredBankTier: 'gold',
    rarity: 'platinum',
    badgeColor: '#00e5ff',
  },
  {
    id: 'title-creator-pro',
    type: 'title',
    name: 'Indie-Architekt',
    description: 'Zeigt deinen Status als leidenschaftlicher Spiele-Erbauer.',
    icon: '🛠️',
    price: 220,
    rarity: 'gold',
    badgeColor: '#a78bfa',
  },
  {
    id: 'title-speedrunner',
    type: 'title',
    name: 'Speedrun-Ass',
    description: 'Für alle, die jeden Rekord brechen wollen.',
    icon: '⏱️',
    price: 180,
    rarity: 'silver',
    badgeColor: '#34d399',
  },
  {
    id: 'title-night-owl',
    type: 'title',
    name: 'Nacht-Eule',
    description: 'Zockt und baut Games noch weit nach Mitternacht.',
    icon: '🦉',
    price: 150,
    rarity: 'silver',
    badgeColor: '#818cf8',
  },
  {
    id: 'title-pixel-master',
    type: 'title',
    name: 'Pixel-Meister',
    description: 'Künstler, Sprite-Profi und Retro-Design-Legende.',
    icon: '🎨',
    price: 240,
    rarity: 'gold',
    badgeColor: '#f472b6',
  },
  {
    id: 'title-og-2026',
    type: 'title',
    name: 'OG 2026 Legende',
    description: 'War schon im historischen mich.io-Jahr 2026 dabei!',
    icon: '🏆',
    price: 390,
    requiredBankTier: 'black',
    rarity: 'platinum',
    badgeColor: '#facc15',
  },

  // --- GLOWING NAMES ---
  {
    id: 'glow-cyber',
    type: 'name_glow',
    name: 'Cyber-Gradient Name',
    description: 'Dein Name leuchtet in einem schimmernden Pink-Cyan Farbverlauf.',
    icon: '🌈',
    price: 250,
    rarity: 'gold',
    glowClass: 'bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent font-black',
  },
  {
    id: 'glow-gold',
    type: 'name_glow',
    name: '24K Gold-Glanz Name',
    description: 'Luxuriöser goldener Schimmer über deinem Benutzernamen.',
    icon: '✨',
    price: 350,
    requiredBankTier: 'gold',
    rarity: 'platinum',
    glowClass: 'bg-gradient-to-r from-amber-200 via-yellow-400 to-orange-400 bg-clip-text text-transparent font-black',
  },
  {
    id: 'glow-matrix',
    type: 'name_glow',
    name: 'Matrix-Neon Name',
    description: 'Giftgrünes Hacker-Leuchten für deinen Nickname.',
    icon: '💻',
    price: 140,
    originalPrice: 200,
    discountBadge: '🔥 DEAL -30%',
    rarity: 'silver',
    glowClass: 'bg-gradient-to-r from-emerald-300 via-green-400 to-lime-300 bg-clip-text text-transparent font-black',
  },
  {
    id: 'glow-inferno',
    type: 'name_glow',
    name: 'Lava-Glut Name',
    description: 'Feuriger Rot-Orange-Gold Verlauf über deinem Namen.',
    icon: '🔥',
    price: 260,
    rarity: 'platinum',
    glowClass: 'bg-gradient-to-r from-red-400 via-orange-400 to-amber-300 bg-clip-text text-transparent font-black',
  },
  {
    id: 'glow-aurora',
    type: 'name_glow',
    name: 'Nordlicht-Aura Name',
    description: 'Magischer Grün-Cyan-Violett Farbverlauf wie echte Polarlichter.',
    icon: '🌌',
    price: 310,
    rarity: 'platinum',
    glowClass: 'bg-gradient-to-r from-emerald-300 via-cyan-300 to-violet-400 bg-clip-text text-transparent font-black',
  },
  {
    id: 'glow-bubblegum',
    type: 'name_glow',
    name: 'Candy-Pop Name',
    description: 'Verspielter Pink-Lila-Pastellverlauf für auffällige Profile.',
    icon: '🍬',
    price: 170,
    rarity: 'silver',
    glowClass: 'bg-gradient-to-r from-pink-300 via-fuchsia-400 to-purple-300 bg-clip-text text-transparent font-black',
  },
  {
    id: 'glow-thunder',
    type: 'name_glow',
    name: 'Donnerblitz Name',
    description: 'Hochspannungs-Gelb-Weiß-Cyan Verlauf mit Arcade-Power.',
    icon: '⚡',
    price: 240,
    rarity: 'gold',
    glowClass: 'bg-gradient-to-r from-yellow-200 via-amber-400 to-sky-300 bg-clip-text text-transparent font-black',
  },

  // --- GAME BACKGROUND THEMES (FOR EDITORS) ---
  {
    id: 'theme-synthwave',
    type: 'game_theme',
    name: 'Synthwave Horizon (Spiel-Theme)',
    description: 'Schaltet das leuchtende 80er-Synthwave Hintergrund-Theme für deine Spieleseiten im Editor frei!',
    icon: '🌆',
    price: 250,
    rarity: 'gold',
    previewBg: '#120624',
    previewAccent: '#f472b6',
  },
  {
    id: 'theme-matrix',
    type: 'game_theme',
    name: 'Matrix-Code (Spiel-Theme)',
    description: 'Schaltet das grüne Terminal-Scanline Hintergrund-Theme für deine Spieleseiten im Editor frei!',
    icon: '📟',
    price: 220,
    rarity: 'silver',
    previewBg: '#030b05',
    previewAccent: '#22c55e',
  },
  {
    id: 'theme-volcano',
    type: 'game_theme',
    name: 'Vulkan-Schmiede (Spiel-Theme)',
    description: 'Schaltet das feurige Lava-Hintergrund-Theme für deine Spieleseiten im Editor frei!',
    icon: '🌋',
    price: 280,
    rarity: 'platinum',
    previewBg: '#180705',
    previewAccent: '#f97316',
  },
  {
    id: 'theme-marvel',
    type: 'game_theme',
    name: 'Marvel (Spiel-Theme)',
    description: 'Schaltet das epische Rot-Gold Comic-Helden Hintergrund-Theme für deine Spieleseiten im Editor frei!',
    icon: '🛡️',
    price: 300,
    rarity: 'platinum',
    previewBg: '#1c0508',
    previewAccent: '#ed1d24',
  },
  {
    id: 'theme-tokyo-neon',
    type: 'game_theme',
    name: 'Tokyo Neon Night (Spiel-Theme)',
    description: 'Schaltet ein pulsierendes Nacht-Pink Tokyo-Hintergrund-Theme für deine Spieleseiten frei!',
    icon: '🗼',
    price: 260,
    requiredBankTier: 'gold',
    rarity: 'gold',
    previewBg: '#09061a',
    previewAccent: '#ec4899',
  },
  {
    id: 'theme-cyber-forest',
    type: 'game_theme',
    name: 'Cyber-Wald (Spiel-Theme)',
    description: 'Mystisches Dunkelgrün-Emerald-Theme für Survival-, Fantasy- & Adventure-Spiele.',
    icon: '🌲',
    price: 240,
    rarity: 'silver',
    previewBg: '#061a12',
    previewAccent: '#10b981',
  },
  {
    id: 'theme-desert-dune',
    type: 'game_theme',
    name: 'Goldene Wüste (Spiel-Theme)',
    description: 'Warmes Dünen-Gold Hintergrund-Theme für Renn-, Strategie- & Sandbox-Games.',
    icon: '🏜️',
    price: 220,
    rarity: 'silver',
    previewBg: '#1c1408',
    previewAccent: '#f59e0b',
  },
  {
    id: 'theme-deep-ocean',
    type: 'game_theme',
    name: 'Tiefsee-Labor (Spiel-Theme)',
    description: 'Düsteres Ozean-Cyan Theme für Sci-Fi-, Horror- & Unterwasser-Welten.',
    icon: '🌊',
    price: 290,
    requiredBankTier: 'platinum',
    rarity: 'platinum',
    previewBg: '#04141d',
    previewAccent: '#06b6d4',
  },

  // --- PLAYER & XP GADGETS ---
  {
    id: 'gadget-crt',
    type: 'gadget',
    name: 'Retro CRT-Filter (Player)',
    description: 'Schaltet im Web-Game-Player einen echten 90er-Röhrenmonitor-Button frei!',
    icon: '📺',
    price: 180,
    rarity: 'gold',
  },
  {
    id: 'gadget-2xp',
    type: 'gadget',
    name: '2x XP-Booster (24h)',
    description: 'Verdoppelt alle Gamer-XP bei Trophäen für die nächsten 24 Stunden!',
    icon: '⚡',
    price: 120,
    rarity: 'silver',
  },

  // --- GAME BOOSTS ---
  {
    id: 'boost-24h',
    type: 'boost',
    name: 'Spiel-Boost (Startseite)',
    description: 'Verleiht einem Spiel deiner Wahl ein leuchtendes 🚀 BOOSTED-Abzeichen und pusht es nach oben!',
    icon: '🚀',
    price: 200,
    rarity: 'gold',
  },

  // --- ANIMATED PROFILE PARTICLE EFFECTS ---
  {
    id: 'effect-stars',
    type: 'profile_effect',
    name: 'Sternenfunken-Schleier',
    description: 'Animierte Polarsterne schweben glitzernd über deine Profil- & Vorschaukarte.',
    icon: '✨',
    price: 190,
    rarity: 'silver',
    effectKind: 'stars',
  },
  {
    id: 'effect-matrix',
    type: 'profile_effect',
    name: 'Matrix-Code-Regen',
    description: 'Leuchtend grüne Hacker-Symbole rieseln über dein Creator-Profil.',
    icon: '💻',
    price: 240,
    rarity: 'gold',
    effectKind: 'matrix',
  },
  {
    id: 'effect-gold',
    type: 'profile_effect',
    name: 'Goldstaub-Sturm',
    description: 'Funkelnde Gold-Partikel & Münzen regnen exklusiv über deine Profilkarte.',
    icon: '🪙',
    price: 320,
    rarity: 'platinum',
    effectKind: 'gold',
  },
  {
    id: 'effect-sakura',
    type: 'profile_effect',
    name: 'Kirschblüten-Brise',
    description: 'Zarte rosa Blütenblätter treiben animiert durch dein Profil-Layout.',
    icon: '🌸',
    price: 260,
    rarity: 'gold',
    effectKind: 'sakura',
  },

  // --- BUYABLE SOUND PACKS ---
  {
    id: 'sound-8bit',
    type: 'sound_pack',
    name: '8-Bit Arcade-Chime',
    description: 'Klassischer Retro-Handheld Münz- und Bestätigungs-Sound.',
    icon: '🕹️',
    price: 110,
    rarity: 'bronze',
    soundPackId: 'retro',
  },
  {
    id: 'sound-scifi',
    type: 'sound_pack',
    name: 'Sci-Fi Laser-Synth',
    description: 'Futuristischer Neon-Synth-Klang für jede Belohnung & jeden Klick.',
    icon: '🛸',
    price: 150,
    rarity: 'silver',
    soundPackId: 'scifi',
  },
  {
    id: 'sound-piano',
    type: 'sound_pack',
    name: 'Klavier-Akkord Deluxe',
    description: 'Warmer, kristallklarer Dur-Dreiklang wie im Edel-Menü.',
    icon: '🎹',
    price: 180,
    rarity: 'gold',
    soundPackId: 'piano',
  },

  // --- DOOMSDAY × MICH.IO EVENT DROP ---
  {
    id: 'frame-doomsday-emerald',
    type: 'frame',
    name: 'Emerald Doom-Aura',
    description: 'Event-Rahmen in Smaragdgrün & Metall-Gold aus dem Multiversum.',
    icon: '🛡️',
    price: 360,
    isDoomEvent: true,
    rarity: 'platinum',
    frameClass: 'ring-4 ring-emerald-400 shadow-[0_0_32px_rgba(16,185,129,0.95),0_0_14px_rgba(250,204,21,0.8)] animate-pulse',
  },
  {
    id: 'effect-doomsday-rift',
    type: 'profile_effect',
    name: 'Multiverse-Rift Partikel',
    description: 'Animierte Smaragd-Blitze & goldene Rift-Funken über dein Profil.',
    icon: '💚',
    price: 320,
    isDoomEvent: true,
    rarity: 'platinum',
    effectKind: 'doomsday_rift',
  },
  {
    id: 'sound-doom-synth',
    type: 'sound_pack',
    name: 'Doom-Synth Sound-Pack',
    description: 'Dramatischer, tiefer Event-Synth-Akkord für jede Belohnung.',
    icon: '⚡',
    price: 220,
    isDoomEvent: true,
    rarity: 'gold',
    soundPackId: 'doom_synth',
  },
  {
    id: 'title-multiverse-champion',
    type: 'title',
    name: 'Multiverse-Champion',
    description: 'Exklusiver Event-Titel zum Doomsday × mich.io Special!',
    icon: '👑',
    price: 290,
    isDoomEvent: true,
    rarity: 'platinum',
    badgeColor: '#10b981',
  },
  {
    id: 'theme-doomsday',
    type: 'game_theme',
    name: 'Doomsday (Spiel-Theme)',
    description: 'Dunkles Smaragdgrün-Gold Event-Theme für deine Spieleseiten im Editor!',
    icon: '🟢',
    price: 280,
    isDoomEvent: true,
    rarity: 'platinum',
    previewBg: '#06110c',
    previewAccent: '#10b981',
  },

  // --- IRON MAN × MICH.IO (STARK LABS) EVENT DROP ---
  {
    id: 'frame-iron-arc-reactor',
    type: 'frame',
    name: 'Arc-Reactor Avatar-Rahmen',
    description: 'Pulsierender Cyan-Gold-Rot Reaktor-Rahmen direkt aus den Stark Labs!',
    icon: '⬡',
    price: 380,
    isIronManEvent: true,
    rarity: 'platinum',
    frameClass: 'ring-4 ring-cyan-300 shadow-[0_0_32px_rgba(34,211,238,0.95),0_0_16px_rgba(239,68,68,0.85)] animate-pulse',
  },
  {
    id: 'effect-iron-jarvis-hud',
    type: 'profile_effect',
    name: 'J.A.R.V.I.S. HUD-Partikel',
    description: 'Animierte Arc-Hexagone, rote Repulsor-Funken & Gold-Energie auf deinem Profil.',
    icon: '🔴',
    price: 340,
    isIronManEvent: true,
    rarity: 'platinum',
    effectKind: 'iron_man_arc',
  },
  {
    id: 'glow-iron-repulsor',
    type: 'name_glow',
    name: 'Repulsor Name-Glow',
    description: 'Leuchtender Rot-Gold-Cyan Farbverlauf für deinen Profilnamen!',
    icon: '⚡',
    price: 310,
    isIronManEvent: true,
    rarity: 'platinum',
    glowClass: 'bg-gradient-to-r from-red-500 via-amber-300 to-cyan-300 bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]',
  },
  {
    id: 'title-mark-85',
    type: 'title',
    name: 'Stark Certified (Mark 85)',
    description: 'Exklusiver Event-Titel zum Iron Man × mich.io Crossover!',
    icon: '🦾',
    price: 290,
    isIronManEvent: true,
    rarity: 'platinum',
    badgeColor: '#ef4444',
  },
  {
    id: 'theme-stark-labs',
    type: 'game_theme',
    name: 'Stark Labs (Spiel-Theme)',
    description: 'Dunkles Rot-Gold-Cyan High-Tech Theme für deine Spieleseiten im Editor!',
    icon: '🔥',
    price: 280,
    isIronManEvent: true,
    rarity: 'platinum',
    previewBg: '#160707',
    previewAccent: '#ef4444',
  },

  // --- NEUE ANGEBOTE & VIP-BANK-KOLLEKTION ---
  {
    id: 'frame-silver-chrome',
    type: 'frame',
    name: 'Chrom-Stahl Rahmen',
    description: 'Gebürsteter Silber-Look passend zur mich.io Silber Card.',
    icon: '🪙',
    price: 190,
    originalPrice: 280,
    discountBadge: '-32%',
    requiredBankTier: 'silver',
    rarity: 'silver',
    frameClass: 'ring-2 ring-slate-200 shadow-[0_0_20px_rgba(226,232,240,0.75)]',
  },
  {
    id: 'title-bank-boss',
    type: 'title',
    name: 'Tresor-Boss',
    description: 'Zeigt jedem auf deinem Profil, dass deine Zinsen arbeiten!',
    icon: '🏦',
    price: 240,
    requiredBankTier: 'gold',
    rarity: 'gold',
    badgeColor: '#fbbf24',
  },
  {
    id: 'frame-black-obsidian',
    type: 'frame',
    name: 'Obsidian Black-Card Rahmen',
    description: 'Ultra-exklusiver schwarzer Karbon-Rahmen mit giftgrüner Steam-Kante.',
    icon: '🖤',
    price: 690,
    requiredBankTier: 'black',
    rarity: 'platinum',
    frameClass: 'ring-4 ring-[#beee11] shadow-[0_0_36px_rgba(190,238,17,0.85),0_0_16px_rgba(0,0,0,0.95)]',
  },
  {
    id: 'glow-obsidian-lime',
    type: 'name_glow',
    name: 'Obsidian-Lime Elite Glow',
    description: 'Scharfer Weiß-zu-Lime Verlauf — exklusiv für Black Card Inhaber.',
    icon: '💳',
    price: 540,
    requiredBankTier: 'black',
    rarity: 'platinum',
    glowClass: 'bg-gradient-to-r from-white via-[#beee11] to-emerald-400 bg-clip-text text-transparent font-black drop-shadow-[0_0_12px_rgba(190,238,17,0.85)]',
  },
  {
    id: 'title-black-card-vip',
    type: 'title',
    name: 'Black Card Elite',
    description: 'Nur für die reichsten mich.io-Konten (200.000+ 🪙 im Tresor).',
    icon: '💎',
    price: 500,
    requiredBankTier: 'black',
    rarity: 'platinum',
    badgeColor: '#beee11',
  },
  {
    id: 'frame-acid-pulse',
    type: 'frame',
    name: 'Acid-Cyan Blitz-Ring',
    description: 'Greller Cyan-Grün Pulsrahmen für echte Esports- & Turnier-Spieler.',
    icon: '⚡',
    price: 175,
    originalPrice: 260,
    discountBadge: '-33%',
    rarity: 'gold',
    frameClass: 'ring-2 ring-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.85)]',
  },
  {
    id: 'glow-vapor-sunset',
    type: 'name_glow',
    name: 'Vaporwave Sunset Glow',
    description: 'Orange-Pink-Violett Sommer-Verlauf für deinen Nicknamen.',
    icon: '🌅',
    price: 195,
    rarity: 'gold',
    glowClass: 'bg-gradient-to-r from-orange-400 via-pink-500 to-violet-400 bg-clip-text text-transparent font-black',
  },
  {
    id: 'title-workshop-hero',
    type: 'title',
    name: 'Mod-Legende',
    description: 'Für alle Creator, die Mods, Maps & Skins im /workshop bauen!',
    icon: '🔧',
    price: 160,
    rarity: 'silver',
    badgeColor: '#66c0f4',
  },
  {
    id: 'title-cup-winner',
    type: 'title',
    name: 'Cup-Champion',
    description: 'Offizieller Turnier- & Highscore-Jäger Titel.',
    icon: '🏆',
    price: 220,
    rarity: 'gold',
    badgeColor: '#facc15',
  },
  {
    id: 'theme-emerald-arcade',
    type: 'game_theme',
    name: 'Emerald Arcade (Spiel-Theme)',
    description: 'Dunkles Smaragd-Schwarz Theme mit Neon-Kanten für deine Games.',
    icon: '🟢',
    price: 190,
    originalPrice: 290,
    discountBadge: '-34%',
    rarity: 'gold',
    previewBg: '#041712',
    previewAccent: '#34d399',
  },
  {
    id: 'theme-midnight-steam',
    type: 'game_theme',
    name: 'Midnight Steam (Spiel-Theme)',
    description: 'Klassisches Tiefblau-Stahl Theme im authentischen Steam-Client-Look.',
    icon: '🎮',
    price: 150,
    rarity: 'silver',
    previewBg: '#0e141b',
    previewAccent: '#66c0f4',
  },
  {
    id: 'theme-obsidian-gold',
    type: 'game_theme',
    name: 'Obsidian Gold (Spiel-Theme)',
    description: 'Ultra-edles Mattschwarz-Gold VIP-Theme — exklusiv mit Platin Card!',
    icon: '👑',
    price: 390,
    requiredBankTier: 'platinum',
    rarity: 'platinum',
    previewBg: '#08080a',
    previewAccent: '#fbbf24',
  },

  // --- MINECRAFT DE × MICH.IO EVENT DROP ---
  {
    id: 'frame-mc-emerald',
    type: 'frame',
    name: 'Emerald-Block Avatar-Rahmen',
    description: 'Leuchtender Smaragd- & Creeper-Grün Rahmen zum Minecraft DE × mich.io Event!',
    icon: '⛏️',
    price: 320,
    isMinecraftEvent: true,
    rarity: 'platinum',
    frameClass: 'ring-4 ring-[#55ff55] shadow-[0_0_30px_rgba(85,255,85,0.85),0_0_12px_rgba(16,185,129,0.9)] animate-pulse',
  },
  {
    id: 'effect-mc-blocks',
    type: 'profile_effect',
    name: 'XP-Orb & Block-Partikel',
    description: 'Schwebende Pixel-Blöcke & leuchtende XP-Orbs über deinem Profil.',
    icon: '🟩',
    price: 290,
    isMinecraftEvent: true,
    rarity: 'platinum',
    effectKind: 'mc_blocks',
  },
  {
    id: 'glow-mc-redstone',
    type: 'name_glow',
    name: 'Redstone Name-Glow',
    description: 'Glühender Redstone-Rot-Orange Farbverlauf für deinen Profilnamen.',
    icon: '🔴',
    price: 260,
    isMinecraftEvent: true,
    rarity: 'gold',
    glowClass: 'bg-gradient-to-r from-red-500 via-orange-400 to-lime-300 bg-clip-text text-transparent font-black drop-shadow-[0_0_10px_rgba(239,68,68,0.85)]',
  },
  {
    id: 'title-mc-block-master',
    type: 'title',
    name: 'Block-Meister',
    description: 'Exklusiver Event-Titel zur Minecraft DE × mich.io Kooperation!',
    icon: '🧱',
    price: 240,
    isMinecraftEvent: true,
    rarity: 'platinum',
    badgeColor: '#55ff55',
  },
  {
    id: 'theme-mc-overworld',
    type: 'game_theme',
    name: 'Overworld-Craft (Spiel-Theme)',
    description: 'Sattes Smaragd- & Erd-Palette Theme für deine Spieleseiten im Editor!',
    icon: '🌲',
    price: 270,
    isMinecraftEvent: true,
    rarity: 'platinum',
    previewBg: '#0b1a0d',
    previewAccent: '#55ff55',
  },

  // --- WINTERFEST-TRESOR (60-MINUTEN-COMEBACK · 27.12.2026 23:30–00:30) ---
  {
    id: 'frame-frost-crystal',
    type: 'frame',
    name: 'Eis-Kristall-Rahmen',
    description: 'Funkelnder Frost-Rahmen mit polarblauem Leuchten.',
    icon: '❄️',
    price: 240,
    isWinterfestVault: true,
    rarity: 'gold',
    frameClass: 'ring-2 ring-sky-300 shadow-[0_0_22px_rgba(125,211,252,0.9)]',
  },
  {
    id: 'frame-santa',
    type: 'frame',
    name: 'Nikolaus-Festglanz',
    description: 'Limitierter Weihnachts-Rahmen in festlichem Rot & Gold.',
    icon: '🎅',
    price: 180,
    isWinterfestVault: true,
    rarity: 'gold',
    frameClass: 'ring-2 ring-red-400 shadow-[0_0_24px_rgba(248,113,113,0.9)]',
  },
  {
    id: 'frame-snowman',
    type: 'frame',
    name: 'Schneemann-Frost-Rahmen',
    description: 'Frostiger Winter-Rahmen mit funkelndem Schneeflocken-Schimmer.',
    icon: '⛄',
    price: 220,
    isWinterfestVault: true,
    rarity: 'gold',
    frameClass: 'ring-2 ring-sky-300 shadow-[0_0_24px_rgba(125,211,252,0.9)]',
  },
  {
    id: 'title-advent',
    type: 'title',
    name: '1. Advent Pionier',
    description: 'Limitierter Weihnachts-Titel zum 1. Advent.',
    icon: '🕯️',
    price: 120,
    isWinterfestVault: true,
    rarity: 'silver',
    badgeColor: '#fbbf24',
  },
  {
    id: 'title-winter-king',
    type: 'title',
    name: 'Frost-Meister',
    description: 'Eiskalter Ehrentitel für Winter-Veteranen.',
    icon: '❄️',
    price: 160,
    isWinterfestVault: true,
    rarity: 'gold',
    badgeColor: '#7dd3fc',
  },
  {
    id: 'glow-xmas',
    type: 'name_glow',
    name: 'Weihnachts-Stern Name',
    description: 'Festlicher Weihnachts-Glow für deinen Benutzernamen.',
    icon: '🎄',
    price: 250,
    isWinterfestVault: true,
    rarity: 'gold',
    glowClass: 'bg-gradient-to-r from-red-300 via-amber-200 to-emerald-300 bg-clip-text text-transparent font-black',
  },
  {
    id: 'glow-ice',
    type: 'name_glow',
    name: 'Polar-Eis Name',
    description: 'Kristallblauer Eis-Farbverlauf für deinen Namen.',
    icon: '❄️',
    price: 220,
    isWinterfestVault: true,
    rarity: 'gold',
    glowClass: 'bg-gradient-to-r from-sky-200 via-cyan-300 to-blue-400 bg-clip-text text-transparent font-black',
  },
  {
    id: 'theme-arctic',
    type: 'game_theme',
    name: 'Polar-Eiswelt (Spiel-Theme)',
    description: 'Schaltet das eisblaue Polar-Hintergrund-Theme für deine Spieleseiten im Editor frei!',
    icon: '🏔️',
    price: 250,
    isWinterfestVault: true,
    rarity: 'gold',
    previewBg: '#061426',
    previewAccent: '#38bdf8',
  },
  {
    id: 'sound-jingle',
    type: 'sound_pack',
    name: 'Weihnachts-Glöckchen',
    description: 'Festlicher Winter-Glockenklang passend zur Adventszeit.',
    icon: '🔔',
    price: 160,
    isWinterfestVault: true,
    rarity: 'gold',
    soundPackId: 'jingle',
  },
  {
    id: 'frame-xmas-reindeer-gold',
    type: 'frame',
    name: 'Goldener Rentier-Rahmen',
    description: 'Animierter Rot-Gold-Platin Rahmen exklusiv aus dem Winterfest-Tresor!',
    icon: '🦌',
    price: 300,
    isWinterfestVault: true,
    rarity: 'platinum',
    frameClass: 'ring-4 ring-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.95),0_0_16px_rgba(220,38,38,0.85)] animate-pulse',
  },
  {
    id: 'effect-xmas-gold',
    type: 'profile_effect',
    name: 'Heiligabend-Partikel',
    description: 'Goldene Sterne, Schneeflocken & Tannen glitzern über dein Profil.',
    icon: '🎄',
    price: 280,
    isWinterfestVault: true,
    rarity: 'platinum',
    effectKind: 'xmas_gold',
  },
  {
    id: 'sound-sleigh-bells',
    type: 'sound_pack',
    name: 'Glöckchen-Sound-Pack',
    description: 'Festliche Schlitten-Glocken bei jeder Coin-Belohnung & jedem Klick.',
    icon: '🎅',
    price: 200,
    isWinterfestVault: true,
    rarity: 'gold',
    soundPackId: 'sleigh_bells',
  },

  // --- SILVESTER 2027 LIVE-EVENT (31.12.2026 15:00 – 01.01.2027 16:00) ---
  {
    id: 'frame-silvester-2027',
    type: 'frame',
    name: 'Feuerwerk-Gold Avatar-Rahmen',
    description: 'Exklusiver Silvester-Rahmen in Gold, Magenta & Cyan — nur bis 01.01.2027 16:00 Uhr!',
    icon: '🎆',
    price: 350,
    isSilvesterEvent: true,
    rarity: 'platinum',
    frameClass: 'ring-4 ring-amber-300 shadow-[0_0_34px_rgba(251,191,36,0.95),0_0_16px_rgba(232,121,249,0.85)] animate-pulse',
  },
  {
    id: 'effect-silvester-fireworks',
    type: 'profile_effect',
    name: 'Silvester-Raketen Partikel',
    description: 'Funkelndes Gold-, Pink- & Cyan-Feuerwerk über deinem Profil!',
    icon: '🎇',
    price: 320,
    isSilvesterEvent: true,
    rarity: 'platinum',
    effectKind: 'silvester_fireworks',
  },
  {
    id: 'glow-silvester-midnight',
    type: 'name_glow',
    name: 'Midnight-2027 Name-Glow',
    description: 'Schillernder Gold-Fuchsia-Cyan Neujahrs-Verlauf für deinen Usernamen.',
    icon: '✨',
    price: 290,
    isSilvesterEvent: true,
    rarity: 'platinum',
    glowClass: 'bg-gradient-to-r from-amber-200 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent font-black drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]',
  },
  {
    id: 'title-silvester-2027',
    type: 'title',
    name: 'Neujahrs-Legende 2027',
    description: 'Exklusiver Titel vom offiziellen mich.io Silvester Live-Event!',
    icon: '🥂',
    price: 260,
    isSilvesterEvent: true,
    rarity: 'platinum',
    badgeColor: '#fbbf24',
  },
  {
    id: 'theme-silvester-skyline',
    type: 'game_theme',
    name: 'Silvester-Skyline (Spiel-Theme)',
    description: 'Festliches Mitternachts-Gold-Violett Theme für deine Spieleseiten!',
    icon: '🌃',
    price: 280,
    isSilvesterEvent: true,
    rarity: 'platinum',
    previewBg: '#0f071f',
    previewAccent: '#fbbf24',
  },
  // --- 1/1 EXKLUSIV: NULLPUNKT (FORTNITE) VOLL-PACK FÜR @TIMADMIN ---
  {
    id: 'frame-nullpunkt-tim',
    type: 'frame',
    name: 'Nullpunkt Avatar-Rahmen (1/1)',
    description: 'Exklusiver Fortnite Zero-Point Energie-Ring — 1/1 nur für @TimADMIN!',
    icon: '⭕',
    price: 0,
    realMoneyOnly: true,
    exclusiveFor: 'timadmin',
    rarity: 'platinum',
    frameClass: 'border-[3px] border-white ring-4 ring-cyan-300 shadow-[0_0_36px_rgba(56,189,248,0.95),0_0_24px_rgba(168,85,247,0.85)] animate-pulse',
  },
  {
    id: 'glow-nullpunkt-tim',
    type: 'name_glow',
    name: 'Zero-Point Name-Glow (1/1)',
    description: 'Leuchtender Weiß→Cyan→Violett Nullpunkt-Verlauf — 1/1 nur für @TimADMIN!',
    icon: '✨',
    price: 0,
    realMoneyOnly: true,
    exclusiveFor: 'timadmin',
    rarity: 'platinum',
    glowClass: 'bg-gradient-to-r from-white via-cyan-200 to-purple-300 bg-clip-text text-transparent font-black drop-shadow-[0_0_16px_rgba(103,232,249,0.95)]',
  },
  {
    id: 'title-nullpunkt-tim',
    type: 'title',
    name: 'Nullpunkt-Wächter',
    description: 'Offizieller 1/1 Titel aus dem Fortnite × mich.io Nullpunkt-Pack.',
    icon: '◉',
    price: 0,
    realMoneyOnly: true,
    exclusiveFor: 'timadmin',
    rarity: 'platinum',
    badgeColor: '#67e8f9',
  },
  {
    id: 'effect-nullpunkt-tim',
    type: 'profile_effect',
    name: 'Nullpunkt Rift-Partikel (1/1)',
    description: 'Schwebende Zero-Point Energie-Orbs & Rift-Splitter über deinem Profil.',
    icon: '◈',
    price: 0,
    realMoneyOnly: true,
    exclusiveFor: 'timadmin',
    rarity: 'platinum',
    effectKind: 'zero_point',
  },
  {
    id: 'theme-nullpunkt-tim',
    type: 'game_theme',
    name: 'Nullpunkt Spiel-Theme (1/1)',
    description: 'Kosmischer Zero-Point Hintergrund für deine Spieleseiten & Spind-Vorschau.',
    icon: '🌌',
    price: 0,
    realMoneyOnly: true,
    exclusiveFor: 'timadmin',
    rarity: 'platinum',
    previewBg: '#111847',
    previewAccent: '#67e8f9',
  },
  // --- MINEBLOCK × MICH.IO WELLE 3 (60 MINUTEN EXKLUSIV-DROP) ---
  {
    id: 'frame-mb-w3-rift',
    type: 'frame',
    name: 'Bruch-Block Rahmen (W3)',
    description: 'Limitierter MineBlock × mich.io Welle 3 Avatar-Rahmen mit Violett-Emerald-Rift.',
    icon: '🧱',
    price: 280,
    isMineblockWave3: true,
    rarity: 'platinum',
    frameClass: 'border-2 border-violet-300 ring-2 ring-emerald-400 shadow-[0_0_24px_rgba(139,92,246,0.85),0_0_14px_rgba(52,211,153,0.7)]',
  },
  {
    id: 'glow-mb-w3-crystal',
    type: 'name_glow',
    name: 'End-Crystal Name-Glow (W3)',
    description: 'Pulsierender Violett-Cyan-Emerald Verlauf für deinen Usernamen (Welle 3).',
    icon: '💎',
    price: 260,
    isMineblockWave3: true,
    rarity: 'platinum',
    glowClass: 'bg-gradient-to-r from-violet-300 via-cyan-200 to-emerald-300 bg-clip-text text-transparent font-black drop-shadow-[0_0_12px_rgba(167,139,250,0.9)]',
  },
  {
    id: 'effect-mb-w3-fracture',
    type: 'profile_effect',
    name: 'Bruch-Partikel (W3)',
    description: 'Schwebende MineBlock-Bruchblöcke in Violett, Cyan & Emerald über deinem Profil.',
    icon: '◈',
    price: 310,
    isMineblockWave3: true,
    rarity: 'platinum',
    effectKind: 'mb_wave3_rift',
  },
  {
    id: 'title-mb-w3-veteran',
    type: 'title',
    name: 'MineBlock Veteran (W3)',
    description: 'Exklusiver Titel aus der 60-Minuten Welle 3 Kooperation.',
    icon: '⚔️',
    price: 220,
    isMineblockWave3: true,
    rarity: 'gold',
    badgeColor: '#34d399',
  },
  {
    id: 'theme-mb-w3-bruch',
    type: 'game_theme',
    name: 'Der Bruch (W3 Theme)',
    description: 'Dunkles Obsidian-Violett-Emerald Theme für deinen Spind & Spieleseiten.',
    icon: '🌌',
    price: 290,
    isMineblockWave3: true,
    rarity: 'platinum',
    previewBg: '#120826',
    previewAccent: '#34d399',
  },
];

export const TIMADMIN_NULLPUNKT_ITEM_IDS = [
  'frame-nullpunkt-tim',
  'glow-nullpunkt-tim',
  'title-nullpunkt-tim',
  'effect-nullpunkt-tim',
  'theme-nullpunkt-tim',
];

const BALANCE_KEY = 'mich_coins_balance_v1';
const INVENTORY_KEY = 'mich_shop_inventory_v1';
const EQUIPPED_KEY = 'mich_shop_equipped_v1';
const DAILY_CLAIM_KEY = 'mich_daily_claim_v1';
const BOOSTED_GAMES_KEY = 'mich_boosted_games_v1';

// Play active Sound Pack chime (default B5 -> E6 or equipped Sound Pack)
export function playCoinSound(overrideSoundPackId?: SoundPackKind) {
  if (typeof window === 'undefined') return;
  try {
    const rawSettings = localStorage.getItem('mich_user_settings_v1');
    if (rawSettings && JSON.parse(rawSettings)?.soundEffectsEnabled === false) {
      return;
    }
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    let pack: SoundPackKind = overrideSoundPackId || 'retro';
    if (!overrideSoundPackId) {
      const eq = getEquippedCosmetics();
      const equippedSound = SHOP_ITEMS.find((i) => i.id === eq.soundPackId);
      if (equippedSound?.soundPackId) pack = equippedSound.soundPackId;
    }

    const startTime = ctx.currentTime;
    const notesByPack: Record<
      SoundPackKind,
      { freqs: number[]; type: OscillatorType; step: number; dur: number }
    > = {
      retro: { freqs: [987.77, 1318.51], type: 'square', step: 0.08, dur: 0.28 },
      scifi: { freqs: [520, 780, 1240], type: 'sawtooth', step: 0.06, dur: 0.22 },
      piano: { freqs: [523.25, 659.25, 783.99, 1046.5], type: 'triangle', step: 0.065, dur: 0.36 },
      jingle: { freqs: [1318.51, 1318.51, 1567.98, 2093.0], type: 'sine', step: 0.09, dur: 0.35 },
      sleigh_bells: { freqs: [1567.98, 1975.53, 2349.32, 2637.02, 2093.0], type: 'sine', step: 0.07, dur: 0.4 },
      doom_synth: { freqs: [196.0, 233.08, 293.66, 392.0], type: 'sawtooth', step: 0.09, dur: 0.48 },
    };
    const cfg = notesByPack[pack] || notesByPack.retro;

    cfg.freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = cfg.type;
      const offset = idx * cfg.step;
      const duration = idx === cfg.freqs.length - 1 ? cfg.dur : cfg.step + 0.03;

      osc.frequency.setValueAtTime(freq, startTime + offset);
      gain.gain.setValueAtTime(0.08, startTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + offset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime + offset);
      osc.stop(startTime + offset + duration + 0.02);
    });
  } catch {
    // Ignore audio context block
  }
}

function dispatchCoinsUpdate() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('mich-coins-updated'));
}

export function getCoinsBalance(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(BALANCE_KEY);
    if (raw === null) {
      // First-time init: 50 Starter Coins (throttled) + retroactive coins for already unlocked achievements!
      let starter = 50;
      const unlocked = getUnlockedAchievements();
      const all = getAllAchievements();
      unlocked.forEach((u) => {
        const ach = all.find((a) => a.id === u.id);
        if (ach) {
          starter += COIN_REWARDS_BY_RARITY[ach.rarity] || 25;
        }
      });
      localStorage.setItem(BALANCE_KEY, String(starter));
      return starter;
    }
    return Math.max(0, parseInt(raw, 10) || 0);
  } catch {
    return 100;
  }
}

export function addCoins(amount: number): number {
  if (typeof window === 'undefined') return 0;
  const current = getCoinsBalance();
  const next = current + Math.max(0, amount);
  localStorage.setItem(BALANCE_KEY, String(next));
  dispatchCoinsUpdate();
  return next;
}

export function spendCoins(amount: number): { success: boolean; balance: number } {
  if (typeof window === 'undefined') return { success: false, balance: 0 };
  const cost = Math.max(0, Math.round(amount));
  const current = getCoinsBalance();
  if (current < cost) {
    return { success: false, balance: current };
  }
  const next = current - cost;
  localStorage.setItem(BALANCE_KEY, String(next));
  dispatchCoinsUpdate();
  return { success: true, balance: next };
}

export function getOwnedItemIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(INVENTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getEquippedCosmetics(): {
  frameId: string | null;
  titleId: string | null;
  nameGlowId: string | null;
  profileEffectId: string | null;
  soundPackId: string | null;
  gameThemeId: string | null;
} {
  const empty = {
    frameId: null,
    titleId: null,
    nameGlowId: null,
    profileEffectId: null,
    soundPackId: null,
    gameThemeId: null,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(EQUIPPED_KEY);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

export function getEquippedFrameItem(): ShopItem | null {
  const eq = getEquippedCosmetics();
  if (!eq.frameId) return null;
  return SHOP_ITEMS.find((i) => i.id === eq.frameId) || null;
}

export function getEquippedTitleItem(): ShopItem | null {
  const eq = getEquippedCosmetics();
  if (!eq.titleId) return null;
  return SHOP_ITEMS.find((i) => i.id === eq.titleId) || null;
}

export function getEquippedNameGlowItem(): ShopItem | null {
  const eq = getEquippedCosmetics();
  if (!eq.nameGlowId) return null;
  return SHOP_ITEMS.find((i) => i.id === eq.nameGlowId) || null;
}

export function getEquippedProfileEffectItem(): ShopItem | null {
  const eq = getEquippedCosmetics();
  if (!eq.profileEffectId) return null;
  return SHOP_ITEMS.find((i) => i.id === eq.profileEffectId) || null;
}

export function getEquippedSoundPackItem(): ShopItem | null {
  const eq = getEquippedCosmetics();
  if (!eq.soundPackId) return null;
  return SHOP_ITEMS.find((i) => i.id === eq.soundPackId) || null;
}

export function hasCrtFilterUnlocked(): boolean {
  return getOwnedItemIds().includes('gadget-crt');
}

export function isXpBoostActive(): boolean {
  if (typeof window === 'undefined') return false;
  const until = Number(localStorage.getItem('mich_2xp_until_v1') || '0');
  return until > Date.now();
}

export function buyShopItem(itemId: string): { success: boolean; error?: string } {
  if (typeof window === 'undefined') return { success: false, error: 'Nur im Browser verfügbar' };
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { success: false, error: 'Item nicht gefunden' };

  const owned = getOwnedItemIds();
  if (item.type !== 'boost' && owned.includes(itemId)) {
    return { success: false, error: 'Du besitzt dieses Item bereits!' };
  }

  const price = getEffectiveShopPrice(item);
  const balance = getCoinsBalance();
  if (balance < price) {
    return {
      success: false,
      error: `Nicht genug MichCoins! Du brauchst ${price} 🪙 (aktuell: ${balance} 🪙).`,
    };
  }

  // Deduct coins
  const newBalance = balance - price;
  localStorage.setItem(BALANCE_KEY, String(newBalance));

  if (item.id === 'gadget-2xp') {
    const until = Date.now() + 24 * 60 * 60 * 1000;
    localStorage.setItem('mich_2xp_until_v1', String(until));
  } else if (item.type !== 'boost') {
    const updatedOwned = [...owned, itemId];
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(updatedOwned));
    // Auto-equip newly purchased cosmetic
    equipShopItem(itemId);
  }

  playCoinSound();
  dispatchCoinsUpdate();
  return { success: true };
}

export const CART_BUNDLE_MIN_ITEMS = 3;
export const CART_BUNDLE_DISCOUNT_PERCENT = 15;

export function calculateCartPricing(itemIds: string[]): {
  items: ShopItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
} {
  const owned = getOwnedItemIds();
  const uniqueIds = Array.from(new Set(itemIds));
  const items = uniqueIds
    .map((id) => SHOP_ITEMS.find((i) => i.id === id))
    .filter(
      (i): i is ShopItem =>
        Boolean(i) && !i!.realMoneyOnly && i!.type !== 'boost' && !owned.includes(i!.id)
    );
  const subtotal = items.reduce((sum, item) => sum + getEffectiveShopPrice(item), 0);
  const qualifies = items.length >= CART_BUNDLE_MIN_ITEMS;
  const discountPercent = qualifies ? CART_BUNDLE_DISCOUNT_PERCENT : 0;
  const discountAmount = qualifies
    ? Math.round(subtotal * (CART_BUNDLE_DISCOUNT_PERCENT / 100))
    : 0;
  const total = Math.max(0, subtotal - discountAmount);
  return { items, subtotal, discountPercent, discountAmount, total };
}

export function purchaseCartItems(itemIds: string[]): {
  success: boolean;
  error?: string;
  count: number;
  total: number;
  discountAmount: number;
} {
  if (typeof window === 'undefined') {
    return { success: false, error: 'Browser erforderlich', count: 0, total: 0, discountAmount: 0 };
  }
  const pricing = calculateCartPricing(itemIds);
  if (pricing.items.length === 0) {
    return { success: false, error: 'Dein Warenkorb ist leer.', count: 0, total: 0, discountAmount: 0 };
  }

  const balance = getCoinsBalance();
  if (balance < pricing.total) {
    return {
      success: false,
      error: `Nicht genug MichCoins! Du brauchst ${pricing.total} 🪙 (aktuell: ${balance} 🪙).`,
      count: 0,
      total: pricing.total,
      discountAmount: pricing.discountAmount,
    };
  }

  localStorage.setItem(BALANCE_KEY, String(balance - pricing.total));
  const owned = getOwnedItemIds();
  const newOwned = Array.from(new Set([...owned, ...pricing.items.map((i) => i.id)]));
  localStorage.setItem(INVENTORY_KEY, JSON.stringify(newOwned));

  // Activate 2x XP if included; otherwise auto-equip cosmetics
  pricing.items.forEach((item) => {
    if (item.id === 'gadget-2xp') {
      const until = Date.now() + 24 * 60 * 60 * 1000;
      localStorage.setItem('mich_2xp_until_v1', String(until));
    } else if (item.type !== 'game_theme' && item.type !== 'gadget') {
      equipShopItem(item.id);
    }
  });

  playCoinSound();
  dispatchCoinsUpdate();
  return {
    success: true,
    count: pricing.items.length,
    total: pricing.total,
    discountAmount: pricing.discountAmount,
  };
}

export function getShopItemById(id: string | null | undefined): ShopItem | null {
  if (!id) return null;
  return SHOP_ITEMS.find((i) => i.id === id) || null;
}

export async function syncCosmeticsToProfile(frameId: string | null, titleId: string | null) {
  if (typeof window === 'undefined') return;
  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const userId = data?.user?.id;
    if (!userId) return;

    // Save local per-user cache
    localStorage.setItem(
      `mich_profile_cosmetics_${userId}`,
      JSON.stringify({ frameId, titleId })
    );

    // Sync to Supabase profiles table (ignores gracefully if columns not yet migrated)
    await supabase
      .from('profiles')
      .update({
        equipped_frame: frameId,
        equipped_title: titleId,
      })
      .eq('id', userId);
  } catch {
    // Ignore errors
  }
}

export function equipShopItem(itemId: string) {
  if (typeof window === 'undefined') return;
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return;

  const eq = getEquippedCosmetics();
  if (item.type === 'frame') {
    eq.frameId = eq.frameId === itemId ? null : itemId;
  } else if (item.type === 'title') {
    eq.titleId = eq.titleId === itemId ? null : itemId;
  } else if (item.type === 'name_glow') {
    eq.nameGlowId = eq.nameGlowId === itemId ? null : itemId;
  } else if (item.type === 'profile_effect') {
    eq.profileEffectId = eq.profileEffectId === itemId ? null : itemId;
  } else if (item.type === 'game_theme') {
    eq.gameThemeId = eq.gameThemeId === itemId ? null : itemId;
  } else if (item.type === 'sound_pack') {
    eq.soundPackId = eq.soundPackId === itemId ? null : itemId;
    if (eq.soundPackId && item.soundPackId) {
      playCoinSound(item.soundPackId);
    }
  }
  localStorage.setItem(EQUIPPED_KEY, JSON.stringify(eq));
  syncCosmeticsToProfile(eq.frameId, eq.titleId);
  dispatchCoinsUpdate();
}

export function getEquippedGameThemeItem(): ShopItem | null {
  const eq = getEquippedCosmetics();
  if (!eq.gameThemeId) return null;
  return SHOP_ITEMS.find((i) => i.id === eq.gameThemeId) || null;
}

export function grantItemsAndEquip(itemIds: string[]): void {
  if (typeof window === 'undefined' || !itemIds.length) return;
  const owned = getOwnedItemIds();
  const nextOwned = Array.from(new Set([...owned, ...itemIds]));
  localStorage.setItem(INVENTORY_KEY, JSON.stringify(nextOwned));

  const eq = getEquippedCosmetics();
  for (const id of itemIds) {
    const item = SHOP_ITEMS.find((i) => i.id === id);
    if (!item) continue;
    if (item.type === 'frame') eq.frameId = id;
    else if (item.type === 'title') eq.titleId = id;
    else if (item.type === 'name_glow') eq.nameGlowId = id;
    else if (item.type === 'profile_effect') eq.profileEffectId = id;
    else if (item.type === 'game_theme') eq.gameThemeId = id;
    else if (item.type === 'sound_pack') eq.soundPackId = id;
  }
  localStorage.setItem(EQUIPPED_KEY, JSON.stringify(eq));
  syncCosmeticsToProfile(eq.frameId, eq.titleId);
  playCoinSound();
  dispatchCoinsUpdate();
}

export function openMysteryBox(): {
  success: boolean;
  error?: string;
  rewardTitle?: string;
  rewardIcon?: string;
  coinsWon?: number;
  unlockedItem?: ShopItem | null;
} {
  if (typeof window === 'undefined') return { success: false, error: 'Browser erforderlich' };
  const BOX_PRICE = getEffectiveMysteryBoxPrice();
  const balance = getCoinsBalance();
  if (balance < BOX_PRICE) {
    return {
      success: false,
      error: `Du brauchst ${BOX_PRICE} 🪙 für die Glücks-Truhe (aktuell: ${balance} 🪙).`,
    };
  }

  let newBalance = balance - BOX_PRICE;
  const owned = getOwnedItemIds();
  const unownedCosmetics = SHOP_ITEMS.filter(
    (i) => !i.exclusiveFor && (i.type === 'frame' || i.type === 'title' || i.type === 'name_glow') && !owned.includes(i.id)
  );

  const roll = Math.random();
  let rewardTitle = '';
  let rewardIcon = '🪙';
  let coinsWon = 0;
  let unlockedItem: ShopItem | null = null;

  if (roll < 0.06) {
    // 6% Jackpot
    coinsWon = 500;
    rewardTitle = '🎰 MEGA-JACKPOT! +500 MichCoins!';
    rewardIcon = '👑';
  } else if (roll < 0.25 && unownedCosmetics.length > 0) {
    // 19% Free random cosmetic
    unlockedItem = unownedCosmetics[Math.floor(Math.random() * unownedCosmetics.length)];
    localStorage.setItem(INVENTORY_KEY, JSON.stringify([...owned, unlockedItem.id]));
    equipShopItem(unlockedItem.id);
    rewardTitle = `✨ Seltenes Item gezogen: ${unlockedItem.name}!`;
    rewardIcon = unlockedItem.icon;
  } else if (roll < 0.45) {
    coinsWon = 200;
    rewardTitle = '💰 Gold-Schatz! +200 MichCoins!';
    rewardIcon = '💰';
  } else if (roll < 0.72) {
    coinsWon = 125;
    rewardTitle = '✨ Kleiner Gewinn! +125 MichCoins!';
    rewardIcon = '🪙';
  } else {
    coinsWon = 60;
    rewardTitle = '🎁 Trostpreis! +60 MichCoins zurück!';
    rewardIcon = '🎁';
  }

  newBalance += coinsWon;
  localStorage.setItem(BALANCE_KEY, String(newBalance));
  playCoinSound();
  dispatchCoinsUpdate();

  return {
    success: true,
    rewardTitle,
    rewardIcon,
    coinsWon,
    unlockedItem,
  };
}

export function canClaimDailyCoins(): boolean {
  if (typeof window === 'undefined') return false;
  const today = new Date().toISOString().slice(0, 10);
  const lastClaim = localStorage.getItem(DAILY_CLAIM_KEY);
  return lastClaim !== today;
}

export function claimDailyCoins(): { success: boolean; amount: number } {
  if (typeof window === 'undefined') return { success: false, amount: 0 };
  if (!canClaimDailyCoins()) return { success: false, amount: 0 };

  let isPro = false;
  try {
    const premRaw = localStorage.getItem('mich_premium_status_v1');
    isPro = Boolean(premRaw && JSON.parse(premRaw)?.isPremium);
  } catch {}

  const today = new Date().toISOString().slice(0, 10);
  localStorage.setItem(DAILY_CLAIM_KEY, today);
  const reward = isPro ? 50 : 10;
  addCoins(reward);
  playCoinSound();
  return { success: true, amount: reward };
}

const EXTRA_SLOTS_KEY = 'mich_extra_game_slots_v1';

export function getExtraGameSlots(): number {
  if (typeof window === 'undefined') return 0;
  try {
    return Math.max(0, parseInt(localStorage.getItem(EXTRA_SLOTS_KEY) || '0', 10) || 0);
  } catch {
    return 0;
  }
}

export function addExtraGameSlots(count = 1): number {
  if (typeof window === 'undefined') return 0;
  const next = getExtraGameSlots() + Math.max(1, count);
  localStorage.setItem(EXTRA_SLOTS_KEY, String(next));
  dispatchCoinsUpdate();
  return next;
}

export function grantVipBoxReward(): { rewardText: string } {
  if (typeof window === 'undefined') return { rewardText: '+250 MichCoins' };
  const owned = getOwnedItemIds();
  const rareUnowned = SHOP_ITEMS.filter(
    (i) =>
      !i.realMoneyOnly &&
      !i.exclusiveFor &&
      (i.type === 'frame' || i.type === 'title' || i.type === 'name_glow') &&
      (i.rarity === 'gold' || i.rarity === 'platinum' || i.rarity === 'silver') &&
      !owned.includes(i.id)
  );
  addCoins(250);
  if (rareUnowned.length > 0) {
    const picked = rareUnowned[Math.floor(Math.random() * rareUnowned.length)];
    localStorage.setItem(INVENTORY_KEY, JSON.stringify([...owned, picked.id]));
    equipShopItem(picked.id);
    playCoinSound();
    return { rewardText: `${picked.icon} ${picked.name} + 250 🪙` };
  }
  addCoins(150); // Extra compensation if all items already owned
  playCoinSound();
  return { rewardText: '400 🪙 VIP-Bonus (alle Cosmetics bereits im Besitz)' };
}

export function grantMythicFrameReward(): void {
  if (typeof window === 'undefined') return;
  const owned = getOwnedItemIds();
  if (!owned.includes('frame-diamond-mythic')) {
    localStorage.setItem(INVENTORY_KEY, JSON.stringify([...owned, 'frame-diamond-mythic']));
  }
  equipShopItem('frame-diamond-mythic');
  addCoins(150);
  playCoinSound();
}

export function grantSpotlightBoostPaid(gameSlug: string): void {
  if (typeof window === 'undefined' || !gameSlug) return;
  const boosted = getBoostedGameSlugs();
  if (!boosted.includes(gameSlug)) {
    localStorage.setItem(BOOSTED_GAMES_KEY, JSON.stringify([...boosted, gameSlug]));
  }
  playCoinSound();
  dispatchCoinsUpdate();
}

export function getBoostedGameSlugs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BOOSTED_GAMES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function isGameBoosted(slug: string): boolean {
  return getBoostedGameSlugs().includes(slug);
}

export function boostGame(gameSlug: string): { success: boolean; error?: string } {
  if (typeof window === 'undefined') return { success: false, error: 'Browser erforderlich' };
  const boostItem = SHOP_ITEMS.find((i) => i.id === 'boost-24h')!;
  const boostPrice = getEffectiveShopPrice(boostItem);
  const balance = getCoinsBalance();
  if (balance < boostPrice) {
    return {
      success: false,
      error: `Du brauchst ${boostPrice} 🪙 für einen Game-Boost (aktuell: ${balance} 🪙).`,
    };
  }

  const boosted = getBoostedGameSlugs();
  if (boosted.includes(gameSlug)) {
    return { success: false, error: 'Dieses Spiel ist bereits geboostet!' };
  }

  localStorage.setItem(BALANCE_KEY, String(balance - boostPrice));
  localStorage.setItem(BOOSTED_GAMES_KEY, JSON.stringify([...boosted, gameSlug]));
  playCoinSound();
  dispatchCoinsUpdate();
  return { success: true };
}

const PRO_MONTHLY_LOOT_KEY = 'mich_pro_monthly_loot_v1';

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function canClaimMonthlyProLoot(): boolean {
  if (typeof window === 'undefined') return false;
  if (!isPremiumUser()) return false;
  try {
    return localStorage.getItem(PRO_MONTHLY_LOOT_KEY) !== getCurrentMonthKey();
  } catch {
    return false;
  }
}

export function claimMonthlyProLoot(): {
  success: boolean;
  coinsAdded: number;
  itemName?: string;
  error?: string;
} {
  if (typeof window === 'undefined') {
    return { success: false, coinsAdded: 0, error: 'Browser erforderlich' };
  }
  if (!isPremiumUser()) {
    return { success: false, coinsAdded: 0, error: 'Nur für mich.io PRO-Mitglieder!' };
  }
  if (!canClaimMonthlyProLoot()) {
    return {
      success: false,
      coinsAdded: 0,
      error: 'Monatlicher PRO-Loot-Drop wurde diesen Monat bereits abgeholt!',
    };
  }

  localStorage.setItem(PRO_MONTHLY_LOOT_KEY, getCurrentMonthKey());
  let coinsAdded = 250;
  let itemName: string | undefined;

  const owned = getOwnedItemIds();
  const unownedCosmetics = SHOP_ITEMS.filter(
    (item) =>
      !item.exclusiveFor &&
      (item.type === 'frame' ||
        item.type === 'title' ||
        item.type === 'name_glow' ||
        item.type === 'profile_effect' ||
        item.type === 'sound_pack') &&
      !owned.includes(item.id)
  );

  if (unownedCosmetics.length > 0) {
    const picked = unownedCosmetics[Math.floor(Math.random() * unownedCosmetics.length)];
    localStorage.setItem(INVENTORY_KEY, JSON.stringify([...owned, picked.id]));
    equipShopItem(picked.id);
    itemName = `${picked.icon} ${picked.name}`;
  } else {
    coinsAdded += 150;
  }

  addCoins(coinsAdded);
  playCoinSound();
  dispatchCoinsUpdate();
  return { success: true, coinsAdded, itemName };
}
