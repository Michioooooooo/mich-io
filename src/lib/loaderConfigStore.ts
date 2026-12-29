'use client';

export interface GameLoaderConfig {
  enabled: boolean;
  accentColor: string;
  subtitle: string;
  bgImageUrl: string;
  showCyberGrid: boolean;
  tips: string[];
}

export const DEFAULT_LOADER_CONFIG: GameLoaderConfig = {
  enabled: false,
  accentColor: '',
  subtitle: '',
  bgImageUrl: '',
  showCyberGrid: true,
  tips: [],
};

const SETTINGS_KEY = 'game_loader_configs_v1';
const LOCAL_PREFIX = 'mich_game_loader_cfg_';

function normalize(raw: any): GameLoaderConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_LOADER_CONFIG };
  return {
    enabled: Boolean(raw.enabled),
    accentColor: typeof raw.accentColor === 'string' ? raw.accentColor.trim() : '',
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle.slice(0, 120) : '',
    bgImageUrl: typeof raw.bgImageUrl === 'string' ? raw.bgImageUrl.trim() : '',
    showCyberGrid: raw.showCyberGrid !== false,
    tips: Array.isArray(raw.tips)
      ? raw.tips
          .map((t: any) => String(t || '').trim().slice(0, 120))
          .filter(Boolean)
          .slice(0, 6)
      : [],
  };
}

export function getLocalLoaderConfig(gameId: string): GameLoaderConfig {
  if (typeof window === 'undefined' || !gameId) return { ...DEFAULT_LOADER_CONFIG };
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${gameId}`);
    if (raw) return normalize(JSON.parse(raw));
  } catch {}
  return { ...DEFAULT_LOADER_CONFIG };
}

export function setLocalLoaderConfig(gameId: string, cfg: GameLoaderConfig): void {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(`${LOCAL_PREFIX}${gameId}`, JSON.stringify(normalize(cfg)));
    window.dispatchEvent(new CustomEvent('mich-loader-config-updated', { detail: { gameId } }));
  } catch {}
}

export async function fetchAllLoaderConfigs(
  supabase: any
): Promise<Record<string, GameLoaderConfig>> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const out: Record<string, GameLoaderConfig> = {};
      for (const [k, v] of Object.entries(data.value as Record<string, any>)) {
        out[k] = normalize(v);
      }
      return out;
    }
  } catch {}
  return {};
}

export async function fetchGameLoaderConfig(
  supabase: any,
  gameId: string
): Promise<GameLoaderConfig> {
  if (!gameId) return { ...DEFAULT_LOADER_CONFIG };
  const map = await fetchAllLoaderConfigs(supabase);
  if (map[gameId]) {
    setLocalLoaderConfig(gameId, map[gameId]);
    return map[gameId];
  }
  return getLocalLoaderConfig(gameId);
}

export async function saveGameLoaderConfig(
  supabase: any,
  gameId: string,
  cfg: GameLoaderConfig
): Promise<boolean> {
  const clean = normalize(cfg);
  setLocalLoaderConfig(gameId, clean);
  if (!gameId) return false;
  try {
    const existing = await fetchAllLoaderConfigs(supabase);
    const next: Record<string, GameLoaderConfig> = { ...existing, [gameId]: clean };
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}
