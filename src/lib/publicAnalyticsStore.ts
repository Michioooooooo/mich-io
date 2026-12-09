'use client';

import { createClient } from '@/lib/supabase/client';
import { GameAnalyticsData, getGameAnalytics } from '@/lib/premiumStore';

const ANALYTICS_PREFIX = 'mich_game_analytics_v1_';

function mergeAnalytics(local: GameAnalyticsData, remote: GameAnalyticsData): GameAnalyticsData {
  const daily: Record<string, number> = { ...(local.daily || {}) };
  for (const [day, count] of Object.entries(remote.daily || {})) {
    daily[day] = Math.max(Number(daily[day] || 0), Number(count || 0));
  }
  return {
    plays: Math.max(local.plays || 0, remote.plays || 0),
    totalSeconds: Math.max(local.totalSeconds || 0, remote.totalSeconds || 0),
    daily,
  };
}

export async function fetchPublicGameAnalytics(gameKey: string): Promise<GameAnalyticsData> {
  const local = getGameAnalytics(gameKey);
  if (!gameKey) return local;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', `analytics_${gameKey}`)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const v = data.value as Partial<GameAnalyticsData>;
      const remote: GameAnalyticsData = {
        plays: Number(v.plays || 0),
        totalSeconds: Number(v.totalSeconds || 0),
        daily: v.daily && typeof v.daily === 'object' ? v.daily : {},
      };
      const merged = mergeAnalytics(local, remote);
      try {
        localStorage.setItem(ANALYTICS_PREFIX + gameKey, JSON.stringify(merged));
      } catch {}
      return merged;
    }
  } catch {}

  return local;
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

    const currentRemote: GameAnalyticsData =
      data?.value && typeof data.value === 'object'
        ? {
            plays: Number((data.value as any).plays || 0),
            totalSeconds: Number((data.value as any).totalSeconds || 0),
            daily:
              (data.value as any).daily && typeof (data.value as any).daily === 'object'
                ? { ...(data.value as any).daily }
                : {},
          }
        : { plays: 0, totalSeconds: 0, daily: {} };

    const today = new Date().toISOString().slice(0, 10);
    const local = getGameAnalytics(gameKey);
    const next: GameAnalyticsData = {
      plays: Math.max(local.plays, currentRemote.plays + addPlays),
      totalSeconds: Math.max(local.totalSeconds, currentRemote.totalSeconds + addSeconds),
      daily: {
        ...currentRemote.daily,
        [today]: Math.max(
          Number(local.daily?.[today] || 0),
          Number(currentRemote.daily?.[today] || 0) + addPlays
        ),
      },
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
