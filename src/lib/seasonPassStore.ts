'use client';

import { addCoins, spendCoins, playCoinSound } from '@/lib/coinsStore';
import { isPremiumUser, isStudioVipUser } from '@/lib/premiumStore';

export const SEASON_ID = 's1-winter-arcade-2026';
export const SEASON_NAME = 'Season 1: Winter Arcade';
export const SEASON_PASS_PRICE_COINS = 950;
export const SEASON_PRICE_LABEL = `${SEASON_PASS_PRICE_COINS} 🪙`;
export const SEASON_END_ISO = '2027-01-31T23:59:59+01:00';
export const XP_PER_TIER = 200;
export const MAX_TIER = 30;

export type RewardKind = 'coins' | 'title' | 'frame' | 'effect' | 'sound' | 'boost' | 'box';

export interface SeasonReward {
  kind: RewardKind;
  label: string;
  icon: string;
  amount?: number; // for coins
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface SeasonTier {
  tier: number;
  xpRequired: number;
  free: SeasonReward;
  premium: SeasonReward;
}

export interface SeasonPassState {
  xp: number;
  hasPass: boolean;
  claimedFree: number[];
  claimedPremium: number[];
  completedQuestsDate: string;
  completedQuests: string[];
}

export interface SeasonQuest {
  id: string;
  label: string;
  desc: string;
  xp: number;
  icon: string;
}

export const DAILY_SEASON_QUESTS: SeasonQuest[] = [
  {
    id: 'quest-play',
    label: 'Arcade-Runde starten',
    desc: 'Besuche & starte ein beliebiges Spiel auf mich.io',
    xp: 150,
    icon: '🎮',
  },
  {
    id: 'quest-news',
    label: 'News-Reaktion dalassen',
    desc: 'Reagiere auf einen aktuellen Beitrag auf /news',
    xp: 100,
    icon: '🔥',
  },
  {
    id: 'quest-checkin',
    label: 'Täglicher Pass-Check-In',
    desc: 'Hole dir heute deine gratis Season-XP ab',
    xp: 200,
    icon: '⚡',
  },
  {
    id: 'quest-doomsday',
    label: 'Doomsday Event-Bonus',
    desc: 'Spezial-Quest zum Doomsday × mich.io Event — +500 XP sofort!',
    xp: 500,
    icon: '💚',
  },
  {
    id: 'quest-iron-man',
    label: 'Stark-Protocol aktivieren (IRON)',
    desc: 'Spezial-Quest zum Iron Man × mich.io Event — +500 XP sofort!',
    xp: 500,
    icon: '🦾',
  },
  {
    id: 'quest-minecraft',
    label: 'Craft-Protocol aktivieren (MC)',
    desc: 'Spezial-Quest zur Minecraft DE × mich.io Kooperation — +500 XP sofort!',
    xp: 500,
    icon: '⛏️',
  },
];

const STORAGE_KEY = 'mich_season_pass_s1_v1';

const FREE_COIN_PATTERN = [15, 20, 25, 20, 50, 25, 30, 25, 30, 100];
const PREMIUM_COIN_PATTERN = [50, 60, 75, 80, 150, 80, 100, 90, 100, 250];

export const SEASON_1_TIERS: SeasonTier[] = Array.from({ length: MAX_TIER }, (_, i) => {
  const tier = i + 1;
  const xpRequired = tier * XP_PER_TIER;

  // Free track reward
  let free: SeasonReward;
  if (tier === 5) {
    free = { kind: 'title', label: 'Arcade-Rookie', icon: '🕹️', rarity: 'rare' };
  } else if (tier === 10) {
    free = { kind: 'box', label: 'Gratis-Truhe +75 🪙', icon: '🎁', amount: 75, rarity: 'rare' };
  } else if (tier === 15) {
    free = { kind: 'frame', label: 'Eis-Pixel Rahmen', icon: '❄️', rarity: 'epic' };
  } else if (tier === 20) {
    free = { kind: 'coins', label: '+150 MichCoins', icon: '🪙', amount: 150, rarity: 'epic' };
  } else if (tier === 25) {
    free = { kind: 'title', label: 'Winter-Veteran', icon: '🏔️', rarity: 'epic' };
  } else if (tier === 30) {
    free = { kind: 'coins', label: '+300 MichCoins', icon: '👑', amount: 300, rarity: 'legendary' };
  } else {
    const coins = FREE_COIN_PATTERN[i % FREE_COIN_PATTERN.length];
    free = { kind: 'coins', label: `+${coins} MichCoins`, icon: '🪙', amount: coins, rarity: 'common' };
  }

  // Premium 9,99 € Gold Pass track reward
  let premium: SeasonReward;
  if (tier === 1) {
    premium = { kind: 'title', label: '★ PASS S1', icon: '⭐', rarity: 'legendary' };
  } else if (tier === 3) {
    premium = { kind: 'frame', label: 'Gold-Arcade Rahmen', icon: '🟨', rarity: 'rare' };
  } else if (tier === 6) {
    premium = { kind: 'sound', label: 'Cyber-Chime Sound', icon: '🔊', rarity: 'epic' };
  } else if (tier === 10) {
    premium = { kind: 'effect', label: 'Neon-Schnee Partikel', icon: '✨', rarity: 'epic' };
  } else if (tier === 12) {
    premium = { kind: 'boost', label: '1× Game-Boost (24h)', icon: '🚀', amount: 100, rarity: 'epic' };
  } else if (tier === 15) {
    premium = { kind: 'frame', label: 'Holo-Platin Rahmen', icon: '💎', rarity: 'legendary' };
  } else if (tier === 18) {
    premium = { kind: 'box', label: 'VIP-Truhe +150 🪙', icon: '🎉', amount: 150, rarity: 'epic' };
  } else if (tier === 20) {
    premium = { kind: 'effect', label: 'Gold-Konfetti Regen', icon: '🪙', rarity: 'legendary' };
  } else if (tier === 24) {
    premium = { kind: 'sound', label: 'Synthwave-Fanfare', icon: '🎹', rarity: 'epic' };
  } else if (tier === 27) {
    premium = { kind: 'coins', label: '+400 MichCoins', icon: '💰', amount: 400, rarity: 'legendary' };
  } else if (tier === 30) {
    premium = { kind: 'frame', label: 'Mythic Season-Krone +500 🪙', icon: '👑', amount: 500, rarity: 'legendary' };
  } else {
    const coins = PREMIUM_COIN_PATTERN[i % PREMIUM_COIN_PATTERN.length];
    premium = {
      kind: 'coins',
      label: `+${coins} MichCoins`,
      icon: '🪙',
      amount: coins,
      rarity: coins >= 150 ? 'epic' : 'rare',
    };
  }

  return { tier, xpRequired, free, premium };
});

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getSeasonPassState(): SeasonPassState {
  if (typeof window === 'undefined') {
    return {
      xp: 0,
      hasPass: false,
      claimedFree: [],
      claimedPremium: [],
      completedQuestsDate: getTodayKey(),
      completedQuests: [],
    };
  }
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SeasonPassState>;
      const autoPass = Boolean(parsed.hasPass) || isPremiumUser() || isStudioVipUser();
      const sameDay = parsed.completedQuestsDate === today;
      return {
        xp: Math.max(0, Number(parsed.xp) || 0),
        hasPass: autoPass,
        claimedFree: Array.isArray(parsed.claimedFree) ? parsed.claimedFree : [],
        claimedPremium: Array.isArray(parsed.claimedPremium) ? parsed.claimedPremium : [],
        completedQuestsDate: today,
        completedQuests: sameDay && Array.isArray(parsed.completedQuests) ? parsed.completedQuests : [],
      };
    }
  } catch {}
  return {
    xp: 200, // Start everyone at Lv. 1 so they can claim their first reward right away!
    hasPass: isPremiumUser() || isStudioVipUser(),
    claimedFree: [],
    claimedPremium: [],
    completedQuestsDate: today,
    completedQuests: [],
  };
}

