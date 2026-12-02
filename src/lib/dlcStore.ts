'use client';

import { playCoinSound, spendCoins } from '@/lib/coinsStore';

export type DlcType = 'dlc' | 'season_pass' | 'soundtrack' | 'cosmetic_pack';

export interface GameDlc {
  id: string;
  game_id: string;
  title: string;
  description: string;
  type: DlcType;
  icon: string;
  price_coins: number;
  download_url?: string | null;
  created_at: string;
}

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

export async function fetchGameDlcs(supabase: any, gameId: string): Promise<GameDlc[]> {
  const local = getLocalGameDlcs(gameId);
  try {
    const { data, error } = await supabase
      .from('game_dlcs')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      const merged = [...data];
      for (const l of local) {
        if (!merged.some((d) => d.id === l.id)) merged.push(l);
      }
      return merged as GameDlc[];
    }
  } catch {}
  return local;
}

export async function createGameDlc(
  supabase: any,
  input: Omit<GameDlc, 'id' | 'created_at'>
): Promise<GameDlc> {
  const localRecord: GameDlc = {
    ...input,
    id: `dlc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    created_at: new Date().toISOString(),
  };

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
      return data as GameDlc;
    }
  } catch {}

  const current = getLocalGameDlcs(input.game_id);
  saveLocalGameDlcs(input.game_id, [localRecord, ...current]);
  return localRecord;
}

export async function removeGameDlc(
  supabase: any,
  gameId: string,
  dlcId: string
): Promise<void> {
  const nextLocal = getLocalGameDlcs(gameId).filter((d) => d.id !== dlcId);
  saveLocalGameDlcs(gameId, nextLocal);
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
  return { success: true, paidCoins: effectiveCost };
}
