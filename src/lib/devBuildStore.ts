'use client';

import { createClient } from '@/lib/supabase/client';

export interface GameDevBuildConfig {
  enabled: boolean;
  devZipUrl: string;
  devZipName: string;
  devZipPassword: string;
  version?: string;
  updatedAt?: string;
}

const LOCAL_PREFIX = 'mich_game_dev_build_v1_';
const UNLOCKED_PREFIX = 'mich_unlocked_dev_build_v1_';

export function getLocalDevBuildConfig(gameId: string): GameDevBuildConfig | null {
  if (typeof window === 'undefined' || !gameId) return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${gameId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      enabled: Boolean(parsed.enabled),
      devZipUrl: String(parsed.devZipUrl || ''),
      devZipName: String(parsed.devZipName || 'dev-build.zip'),
      devZipPassword: String(parsed.devZipPassword || ''),
      version: parsed.version ? String(parsed.version) : 'dev',
      updatedAt: parsed.updatedAt ? String(parsed.updatedAt) : '',
    };
  } catch {
    return null;
  }
}

export function setLocalDevBuildConfig(gameId: string, config: GameDevBuildConfig) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(`${LOCAL_PREFIX}${gameId}`, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('mich-dev-build-updated', { detail: { gameId } }));
  } catch {}
}

export async function fetchGameDevBuildConfig(gameId: string): Promise<GameDevBuildConfig | null> {
  const local = getLocalDevBuildConfig(gameId);
  if (!gameId) return local;
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value, updated_at')
      .eq('key', `dev_build_${gameId}`)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const v = data.value as any;
      const remote: GameDevBuildConfig = {
        enabled: Boolean(v.enabled),
        devZipUrl: String(v.devZipUrl || ''),
        devZipName: String(v.devZipName || 'dev-build.zip'),
        devZipPassword: String(v.devZipPassword || ''),
        version: v.version ? String(v.version) : 'dev',
        updatedAt: data.updated_at || v.updatedAt || '',
      };
      setLocalDevBuildConfig(gameId, remote);
      return remote;
    }
  } catch {}
  return local;
}

export async function saveGameDevBuildConfig(
  gameId: string,
  config: GameDevBuildConfig
): Promise<{ savedToSupabase: boolean }> {
  const enriched: GameDevBuildConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  setLocalDevBuildConfig(gameId, enriched);

  try {
    const supabase = createClient();
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: `dev_build_${gameId}`,
        value: enriched,
        updated_at: enriched.updatedAt,
      },
      { onConflict: 'key' }
    );
    return { savedToSupabase: !error };
  } catch {
    return { savedToSupabase: false };
  }
}

export function isDevBuildUnlocked(gameId: string): boolean {
  if (typeof window === 'undefined' || !gameId) return false;
  try {
    return sessionStorage.getItem(`${UNLOCKED_PREFIX}${gameId}`) === '1';
  } catch {
    return false;
  }
}

export function unlockDevBuildWithPassword(
  gameId: string,
  expectedPassword: string,
  enteredPassword: string
): boolean {
  if (!expectedPassword || enteredPassword.trim() !== expectedPassword.trim()) {
    return false;
  }
  if (typeof window !== 'undefined' && gameId) {
    try {
      sessionStorage.setItem(`${UNLOCKED_PREFIX}${gameId}`, '1');
    } catch {}
  }
  return true;
}
