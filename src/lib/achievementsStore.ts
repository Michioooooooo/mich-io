'use client';

import {
  Achievement,
  ACHIEVEMENTS,
  UnlockedAchievement,
  CustomGameAchievement,
  customAchievementToAchievement,
  calculateLevel,
  playAchievementSound,
} from './achievements';
import { createClient } from './supabase/client';

const STORAGE_KEY = 'mich_achievements_v1';
const PLAYED_GAMES_KEY = 'mich_played_games_v1';
const CUSTOM_REGISTRY_KEY = 'mich_custom_achievements_registry_v1';

// Get all custom achievements registered in this browser
export function getRegisteredCustomAchievements(): Achievement[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_REGISTRY_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

// Register custom achievements into local browser registry
export function registerCustomAchievements(
  items: (Achievement | CustomGameAchievement)[],
  gameTitle?: string,
  gameSlug?: string
): Achievement[] {
  if (typeof window === 'undefined') return [];

  const existing = getRegisteredCustomAchievements();
  const existingMap = new Map<string, Achievement>(existing.map((a) => [a.id, a]));

  const normalized: Achievement[] = items.map((item) => {
    if ('achievement_key' in item) {
      return customAchievementToAchievement(item as CustomGameAchievement, gameTitle, gameSlug);
    }
    return item as Achievement;
  });

  normalized.forEach((ach) => {
    existingMap.set(ach.id, ach);
  });

  const updated = Array.from(existingMap.values());
  try {
    localStorage.setItem(CUSTOM_REGISTRY_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Failed to save custom achievements registry:', e);
  }

  return updated;
}

// Get all combined achievements (built-in platform + custom game achievements)
export function getAllAchievements(): Achievement[] {
  const custom = getRegisteredCustomAchievements();
  const allMap = new Map<string, Achievement>();

  ACHIEVEMENTS.forEach((a) => allMap.set(a.id, a));
  custom.forEach((c) => allMap.set(c.id, c));

  return Array.from(allMap.values());
}

export function getUnlockedAchievements(): UnlockedAchievement[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function isAchievementUnlocked(id: string): boolean {
  const list = getUnlockedAchievements();
  return list.some((a) => a.id === id);
}

export function unlockAchievement(
  achievementId: string,
  customFallback?: Partial<Achievement>
): Achievement | null {
  if (typeof window === 'undefined') return null;

  let all = getAllAchievements();
  let achievement = all.find((a) => a.id === achievementId);

  // If not found yet but custom details provided, register it on the fly
  if (!achievement && customFallback) {
    const newlyCreated: Achievement = {
      id: achievementId,
      title: customFallback.title || achievementId,
      description: customFallback.description || 'In-Game Auszeichnung freigeschaltet!',
      icon: customFallback.icon || '🏆',
      rarity: customFallback.rarity || 'bronze',
      xp: customFallback.xp || 50,
      gameSlug: customFallback.gameSlug,
      gameTitle: customFallback.gameTitle,
      isCustom: true,
      isSecret: customFallback.isSecret,
    };
    registerCustomAchievements([newlyCreated]);
    achievement = newlyCreated;
    all = getAllAchievements();
  }

  if (!achievement) return null;

  const current = getUnlockedAchievements();
  if (current.some((a) => a.id === achievementId)) {
    return null; // Already unlocked
  }

  let is2xXpActive = false;
  try {
    const raw2x = localStorage.getItem('mich_2xp_until_v1');
    if (raw2x && parseInt(raw2x, 10) > Date.now()) {
      is2xXpActive = true;
    }
  } catch {}

  const effectiveXp = is2xXpActive ? achievement.xp * 2 : achievement.xp;

  const newEntry: UnlockedAchievement & { xpEarned?: number } = {
    id: achievementId,
    unlockedAt: new Date().toISOString(),
    xpEarned: effectiveXp,
  };

  const updated = [...current, newEntry];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Failed to save achievement to localStorage:', e);
  }

  // Play trophy chime
  playAchievementSound();

  // Award MichCoins based on rarity (throttled for Free; 2x for mich.io PRO members!)
  const coinRewards: Record<string, number> = {
    bronze: 10,
    silver: 25,
    gold: 50,
    platinum: 125,
  };
  let earnedCoins = coinRewards[achievement.rarity] || 25;
  try {
    const premRaw = localStorage.getItem('mich_premium_status_v1');
    if (premRaw && JSON.parse(premRaw)?.isPremium) {
      earnedCoins *= 2;
    }
  } catch {}
  try {
    const rawBal = localStorage.getItem('mich_coins_balance_v1');
    const curBal = rawBal !== null ? parseInt(rawBal, 10) || 0 : 100;
    localStorage.setItem('mich_coins_balance_v1', String(curBal + earnedCoins));
    window.dispatchEvent(new CustomEvent('mich-coins-updated'));
  } catch {}

  // Dispatch global DOM event for Toast and UI listeners
  const effectiveAchievement = is2xXpActive
    ? { ...achievement, xp: effectiveXp }
    : achievement;
  const event = new CustomEvent('mich-achievement-unlocked', {
    detail: { achievement: effectiveAchievement, totalUnlocked: updated.length },
  });
  window.dispatchEvent(event);

  // Check meta-achievements:
  // 1. Trophy Hunter (5 achievements)
  if (updated.length >= 5 && !updated.some((a) => a.id === 'trophy-hunter')) {
    setTimeout(() => {
      unlockAchievement('trophy-hunter');
    }, 1200);
  }

  // 2. Legend Collector (700 XP)
  const totalXp = updated.reduce((sum, item) => {
    const found = all.find((ach) => ach.id === item.id);
    const earned = (item as UnlockedAchievement & { xpEarned?: number }).xpEarned;
    return sum + (earned ?? found?.xp ?? 0);
  }, 0);

  if (totalXp >= 700 && !updated.some((a) => a.id === 'legend-collector')) {
    setTimeout(() => {
      unlockAchievement('legend-collector');
    }, 1500);
  }

  return effectiveAchievement;
}

// Track played games to trigger "play-3-games" achievement
export function recordGamePlayed(slug: string) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(PLAYED_GAMES_KEY);
    const played = raw ? JSON.parse(raw) : [];
    if (!played.includes(slug)) {
      played.push(slug);
      localStorage.setItem(PLAYED_GAMES_KEY, JSON.stringify(played));
    }

    // Check if played 3 games
    if (played.length >= 3) {
      unlockAchievement('play-3-games');
    }
  } catch {
    // Ignore
  }
}