function saveSeasonPassState(next: SeasonPassState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('mich-season-pass-updated'));
  } catch {}
}

export function getCurrentTier(xp: number): number {
  return Math.min(MAX_TIER, Math.floor(Math.max(0, xp) / XP_PER_TIER));
}

export function addSeasonXp(amount: number): SeasonPassState {
  const cur = getSeasonPassState();
  const next: SeasonPassState = {
    ...cur,
    xp: Math.min(MAX_TIER * XP_PER_TIER, cur.xp + Math.max(0, Math.round(amount))),
  };
  saveSeasonPassState(next);
  return next;
}

export function completeDailyQuest(questId: string): {
  success: boolean;
  xpAdded: number;
  state: SeasonPassState;
} {
  const quest = DAILY_SEASON_QUESTS.find((q) => q.id === questId);
  const cur = getSeasonPassState();
  if (!quest || cur.completedQuests.includes(questId)) {
    return { success: false, xpAdded: 0, state: cur };
  }
  const next: SeasonPassState = {
    ...cur,
    xp: Math.min(MAX_TIER * XP_PER_TIER, cur.xp + quest.xp),
    completedQuestsDate: getTodayKey(),
    completedQuests: [...cur.completedQuests, questId],
  };
  saveSeasonPassState(next);
  playCoinSound();
  return { success: true, xpAdded: quest.xp, state: next };
}

