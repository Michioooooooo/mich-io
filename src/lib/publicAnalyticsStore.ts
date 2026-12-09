'use client';

import { createClient } from '@/lib/supabase/client';
import { GameAnalyticsData, getGameAnalytics } from '@/lib/premiumStore';

export interface PublicGameAnalytics extends GameAnalyticsData {
  daily?: Record<string, number>;
  livePlayers?: number;
  liveBots?: number;
  liveUpdatedAt?: string;
}

export const LIVE_PLAYERS_JS_SNIPPET = `// Sende Live-Spieler & Bots aus deinem Spiel an mich.io:
window.parent.postMessage({
  type: 'MICH_SET_LIVE_PLAYERS',
  players: 24, // Gesamt-Spieler (z. B. Spieler + Bots)
  bots: 18     // Optional: Anzahl Bots davon
}, '*');

// Optional: Gesamt-Plays erhöhen (z. B. pro Bot-Runde):
// window.parent.postMessage({ type: 'MICH_ADD_PLAYS', count: 1 }, '*');`;

const ANALYTICS_PREFIX = 'mich_game_analytics_v1_';

function ensureDailyPlays(
  dailyPlays?: number[],
  daily?: Record<string, number>
): number[] {
  if (Array.isArray(dailyPlays) && dailyPlays.length === 7) {
    return dailyPlays.map((n) => Number(n || 0));
  }
  return Array.from({ length: 7 }, (_, i) => {
    const key = new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10);
    return Number(daily?.[key] || 0);
  });
}

function mergeAnalytics(local: PublicGameAnalytics, remote: PublicGameAnalytics): PublicGameAnalytics {
  const daily: Record<string, number> = { ...(local.daily || {}) };
  for (const [day, count] of Object.entries(remote.daily || {})) {
    daily[day] = Math.max(Number(daily[day] || 0), Number(count || 0));
  }
  const localArr = ensureDailyPlays(local.dailyPlays, local.daily);
  const remoteArr = ensureDailyPlays(remote.dailyPlays, remote.daily);
  const dailyPlays = localArr.map((v, i) => Math.max(v, remoteArr[i] || 0));

  return {
    plays: Math.max(local.plays || 0, remote.plays || 0),
    totalSeconds: Math.max(local.totalSeconds || 0, remote.totalSeconds || 0),
    dailyPlays,
    daily,
    livePlayers: remote.livePlayers ?? local.livePlayers ?? 0,
    liveBots: remote.liveBots ?? local.liveBots ?? 0,
    liveUpdatedAt: remote.liveUpdatedAt || local.liveUpdatedAt,
  };
}

export async function fetchPublicGameAnalytics(gameKey: string): Promise<PublicGameAnalytics> {
  const local = getGameAnalytics(gameKey) as PublicGameAnalytics;
  if (!gameKey) return local;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', `analytics_${gameKey}`)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const v = data.value as Partial<PublicGameAnalytics>;
      const daily = v.daily && typeof v.daily === 'object' ? v.daily : {};
      const remote: PublicGameAnalytics = {
        plays: Number(v.plays || 0),
        totalSeconds: Number(v.totalSeconds || 0),
        dailyPlays: ensureDailyPlays(v.dailyPlays, daily),
        daily,
        livePlayers: Number(v.livePlayers || 0),
        liveBots: Number(v.liveBots || 0),
        liveUpdatedAt: v.liveUpdatedAt,
      };
      const merged = mergeAnalytics(local, remote);
      try {
        localStorage.setItem(ANALYTICS_PREFIX + gameKey, JSON.stringify(merged));
      } catch {}
      return merged;
    }
  } catch {}

  return {
    ...local,
    dailyPlays: ensureDailyPlays(local.dailyPlays, local.daily),
  };
}

