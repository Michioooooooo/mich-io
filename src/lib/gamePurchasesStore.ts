'use client';

import { spendCoins, playCoinSound } from '@/lib/coinsStore';
import { recordCreatorPurchaseSupport } from '@/lib/creatorCodeStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';

const PURCHASED_GAMES_KEY = 'mich_purchased_games_v1';
const CLAIMED_GAME_SESSIONS_KEY = 'mich_claimed_game_sessions_v1';

export const COINS_PER_EURO = 100;

export function euroToMichCoins(priceEur: number): number {
  const num = Number(priceEur) || 0;
  if (num <= 0) return 0;
  return Math.max(10, Math.round(num * COINS_PER_EURO));
}

export function getPurchasedGameIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PURCHASED_GAMES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function hasPurchasedGame(gameId: string): boolean {
  if (!gameId) return false;
  return getPurchasedGameIds().includes(gameId);
}

export function markGamePurchased(gameId: string, sessionId?: string) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    const list = getPurchasedGameIds();
    if (!list.includes(gameId)) {
      localStorage.setItem(PURCHASED_GAMES_KEY, JSON.stringify([...list, gameId]));
    }
    if (sessionId) {
      const claimedRaw = localStorage.getItem(CLAIMED_GAME_SESSIONS_KEY);
      const claimed: string[] = claimedRaw ? JSON.parse(claimedRaw) : [];
      if (!claimed.includes(sessionId)) {
        localStorage.setItem(
          CLAIMED_GAME_SESSIONS_KEY,
          JSON.stringify([...claimed, sessionId])
        );
      }
    }
    window.dispatchEvent(new CustomEvent('mich-game-purchased', { detail: { gameId } }));
  } catch {}
}

export function resellPurchasedGame(
  gameId: string,
  priceEur: number
): { success: boolean; coinsReceived: number } {
  if (typeof window === 'undefined' || !gameId) {
    return { success: false, coinsReceived: 0 };
  }
  try {
    const list = getPurchasedGameIds();
    if (!list.includes(gameId)) {
      return { success: false, coinsReceived: 0 };
    }
    const updated = list.filter((id) => id !== gameId);
    localStorage.setItem(PURCHASED_GAMES_KEY, JSON.stringify(updated));
    const coinsReceived = Math.max(50, Math.round((Number(priceEur) || 1) * 80));
    window.dispatchEvent(new CustomEvent('mich-game-purchased', { detail: { gameId } }));
    return { success: true, coinsReceived };
  } catch {
    return { success: false, coinsReceived: 0 };
  }
}

export function isGameSessionClaimed(sessionId: string): boolean {
  if (typeof window === 'undefined' || !sessionId) return false;
  try {
    const raw = localStorage.getItem(CLAIMED_GAME_SESSIONS_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    return list.includes(sessionId);
  } catch {
    return false;
  }
}

export async function purchaseGameWithCoins(
  supabase: any,
  gameId: string,
  coinsCost: number
): Promise<{ success: boolean; error?: string }> {
  if (!gameId) return { success: false, error: 'Spiel nicht gefunden.' };
  if (hasPurchasedGame(gameId)) return { success: true };

  const cost = Math.max(0, Math.round(coinsCost));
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

  markGamePurchased(gameId, `coins-${Date.now()}`);
  playCoinSound();
  await syncStateToSupabaseAccount();
  return { success: true };
}
