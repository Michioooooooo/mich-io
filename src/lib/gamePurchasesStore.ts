'use client';

const PURCHASED_GAMES_KEY = 'mich_purchased_games_v1';
const CLAIMED_GAME_SESSIONS_KEY = 'mich_claimed_game_sessions_v1';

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
