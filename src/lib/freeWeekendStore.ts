'use client';

export interface FreeWeekendConfig {
  enabled: boolean;
  startsAt: string; // ISO or datetime-local string
  endsAt: string;   // ISO or datetime-local string
  label?: string;
  updatedAt?: string;
}

const LOCAL_PREFIX = 'mich_free_weekend_v1_';
const SETTINGS_KEY = 'free_weekend_games_v1';

export const DEFAULT_FREE_WEEKEND: FreeWeekendConfig = {
  enabled: false,
  startsAt: '',
  endsAt: '',
  label: 'Free Weekend',
};

export function toDatetimeLocal(isoOrLocal: string): string {
  if (!isoOrLocal) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(isoOrLocal)) return isoOrLocal;
  const d = new Date(isoOrLocal);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getNextWeekendWindow(): { startsAt: string; endsAt: string } {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 5=Fri, 6=Sat
  const start = new Date(now);
  const end = new Date(now);

  if (day === 5 || day === 6 || day === 0) {
    // Already in weekend -> start right now (or Friday 18:00), end Sunday 23:59
    const daysToSunday = day === 0 ? 0 : 7 - day;
    end.setDate(now.getDate() + daysToSunday);
    end.setHours(23, 59, 0, 0);
    return {
      startsAt: toDatetimeLocal(now.toISOString()),
      endsAt: toDatetimeLocal(end.toISOString()),
    };
  }

  // Upcoming Friday 18:00 -> Sunday 23:59
  const daysToFriday = 5 - day;
  start.setDate(now.getDate() + daysToFriday);
  start.setHours(18, 0, 0, 0);
  end.setDate(start.getDate() + 2);
  end.setHours(23, 59, 0, 0);
  return {
    startsAt: toDatetimeLocal(start.toISOString()),
    endsAt: toDatetimeLocal(end.toISOString()),
  };
}

export function isFreeWeekendActive(
  cfg: FreeWeekendConfig | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!cfg || !cfg.enabled) return false;
  if (cfg.startsAt) {
    const startMs = new Date(cfg.startsAt).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (cfg.endsAt) {
    const endMs = new Date(cfg.endsAt).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

export function isFreeWeekendUpcoming(
  cfg: FreeWeekendConfig | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!cfg || !cfg.enabled || !cfg.startsAt) return false;
  const startMs = new Date(cfg.startsAt).getTime();
  return !Number.isNaN(startMs) && nowMs < startMs;
}

export function formatFreeWeekendRemaining(endsAt: string, nowMs: number = Date.now()): string {
  if (!endsAt) return 'Aktiv';
  const endMs = new Date(endsAt).getTime();
  if (Number.isNaN(endMs)) return 'Aktiv';
  const diff = Math.max(0, endMs - nowMs);
  const totalMins = Math.floor(diff / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}T ${hours}Std ${mins}Min`;
  if (hours > 0) return `${hours}Std ${mins}Min`;
  return `${mins}Min`;
}

export function getLocalFreeWeekend(gameId: string): FreeWeekendConfig {
  if (typeof window === 'undefined' || !gameId) return { ...DEFAULT_FREE_WEEKEND };
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + gameId);
    if (!raw) return { ...DEFAULT_FREE_WEEKEND };
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      startsAt: typeof parsed.startsAt === 'string' ? parsed.startsAt : '',
      endsAt: typeof parsed.endsAt === 'string' ? parsed.endsAt : '',
      label: typeof parsed.label === 'string' && parsed.label.trim() ? parsed.label : 'Free Weekend',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return { ...DEFAULT_FREE_WEEKEND };
  }
}

function writeLocalFreeWeekend(gameId: string, cfg: FreeWeekendConfig) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(LOCAL_PREFIX + gameId, JSON.stringify(cfg));
    window.dispatchEvent(
      new CustomEvent('mich-free-weekend-updated', { detail: { gameId, config: cfg } })
    );
  } catch {}
}

export async function fetchFreeWeekend(
  supabase: any,
  gameId: string
): Promise<FreeWeekendConfig> {
  const local = getLocalFreeWeekend(gameId);
  if (!gameId) return local;
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const map = data.value as Record<string, FreeWeekendConfig>;
      const remote = map[gameId];
      if (remote && typeof remote === 'object') {
        const normalized: FreeWeekendConfig = {
          enabled: Boolean(remote.enabled),
          startsAt: typeof remote.startsAt === 'string' ? remote.startsAt : '',
          endsAt: typeof remote.endsAt === 'string' ? remote.endsAt : '',
          label:
            typeof remote.label === 'string' && remote.label.trim()
              ? remote.label
              : 'Free Weekend',
          updatedAt: typeof remote.updatedAt === 'string' ? remote.updatedAt : '',
        };
        writeLocalFreeWeekend(gameId, normalized);
        return normalized;
      }
    }
  } catch {}
  return local;
}

export async function saveFreeWeekend(
  supabase: any,
  gameId: string,
  cfg: FreeWeekendConfig
): Promise<{ savedToSupabase: boolean; config: FreeWeekendConfig }> {
  const enriched: FreeWeekendConfig = {
    enabled: Boolean(cfg.enabled),
    startsAt: cfg.startsAt || '',
    endsAt: cfg.endsAt || '',
    label: cfg.label?.trim() || 'Free Weekend',
    updatedAt: new Date().toISOString(),
  };

  writeLocalFreeWeekend(gameId, enriched);

  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    const currentMap: Record<string, FreeWeekendConfig> =
      data?.value && typeof data.value === 'object' ? { ...data.value } : {};

    currentMap[gameId] = enriched;

    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: currentMap,
        updated_at: enriched.updatedAt,
      },
      { onConflict: 'key' }
    );
    return { savedToSupabase: !error, config: enriched };
  } catch {
    return { savedToSupabase: false, config: enriched };
  }
}