export function unlockSeasonPass(): {
  success: boolean;
  error?: string;
  state: SeasonPassState;
} {
  const cur = getSeasonPassState();
  if (cur.hasPass) {
    return { success: true, state: cur };
  }
  const spend = spendCoins(SEASON_PASS_PRICE_COINS);
  if (!spend.success) {
    return {
      success: false,
      error: `Nicht genug MichCoins! Du brauchst ${SEASON_PASS_PRICE_COINS} 🪙 (Kontostand: ${spend.balance} 🪙).`,
      state: cur,
    };
  }
  const next: SeasonPassState = { ...cur, hasPass: true };
  saveSeasonPassState(next);
  playCoinSound();
  return { success: true, state: next };
}

export function claimTierReward(
  tierNumber: number,
  track: 'free' | 'premium'
): { success: boolean; reward?: SeasonReward; state: SeasonPassState; error?: string } {
  const cur = getSeasonPassState();
  const tierDef = SEASON_1_TIERS.find((t) => t.tier === tierNumber);
  if (!tierDef) return { success: false, state: cur, error: 'Stufe nicht gefunden.' };
  if (cur.xp < tierDef.xpRequired) {
    return { success: false, state: cur, error: `Erst ab ${tierDef.xpRequired} XP freigeschaltet!` };
  }
  if (track === 'premium' && !cur.hasPass) {
    return { success: false, state: cur, error: `Du brauchst den mich.io Pass (${SEASON_PRICE_LABEL})!` };
  }

  const list = track === 'free' ? cur.claimedFree : cur.claimedPremium;
  if (list.includes(tierNumber)) {
    return { success: false, state: cur, error: 'Bereits abgeholt!' };
  }

  const reward = track === 'free' ? tierDef.free : tierDef.premium;
  if (reward.amount && reward.amount > 0) {
    addCoins(reward.amount);
  }
  playCoinSound();

  const next: SeasonPassState = {
    ...cur,
    claimedFree: track === 'free' ? [...cur.claimedFree, tierNumber] : cur.claimedFree,
    claimedPremium: track === 'premium' ? [...cur.claimedPremium, tierNumber] : cur.claimedPremium,
  };
  saveSeasonPassState(next);
  return { success: true, reward, state: next };
}

export function claimAllAvailableRewards(): {
  claimedCount: number;
  coinsGained: number;
  state: SeasonPassState;
} {
  let cur = getSeasonPassState();
  let claimedCount = 0;
  let coinsGained = 0;

  for (const t of SEASON_1_TIERS) {
    if (cur.xp < t.xpRequired) break;
    if (!cur.claimedFree.includes(t.tier)) {
      const res = claimTierReward(t.tier, 'free');
      if (res.success) {
        cur = res.state;
        claimedCount++;
        coinsGained += res.reward?.amount || 0;
      }
    }
    if (cur.hasPass && !cur.claimedPremium.includes(t.tier)) {
      const res = claimTierReward(t.tier, 'premium');
      if (res.success) {
        cur = res.state;
        claimedCount++;
        coinsGained += res.reward?.amount || 0;
      }
    }
  }

  return { claimedCount, coinsGained, state: cur };
}
