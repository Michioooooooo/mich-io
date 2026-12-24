'use client';

import { spendCoins, playCoinSound } from '@/lib/coinsStore';
import { recordCreatorPurchaseSupport } from '@/lib/creatorCodeStore';
import { markGamePurchased, hasPurchasedGame } from '@/lib/gamePurchasesStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';

export interface GameBundle {
  id: string;
  creatorId: string;
  creatorUsername: string;
  title: string;
  description: string;
  gameIds: string[];
  discountPercent: number;
  priceCoins: number;
  originalPriceCoins: number;
  isActive: boolean;
  createdAt: string;
}

const LOCAL_KEY = 'mich_game_bundles_v1';
const SETTINGS_KEY = 'game_bundles_v1';

export function getLocalBundles(): GameBundle[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalBundles(bundles: GameBundle[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(bundles));
    window.dispatchEvent(new CustomEvent('mich-bundles-updated'));
  } catch {}
}

export async function fetchAllBundles(supabase: any): Promise<GameBundle[]> {
  const local = getLocalBundles();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    if (!error && Array.isArray(data?.value)) {
      const normalized = (data.value as GameBundle[]).filter(
        (b) => b && typeof b.id === 'string' && Array.isArray(b.gameIds) && b.gameIds.length >= 2
      );
      writeLocalBundles(normalized);
      return normalized;
    }
  } catch {}
  return local;
}

async function persistBundles(supabase: any, next: GameBundle[]): Promise<{ savedToSupabase: boolean }> {
  writeLocalBundles(next);
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return { savedToSupabase: !error };
  } catch {
    return { savedToSupabase: false };
  }
}

export async function saveBundle(
  supabase: any,
  bundle: GameBundle
): Promise<{ savedToSupabase: boolean; bundles: GameBundle[] }> {
  const current = await fetchAllBundles(supabase);
  const exists = current.some((b) => b.id === bundle.id);
  const next = exists
    ? current.map((b) => (b.id === bundle.id ? bundle : b))
    : [bundle, ...current];
  const { savedToSupabase } = await persistBundles(supabase, next);
  return { savedToSupabase, bundles: next };
}

export async function deleteBundle(
  supabase: any,
  bundleId: string
): Promise<{ savedToSupabase: boolean; bundles: GameBundle[] }> {
  const current = await fetchAllBundles(supabase);
  const next = current.filter((b) => b.id !== bundleId);
  const { savedToSupabase } = await persistBundles(supabase, next);
  return { savedToSupabase, bundles: next };
}

export function ownsAllGamesInBundle(bundle: GameBundle): boolean {
  if (!bundle?.gameIds?.length) return false;
  return bundle.gameIds.every((id) => hasPurchasedGame(id));
}

export async function purchaseBundleWithCoins(
  supabase: any,
  bundle: GameBundle
): Promise<{ success: boolean; error?: string; unlockedCount?: number }> {
  if (!bundle || !bundle.gameIds?.length) {
    return { success: false, error: 'Ungültiges Bundle.' };
  }
  if (ownsAllGamesInBundle(bundle)) {
    return { success: true, unlockedCount: 0 };
  }

  const cost = Math.max(0, Math.round(bundle.priceCoins));
  if (cost > 0) {
    const res = spendCoins(cost);
    if (!res.success) {
      return {
        success: false,
        error: `Nicht genug MichCoins! Du brauchst ${cost.toLocaleString('de-DE')} 🪙 (Kontostand: ${res.balance.toLocaleString('de-DE')} 🪙).`,
      };
    }
    await recordCreatorPurchaseSupport(supabase, cost);
  }

  let unlockedCount = 0;
  bundle.gameIds.forEach((gameId) => {
    if (!hasPurchasedGame(gameId)) {
      markGamePurchased(gameId, `bundle-${bundle.id}-${Date.now()}`);
      unlockedCount++;
    }
  });

  playCoinSound();
  await syncStateToSupabaseAccount();
  return { success: true, unlockedCount };
}