export async function updatePublicLivePlayers(
  gameKey: string,
  players: number,
  bots = 0
): Promise<void> {
  if (!gameKey) return;
  const safePlayers = Math.max(0, Math.round(Number(players) || 0));
  const safeBots = Math.max(0, Math.round(Number(bots) || 0));
  const nowIso = new Date().toISOString();

  try {
    const local = getGameAnalytics(gameKey) as PublicGameAnalytics;
    const nextLocal: PublicGameAnalytics = {
      ...local,
      dailyPlays: ensureDailyPlays(local.dailyPlays, local.daily),
      livePlayers: safePlayers,
      liveBots: safeBots,
      liveUpdatedAt: nowIso,
    };
    localStorage.setItem(ANALYTICS_PREFIX + gameKey, JSON.stringify(nextLocal));
    window.dispatchEvent(
      new CustomEvent('mich-public-analytics-updated', { detail: { gameKey, data: nextLocal } })
    );
  } catch {}

  try {
    const supabase = createClient();
    const key = `analytics_${gameKey}`;
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();

    const currentRemote =
      data?.value && typeof data.value === 'object' ? (data.value as PublicGameAnalytics) : ({} as Partial<PublicGameAnalytics>);
    const next: PublicGameAnalytics = {
      plays: Number(currentRemote.plays || 0),
      totalSeconds: Number(currentRemote.totalSeconds || 0),
      dailyPlays: ensureDailyPlays(currentRemote.dailyPlays, currentRemote.daily),
      daily: currentRemote.daily || {},
      livePlayers: safePlayers,
      liveBots: safeBots,
      liveUpdatedAt: nowIso,
    };

    await supabase.from('platform_settings').upsert(
      {
        key,
        value: next,
        updated_at: nowIso,
      },
      { onConflict: 'key' }
    );
  } catch {}
}

export async function pushPublicGameAnalytics(
  gameKey: string,
  addPlays = 0,
  addSeconds = 0
): Promise<void> {
  if (!gameKey || (addPlays <= 0 && addSeconds <= 0)) return;
  try {
    const supabase = createClient();
    const key = `analytics_${gameKey}`;
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();

    const currentRemote: PublicGameAnalytics =
      data?.value && typeof data.value === 'object'
        ? {
            plays: Number((data.value as any).plays || 0),
            totalSeconds: Number((data.value as any).totalSeconds || 0),
            dailyPlays: ensureDailyPlays((data.value as any).dailyPlays, (data.value as any).daily),
            daily:
              (data.value as any).daily && typeof (data.value as any).daily === 'object'
                ? { ...(data.value as any).daily }
                : {},
            livePlayers: Number((data.value as any).livePlayers || 0),
            liveBots: Number((data.value as any).liveBots || 0),
          }
        : {
            plays: 0,
            totalSeconds: 0,
            dailyPlays: [0, 0, 0, 0, 0, 0, 0],
            daily: {},
          };

    const today = new Date().toISOString().slice(0, 10);
    const local = getGameAnalytics(gameKey) as PublicGameAnalytics;
    const nextDaily = {
      ...(currentRemote.daily || {}),
      [today]: Math.max(
        Number(local.daily?.[today] || 0),
        Number(currentRemote.daily?.[today] || 0) + addPlays
      ),
    };
    const localArr = ensureDailyPlays(local.dailyPlays, local.daily);
    const remoteArr = ensureDailyPlays(currentRemote.dailyPlays, nextDaily);
    const mergedArr = localArr.map((v, i) => Math.max(v, remoteArr[i] || 0));

    const next: PublicGameAnalytics = {
      plays: Math.max(local.plays || 0, currentRemote.plays + addPlays),
      totalSeconds: Math.max(local.totalSeconds || 0, currentRemote.totalSeconds + addSeconds),
      dailyPlays: mergedArr,
      daily: nextDaily,
      livePlayers: currentRemote.livePlayers ?? local.livePlayers ?? 0,
      liveBots: currentRemote.liveBots ?? local.liveBots ?? 0,
    };

    try {
      localStorage.setItem(ANALYTICS_PREFIX + gameKey, JSON.stringify(next));
      window.dispatchEvent(
        new CustomEvent('mich-public-analytics-updated', { detail: { gameKey, data: next } })
      );
    } catch {}

    await supabase.from('platform_settings').upsert(
      {
        key,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}
}

export function formatPublicPlaytime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs} Std. ${mins % 60} Min.`;
  if (mins > 0) return `${mins} Min.`;
  return `${s} Sek.`;
}
