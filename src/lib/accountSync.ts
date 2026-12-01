'use client';

import { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';

const KEYS = {
  coins: 'mich_coins_balance_v1',
  inventory: 'mich_inventory_v1',
  equipped: 'mich_equipped_cosmetics_v1',
  extraSlots: 'mich_extra_game_slots_v1',
  boostedGames: 'mich_boosted_games_v1',
  xpBoostUntil: 'mich_2xp_until_v1',
  achievements: 'mich_achievements_v1',
  playedGames: 'mich_played_games_v1',
  premium: 'mich_premium_status_v1',
  activeAccountId: 'mich_active_account_id_v1',
};

export interface MichAccountState {
  coins: number;
  inventory: string[];
  equipped: {
    frameId: string | null;
    titleId: string | null;
    nameGlowId?: string | null;
  };
  extraSlots: number;
  boostedGames: string[];
  xpBoostUntil: number;
  achievements: any[];
  playedGames: string[];
  premium: any | null;
  updatedAt: string;
}

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function exportLocalStateSnapshot(): MichAccountState {
  const coinsRaw = localStorage.getItem(KEYS.coins);
  const coins = coinsRaw !== null ? Math.max(0, parseInt(coinsRaw, 10) || 0) : 50;
  const inventory = safeJsonParse<string[]>(localStorage.getItem(KEYS.inventory), []);
  const equipped = safeJsonParse(localStorage.getItem(KEYS.equipped), {
    frameId: null,
    titleId: null,
    nameGlowId: null,
  });
  const extraSlots = Math.max(0, parseInt(localStorage.getItem(KEYS.extraSlots) || '0', 10) || 0);
  const boostedGames = safeJsonParse<string[]>(localStorage.getItem(KEYS.boostedGames), []);
  const xpBoostUntil = parseInt(localStorage.getItem(KEYS.xpBoostUntil) || '0', 10) || 0;
  const achievements = safeJsonParse<any[]>(localStorage.getItem(KEYS.achievements), []);
  const playedGames = safeJsonParse<string[]>(localStorage.getItem(KEYS.playedGames), []);
  const premium = safeJsonParse<any | null>(localStorage.getItem(KEYS.premium), null);

  return {
    coins,
    inventory,
    equipped,
    extraSlots,
    boostedGames,
    xpBoostUntil,
    achievements,
    playedGames,
    premium,
    updatedAt: new Date().toISOString(),
  };
}

function dispatchAllUpdates() {
  window.dispatchEvent(new CustomEvent('mich-coins-updated'));
  window.dispatchEvent(new CustomEvent('mich-achievement-unlocked', { detail: null }));
  window.dispatchEvent(new CustomEvent('mich-premium-updated'));
}

export function clearLocalAccountCache(): void {
  if (typeof window === 'undefined') return;
  try {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    dispatchAllUpdates();
  } catch {}
}

export async function syncStateToSupabaseAccount(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;

    const snapshot = exportLocalStateSnapshot();
    localStorage.setItem(KEYS.activeAccountId, data.user.id);

    await supabase.auth.updateUser({
      data: {
        mich_state: snapshot,
      },
    });
  } catch {
    // Ignore sync errors silently
  }
}

export async function restoreStateFromSupabaseAccount(user: User | null): Promise<void> {
  if (typeof window === 'undefined' || !user) return;

  const remote = user.user_metadata?.mich_state as MichAccountState | undefined;
  const lastAccountId = localStorage.getItem(KEYS.activeAccountId);

  // If no remote snapshot exists yet, upload current local state so this account keeps it
  if (!remote) {
    localStorage.setItem(KEYS.activeAccountId, user.id);
    await syncStateToSupabaseAccount();
    return;
  }

  const isSameAccount = lastAccountId === user.id;

  if (!isSameAccount) {
    // Fresh login or switched account: restore directly from Supabase user_metadata
    localStorage.setItem(KEYS.activeAccountId, user.id);
    localStorage.setItem(KEYS.coins, String(remote.coins ?? 50));
    localStorage.setItem(KEYS.inventory, JSON.stringify(remote.inventory || []));
    localStorage.setItem(
      KEYS.equipped,
      JSON.stringify(remote.equipped || { frameId: null, titleId: null, nameGlowId: null })
    );
    localStorage.setItem(KEYS.extraSlots, String(remote.extraSlots || 0));
    localStorage.setItem(KEYS.boostedGames, JSON.stringify(remote.boostedGames || []));
    if (remote.xpBoostUntil) {
      localStorage.setItem(KEYS.xpBoostUntil, String(remote.xpBoostUntil));
    } else {
      localStorage.removeItem(KEYS.xpBoostUntil);
    }
    localStorage.setItem(KEYS.achievements, JSON.stringify(remote.achievements || []));
    localStorage.setItem(KEYS.playedGames, JSON.stringify(remote.playedGames || []));
    if (remote.premium) {
      localStorage.setItem(KEYS.premium, JSON.stringify(remote.premium));
    } else {
      localStorage.removeItem(KEYS.premium);
    }
    dispatchAllUpdates();
    return;
  }

  // Same account: merge so neither local nor remote progress is lost
  const local = exportLocalStateSnapshot();
  const mergedCoins = Math.max(local.coins, remote.coins ?? 0);
  const mergedInventory = Array.from(new Set([...(remote.inventory || []), ...local.inventory]));
  const mergedExtraSlots = Math.max(local.extraSlots, remote.extraSlots || 0);
  const mergedBoosted = Array.from(new Set([...(remote.boostedGames || []), ...local.boostedGames]));
  const mergedXpBoostUntil = Math.max(local.xpBoostUntil, remote.xpBoostUntil || 0);
  const mergedPlayed = Array.from(new Set([...(remote.playedGames || []), ...local.playedGames]));

  const achMap = new Map<string, any>();
  [...(remote.achievements || []), ...local.achievements].forEach((a) => {
    if (a?.id && !achMap.has(a.id)) achMap.set(a.id, a);
  });
  const mergedAchievements = Array.from(achMap.values());

  const mergedEquipped = {
    frameId: local.equipped?.frameId ?? remote.equipped?.frameId ?? null,
    titleId: local.equipped?.titleId ?? remote.equipped?.titleId ?? null,
    nameGlowId: local.equipped?.nameGlowId ?? remote.equipped?.nameGlowId ?? null,
  };

  const mergedPremium = local.premium?.isPremium ? local.premium : remote.premium || local.premium;

  localStorage.setItem(KEYS.coins, String(mergedCoins));
  localStorage.setItem(KEYS.inventory, JSON.stringify(mergedInventory));
  localStorage.setItem(KEYS.equipped, JSON.stringify(mergedEquipped));
  localStorage.setItem(KEYS.extraSlots, String(mergedExtraSlots));
  localStorage.setItem(KEYS.boostedGames, JSON.stringify(mergedBoosted));
  if (mergedXpBoostUntil > 0) {
    localStorage.setItem(KEYS.xpBoostUntil, String(mergedXpBoostUntil));
  }
  localStorage.setItem(KEYS.achievements, JSON.stringify(mergedAchievements));
  localStorage.setItem(KEYS.playedGames, JSON.stringify(mergedPlayed));
  if (mergedPremium) {
    localStorage.setItem(KEYS.premium, JSON.stringify(mergedPremium));
  }

  dispatchAllUpdates();
}