export function getUserAchievementStats() {
  const unlocked = getUnlockedAchievements();
  const all = getAllAchievements();
  let totalXp = 0;
  let bronze = 0;
  let silver = 0;
  let gold = 0;
  let platinum = 0;

  unlocked.forEach((item) => {
    const ach = all.find((a) => a.id === item.id);
    if (ach) {
      const earned = (item as UnlockedAchievement & { xpEarned?: number }).xpEarned;
      totalXp += earned ?? ach.xp;
      if (ach.rarity === 'bronze') bronze++;
      if (ach.rarity === 'silver') silver++;
      if (ach.rarity === 'gold') gold++;
      if (ach.rarity === 'platinum') platinum++;
    }
  });

  const levelInfo = calculateLevel(totalXp);

  return {
    unlockedCount: unlocked.length,
    totalAchievements: all.length,
    totalXp,
    bronze,
    silver,
    gold,
    platinum,
    ...levelInfo,
  };
}

export function resetAchievements() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(PLAYED_GAMES_KEY);
  window.dispatchEvent(new CustomEvent('mich-achievement-unlocked', { detail: null }));
}

// ==========================================
// CREATOR CUSTOM ACHIEVEMENTS API & STORAGE
// ==========================================

const LOCAL_GAME_ACHIEVEMENTS_PREFIX = 'mich_custom_game_';

// Fetch custom achievements for a specific game (Supabase + localStorage dual-sync)
export async function fetchGameCustomAchievements(
  gameId: string,
  gameSlug?: string,
  gameTitle?: string
): Promise<Achievement[]> {
  let list: CustomGameAchievement[] = [];

  // 1. Try local storage first for instant render
  if (typeof window !== 'undefined') {
    try {
      const localRaw = localStorage.getItem(LOCAL_GAME_ACHIEVEMENTS_PREFIX + gameId);
      if (localRaw) {
        list = JSON.parse(localRaw);
      }
    } catch {
      // Ignore
    }
  }

  // 2. Try fetching from Supabase
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('game_achievements')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: true });

    if (!error && data && Array.isArray(data)) {
      list = data as CustomGameAchievement[];
      // Sync to local storage
      if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_GAME_ACHIEVEMENTS_PREFIX + gameId, JSON.stringify(list));
      }
    }
  } catch {
    // If Supabase table does not exist or fails, list still holds local data
  }

  // 3. Convert and register in global cache
  const converted = list.map((item) =>
    customAchievementToAchievement(item, gameTitle, gameSlug)
  );
  registerCustomAchievements(converted);

  return converted;
}

