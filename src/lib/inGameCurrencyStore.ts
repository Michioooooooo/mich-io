'use client';

import { playCoinSound, spendCoins } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';

export interface CurrencyPack {
  id: string;
  game_id: string;
  currency_name: string;
  currency_icon: string;
  amount: number;
  price_coins: number;
  discount_percent?: number;
  bonus_label?: string;
  created_at: string;
}

export function getEffectiveCurrencyPackPrice(pack: CurrencyPack): number {
  const disc = Math.max(0, Math.min(90, Math.round(Number(pack.discount_percent) || 0)));
  if (disc <= 0) return pack.price_coins;
  return Math.max(1, Math.round(pack.price_coins * (1 - disc / 100)));
}

export interface CurrencyOrder {
  id: string;
  game_id: string;
  pack_id: string;
  currency_name: string;
  currency_icon: string;
  amount: number;
  price_coins: number;
  delivered: boolean;
  created_at: string;
}

const GLOBAL_PACKS_KEY = 'game_currency_packs_v1';
const LOCAL_PACKS_PREFIX = 'mich_currency_packs_v1_';
const ORDERS_KEY = 'mich_currency_orders_v1';

export function getLocalCurrencyPacks(gameId: string): CurrencyPack[] {
  if (typeof window === 'undefined' || !gameId) return [];
  try {
    const raw = localStorage.getItem(LOCAL_PACKS_PREFIX + gameId);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalCurrencyPacks(gameId: string, packs: CurrencyPack[]) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(LOCAL_PACKS_PREFIX + gameId, JSON.stringify(packs));
    window.dispatchEvent(new CustomEvent('mich-currency-packs-updated', { detail: { gameId } }));
  } catch {}
}

async function fetchGlobalPacksMap(supabase: any): Promise<Record<string, CurrencyPack[]>> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_PACKS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      return data.value as Record<string, CurrencyPack[]>;
    }
  } catch {}
  return {};
}

async function saveGlobalPacksMap(supabase: any, map: Record<string, CurrencyPack[]>): Promise<boolean> {
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_PACKS_KEY,
        value: map,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function fetchGameCurrencyPacks(
  supabase: any,
  gameId: string
): Promise<CurrencyPack[]> {
  const local = getLocalCurrencyPacks(gameId);
  if (!gameId) return local;
  const globalMap = await fetchGlobalPacksMap(supabase);
  const remote = Array.isArray(globalMap[gameId]) ? globalMap[gameId] : [];
  if (remote.length > 0) {
    saveLocalCurrencyPacks(gameId, remote);
    return remote;
  }
  return local;
}

export async function createCurrencyPack(
  supabase: any,
  input: Omit<CurrencyPack, 'id' | 'created_at'>
): Promise<{ pack: CurrencyPack; savedToSupabase: boolean }> {
  const pack: CurrencyPack = {
    ...input,
    id: `cur_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    created_at: new Date().toISOString(),
  };

  const current = getLocalCurrencyPacks(input.game_id);
  const nextLocal = [pack, ...current];
  saveLocalCurrencyPacks(input.game_id, nextLocal);

  const globalMap = await fetchGlobalPacksMap(supabase);
  const existing = Array.isArray(globalMap[input.game_id]) ? globalMap[input.game_id] : [];
  globalMap[input.game_id] = [pack, ...existing];
  const savedToSupabase = await saveGlobalPacksMap(supabase, globalMap);

  return { pack, savedToSupabase };
}

export async function updateCurrencyPackDiscount(
  supabase: any,
  gameId: string,
  packId: string,
  discountPercent: number
): Promise<CurrencyPack[]> {
  const disc = Math.max(0, Math.min(90, Math.round(Number(discountPercent) || 0)));
  const nextLocal = getLocalCurrencyPacks(gameId).map((p) =>
    p.id === packId ? { ...p, discount_percent: disc } : p
  );
  saveLocalCurrencyPacks(gameId, nextLocal);

  const globalMap = await fetchGlobalPacksMap(supabase);
  if (Array.isArray(globalMap[gameId])) {
    globalMap[gameId] = globalMap[gameId].map((p) =>
      p.id === packId ? { ...p, discount_percent: disc } : p
    );
    await saveGlobalPacksMap(supabase, globalMap);
  }
  return nextLocal;
}

export async function deleteCurrencyPack(
  supabase: any,
  gameId: string,
  packId: string
): Promise<void> {
  const nextLocal = getLocalCurrencyPacks(gameId).filter((p) => p.id !== packId);
  saveLocalCurrencyPacks(gameId, nextLocal);

  const globalMap = await fetchGlobalPacksMap(supabase);
  if (Array.isArray(globalMap[gameId])) {
    globalMap[gameId] = globalMap[gameId].filter((p) => p.id !== packId);
    await saveGlobalPacksMap(supabase, globalMap);
  }
}

export function getAllCurrencyOrders(): CurrencyOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAllCurrencyOrders(orders: CurrencyOrder[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    window.dispatchEvent(new CustomEvent('mich-currency-updated'));
  } catch {}
}

export function getPendingCurrencyOrders(gameId?: string): CurrencyOrder[] {
  return getAllCurrencyOrders().filter(
    (o) => !o.delivered && (!gameId || o.game_id === gameId)
  );
}

export function markCurrencyOrderDelivered(orderId: string): void {
  if (!orderId) return;
  const orders = getAllCurrencyOrders();
  const next = orders.map((o) => (o.id === orderId ? { ...o, delivered: true } : o));
  saveAllCurrencyOrders(next);
}

export function buyCurrencyPackWithCoins(pack: CurrencyPack): {
  success: boolean;
  error?: string;
  order?: CurrencyOrder;
} {
  const effectivePrice = getEffectiveCurrencyPackPrice(pack);
  const res = spendCoins(effectivePrice);
  if (!res.success) {
    return {
      success: false,
      error: `Nicht genug MichCoins! Du brauchst ${effectivePrice} 🪙 (Kontostand: ${res.balance} 🪙).`,
    };
  }

  const order: CurrencyOrder = {
    id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    game_id: pack.game_id,
    pack_id: pack.id,
    currency_name: pack.currency_name,
    currency_icon: pack.currency_icon,
    amount: pack.amount,
    price_coins: effectivePrice,
    delivered: false,
    created_at: new Date().toISOString(),
  };

  const orders = getAllCurrencyOrders();
  saveAllCurrencyOrders([order, ...orders]);
  playCoinSound();
  syncStateToSupabaseAccount().catch(() => {});
  return { success: true, order };
}
