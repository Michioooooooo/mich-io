'use client';

import { playCoinSound, spendCoins } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';

export type DlcType = 'dlc' | 'season_pass' | 'soundtrack' | 'cosmetic_pack';
export type DlcStatus = 'live' | 'coming_soon' | 'beta';

export interface GameDlc {
  id: string;
  game_id: string;
  title: string;
  description: string;
  type: DlcType;
  icon: string;
  price_coins: number;
  download_url?: string | null;
  banner_url?: string | null;
  release_date?: string | null;
  status?: DlcStatus;
  created_at: string;
}

export const DLC_STATUS_LABELS: Record<DlcStatus, { label: string; colorClass: string }> = {
  live: {
    label: '✓ Live',
    colorClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  coming_soon: {
    label: '⏳ Bald verfügbar',
    colorClass: 'bg-amber-400/20 text-amber-200 border-amber-400/45',
  },
  beta: {
    label: '🧪 Beta',
    colorClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/45',
  },
};

const GLOBAL_DLCS_SETTINGS_KEY = 'game_dlcs_v2';

export const DLC_TYPE_LABELS: Record<DlcType, { label: string; colorClass: string }> = {
  dlc: {
    label: 'DLC-Erweiterung',
    colorClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  },
  season_pass: {
    label: 'Season-Pass',
    colorClass: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
  },
  soundtrack: {
    label: 'Soundtrack',
    colorClass: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
  },
  cosmetic_pack: {
    label: 'Skin-Paket',
    colorClass: 'bg-pink-500/15 text-pink-300 border-pink-400/30',
  },
};

const DLC_LIST_PREFIX = 'mich_game_dlcs_v1_';
const OWNED_DLCS_KEY = 'mich_owned_dlcs_v1';

export function getLocalGameDlcs(gameId: string): GameDlc[] {
  if (typeof window === 'undefined' || !gameId) return [];
  try {
    const raw = localStorage.getItem(DLC_LIST_PREFIX + gameId);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalGameDlcs(gameId: string, dlcs: GameDlc[]) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(DLC_LIST_PREFIX + gameId, JSON.stringify(dlcs));
    window.dispatchEvent(new CustomEvent('mich-dlc-updated'));
  } catch {}
}

async function fetchGlobalDlcsMap(supabase: any): Promise<Record<string, GameDlc[]>> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_DLCS_SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      return data.value as Record<string, GameDlc[]>;
    }
  } catch {}
  return {};
}

async function saveGlobalDlcsMap(supabase: any, map: Record<string, GameDlc[]>): Promise<void> {
  try {
    await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_DLCS_SETTINGS_KEY,
        value: map,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}
}

export async function fetchGameDlcs(supabase: any, gameId: string): Promise<GameDlc[]> {
  const local = getLocalGameDlcs(gameId);
  const merged: GameDlc[] = [];
  const pushUnique = (item: GameDlc) => {
    const idx = merged.findIndex((d) => d.id === item.id);
    if (idx === -1) {
      merged.push(item);
    } else {
      // Preserve richer metadata (banner_url, release_date, status)
      merged[idx] = {
        ...merged[idx],
        ...item,
        banner_url: item.banner_url || merged[idx].banner_url || null,
        release_date: item.release_date || merged[idx].release_date || null,
        status: item.status || merged[idx].status || 'live',
      };
    }
  };

  // 1. Global platform_settings store (guaranteed to carry banner_url, release_date, status)
  const globalMap = await fetchGlobalDlcsMap(supabase);
  const globalList = Array.isArray(globalMap[gameId]) ? globalMap[gameId] : [];
  globalList.forEach(pushUnique);

  // 2. Classic game_dlcs table
  try {
    const { data, error } = await supabase
      .from('game_dlcs')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      (data as GameDlc[]).forEach(pushUnique);
    }
  } catch {}

  // 3. Local fallback
  local.forEach(pushUnique);

  if (merged.length > 0) {
    saveLocalGameDlcs(gameId, merged);
  }
  return merged.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function createGameDlc(
  supabase: any,
  input: Omit<GameDlc, 'id' | 'created_at'>
): Promise<GameDlc> {
  const record: GameDlc = {
    ...input,
    id: `dlc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    banner_url: input.banner_url || null,
    release_date: input.release_date || null,
    status: input.status || 'live',
    created_at: new Date().toISOString(),
  };

  // 1. Try classic game_dlcs table (without optional columns that may not exist)
  try {
    const { data, error } = await supabase
      .from('game_dlcs')
      .insert({
        game_id: input.game_id,
        title: input.title,
        description: input.description,
        type: input.type,
        icon: input.icon,
        price_coins: input.price_coins,
        download_url: input.download_url || null,
      })
      .select('*')
      .single();
    if (!error && data) {
      record.id = (data as GameDlc).id;
    }
  } catch {}

  // 2. Always persist globally in platform_settings with full metadata (banner_url, release_date, status)
  const globalMap = await fetchGlobalDlcsMap(supabase);
  const existingGlobal = Array.isArray(globalMap[input.game_id]) ? globalMap[input.game_id] : [];
  globalMap[input.game_id] = [record, ...existingGlobal.filter((d) => d.id !== record.id)];
  await saveGlobalDlcsMap(supabase, globalMap);

  // 3. Instant local cache
  const current = getLocalGameDlcs(input.game_id);
  saveLocalGameDlcs(input.game_id, [record, ...current.filter((d) => d.id !== record.id)]);
  return record;
}

export async function removeGameDlc(
  supabase: any,
  gameId: string,
  dlcId: string
): Promise<void> {
  const nextLocal = getLocalGameDlcs(gameId).filter((d) => d.id !== dlcId);
  saveLocalGameDlcs(gameId, nextLocal);

  try {
    const globalMap = await fetchGlobalDlcsMap(supabase);
    if (Array.isArray(globalMap[gameId])) {
      globalMap[gameId] = globalMap[gameId].filter((d) => d.id !== dlcId);
      await saveGlobalDlcsMap(supabase, globalMap);
    }
  } catch {}

  try {
    await supabase.from('game_dlcs').delete().eq('id', dlcId);
  } catch {}
}

export function getOwnedDlcIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OWNED_DLCS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function hasOwnedDlc(dlcId: string): boolean {
  return getOwnedDlcIds().includes(dlcId);
}

export function getDlcEffectivePriceCoins(dlc: GameDlc, isPro: boolean): number {
  if (!isPro || dlc.price_coins <= 0) return dlc.price_coins;
  return Math.max(1, Math.floor(dlc.price_coins * 0.9));
}

export function buyDlcWithCoins(
  dlc: GameDlc,
  isPro = false
): { success: boolean; error?: string; paidCoins?: number } {
  if (hasOwnedDlc(dlc.id)) {
    return { success: true, paidCoins: 0 };
  }
  const effectiveCost = getDlcEffectivePriceCoins(dlc, isPro);
  const res = spendCoins(effectiveCost);
  if (!res.success) {
    return {
      success: false,
      error: `Nicht genug MichCoins! Du brauchst ${effectiveCost} 🪙 (aktuell ${res.balance} 🪙).`,
    };
  }
  const owned = getOwnedDlcIds();
  localStorage.setItem(OWNED_DLCS_KEY, JSON.stringify([...owned, dlc.id]));
  playCoinSound();
  window.dispatchEvent(new CustomEvent('mich-dlc-updated'));
  // Global account sync across devices
  syncStateToSupabaseAccount().catch(() => {});
  return { success: true, paidCoins: effectiveCost };
}