// Save or update custom achievement
export async function saveGameCustomAchievement(
  gameId: string,
  creatorId: string,
  achievement: {
    achievement_key: string;
    title: string;
    description: string;
    icon: string;
    rarity: 'bronze' | 'silver' | 'gold' | 'platinum';
    xp: number;
    is_secret: boolean;
  },
  gameTitle?: string,
  gameSlug?: string
): Promise<{ success: boolean; achievement?: Achievement; error?: string }> {
  const cleanKey = achievement.achievement_key.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  if (!cleanKey) {
    return { success: false, error: 'Ungültiger Erfolgs-Key' };
  }

  const newRecord: CustomGameAchievement = {
    game_id: gameId,
    creator_id: creatorId,
    achievement_key: cleanKey,
    title: achievement.title.trim(),
    description: achievement.description.trim(),
    icon: achievement.icon.trim() || '🏆',
    rarity: achievement.rarity,
    xp: Number(achievement.xp) || 50,
    is_secret: !!achievement.is_secret,
    created_at: new Date().toISOString(),
    gameTitle,
    gameSlug,
  };

  // 1. Save to localStorage immediately
  if (typeof window !== 'undefined') {
    try {
      const localRaw = localStorage.getItem(LOCAL_GAME_ACHIEVEMENTS_PREFIX + gameId);
      let localList: CustomGameAchievement[] = localRaw ? JSON.parse(localRaw) : [];
      const existingIdx = localList.findIndex((a) => a.achievement_key === cleanKey);
      if (existingIdx >= 0) {
        localList[existingIdx] = { ...localList[existingIdx], ...newRecord };
      } else {
        localList.push(newRecord);
      }
      localStorage.setItem(LOCAL_GAME_ACHIEVEMENTS_PREFIX + gameId, JSON.stringify(localList));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }

  // 2. Register into custom registry
  const converted = customAchievementToAchievement(newRecord, gameTitle, gameSlug);
  registerCustomAchievements([converted]);

  // 3. Attempt Supabase upsert
  try {
    const supabase = createClient();
    const { error } = await supabase.from('game_achievements').upsert(
      {
        game_id: gameId,
        creator_id: creatorId,
        achievement_key: cleanKey,
        title: achievement.title.trim(),
        description: achievement.description.trim(),
        icon: achievement.icon.trim() || '🏆',
        rarity: achievement.rarity,
        xp: Number(achievement.xp) || 50,
        is_secret: !!achievement.is_secret,
      },
      { onConflict: 'game_id,achievement_key' }
    );

    if (error) {
      console.warn('Supabase achievement sync notice:', error.message);
    }
  } catch (err: any) {
    console.warn('Supabase achievement query failed (using local storage):', err);
  }

  return { success: true, achievement: converted };
}

// Delete a custom achievement
export async function deleteGameCustomAchievement(
  gameId: string,
  achievementKey: string
): Promise<boolean> {
  // 1. Delete from localStorage
  if (typeof window !== 'undefined') {
    try {
      const localRaw = localStorage.getItem(LOCAL_GAME_ACHIEVEMENTS_PREFIX + gameId);
      if (localRaw) {
        let localList: CustomGameAchievement[] = JSON.parse(localRaw);
        localList = localList.filter((a) => a.achievement_key !== achievementKey);
        localStorage.setItem(LOCAL_GAME_ACHIEVEMENTS_PREFIX + gameId, JSON.stringify(localList));
      }

      // Also remove from custom registry
      const regRaw = localStorage.getItem(CUSTOM_REGISTRY_KEY);
      if (regRaw) {
        let regList: Achievement[] = JSON.parse(regRaw);
        regList = regList.filter((a) => a.id !== achievementKey);
        localStorage.setItem(CUSTOM_REGISTRY_KEY, JSON.stringify(regList));
      }
    } catch (e) {
      console.warn('LocalStorage delete failed:', e);
    }
  }

  // 2. Delete from Supabase
  try {
    const supabase = createClient();
    await supabase
      .from('game_achievements')
      .delete()
      .eq('game_id', gameId)
      .eq('achievement_key', achievementKey);
  } catch {
    // Ignore error
  }

  return true;
}
