'use client';

export interface GameBuildUpdateRecord {
  gameId: string;
  version: string;
  fileName: string;
  platform: string;
  fileSize: number;
  updatedAt: string;
}

const LOCAL_PREFIX = 'mich_build_update_v1_';
const GLOBAL_KEY = 'game_build_updates_v1';

export function isBuildFresh(isoDate?: string | null, hours = 72): boolean {
  if (!isoDate) return false;
  const ms = new Date(isoDate).getTime();
  if (Number.isNaN(ms)) return false;
  return Date.now() - ms <= hours * 60 * 60 * 1000;
}

export function formatBuildRelativeTime(isoDate?: string | null): string {
  if (!isoDate) return 'Unbekannt';
  const ms = new Date(isoDate).getTime();
  if (Number.isNaN(ms)) return 'Unbekannt';
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 2) return 'Gerade eben';
  if (diffMin < 60) return `Vor ${diffMin} Min.`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `Vor ${diffHrs} Std.`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays === 1) return 'Gestern';
  if (diffDays < 30) return `Vor ${diffDays} Tagen`;
  return new Date(ms).toLocaleDateString('de-DE');
}

export function getLocalGameBuildUpdate(gameId: string): GameBuildUpdateRecord | null {
  if (typeof window === 'undefined' || !gameId) return null;
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + gameId);
    if (!raw) return null;
    return JSON.parse(raw) as GameBuildUpdateRecord;
  } catch {
    return null;
  }
}

export async function fetchAllBuildUpdatesMap(
  supabase: any
): Promise<Record<string, GameBuildUpdateRecord>> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      return data.value as Record<string, GameBuildUpdateRecord>;
    }
  } catch {}
  return {};
}

export async function fetchGameBuildUpdate(
  supabase: any,
  gameId: string
): Promise<GameBuildUpdateRecord | null> {
  const local = getLocalGameBuildUpdate(gameId);
  if (!gameId) return local;
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const map = data.value as Record<string, GameBuildUpdateRecord>;
      if (map[gameId]) {
        try {
          localStorage.setItem(LOCAL_PREFIX + gameId, JSON.stringify(map[gameId]));
        } catch {}
        return map[gameId];
      }
    }
  } catch {}
  return local;
}

export async function recordBuildUpdate(
  supabase: any,
  gameId: string,
  info: Omit<GameBuildUpdateRecord, 'gameId' | 'updatedAt'>
): Promise<GameBuildUpdateRecord> {
  const rec: GameBuildUpdateRecord = {
    gameId,
    version: info.version || '1.0.0',
    fileName: info.fileName || 'build.zip',
    platform: info.platform || 'web',
    fileSize: Math.max(0, Number(info.fileSize) || 0),
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(LOCAL_PREFIX + gameId, JSON.stringify(rec));
    window.dispatchEvent(new CustomEvent('mich-build-updated', { detail: { gameId } }));
  } catch {}
  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_KEY)
      .maybeSingle();
    const map: Record<string, GameBuildUpdateRecord> =
      data?.value && typeof data.value === 'object'
        ? { ...(data.value as Record<string, GameBuildUpdateRecord>) }
        : {};
    map[gameId] = rec;
    await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: map,
        updated_at: rec.updatedAt,
      },
      { onConflict: 'key' }
    );
  } catch {}
  return rec;
}
