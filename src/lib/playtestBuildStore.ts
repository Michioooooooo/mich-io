'use client';

import { createClient } from '@/lib/supabase/client';

export interface GamePlaytestBuildConfig {
  enabled: boolean;
  zipUrl: string;
  zipName: string;
  version: string;
  notes: string;
  feedbackUrl: string;
  requirePassword: boolean;
  password: string;
  updatedAt?: string;
}

const LOCAL_PREFIX = 'mich_game_playtest_build_v1_';
const UNLOCKED_PREFIX = 'mich_unlocked_playtest_build_v1_';

export function getLocalPlaytestBuildConfig(gameId: string): GamePlaytestBuildConfig | null {
  if (typeof window === 'undefined' || !gameId) return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${gameId}`);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return null;
    return {
      enabled: Boolean(p.enabled),
      zipUrl: String(p.zipUrl || ''),
      zipName: String(p.zipName || 'playtest-build.zip'),
      version: p.version ? String(p.version) : 'playtest',
      notes: String(p.notes || ''),
      feedbackUrl: String(p.feedbackUrl || ''),
      requirePassword: Boolean(p.requirePassword),
      password: String(p.password || ''),
      updatedAt: p.updatedAt ? String(p.updatedAt) : '',
    };
  } catch {
    return null;
  }
}

export function setLocalPlaytestBuildConfig(gameId: string, config: GamePlaytestBuildConfig) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(`${LOCAL_PREFIX}${gameId}`, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('mich-playtest-build-updated', { detail: { gameId } }));
  } catch {}
}

export async function fetchGamePlaytestBuildConfig(
  gameId: string
): Promise<GamePlaytestBuildConfig | null> {
  const local = getLocalPlaytestBuildConfig(gameId);
  if (!gameId) return local;
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value, updated_at')
      .eq('key', `playtest_build_${gameId}`)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const v = data.value as any;
      const remote: GamePlaytestBuildConfig = {
        enabled: Boolean(v.enabled),
        zipUrl: String(v.zipUrl || ''),
        zipName: String(v.zipName || 'playtest-build.zip'),
        version: v.version ? String(v.version) : 'playtest',
        notes: String(v.notes || ''),
        feedbackUrl: String(v.feedbackUrl || ''),
        requirePassword: Boolean(v.requirePassword),
        password: String(v.password || ''),
        updatedAt: data.updated_at || v.updatedAt || '',
      };
      setLocalPlaytestBuildConfig(gameId, remote);
      return remote;
    }
  } catch {}
  return local;
}

export async function saveGamePlaytestBuildConfig(
  gameId: string,
  config: GamePlaytestBuildConfig
): Promise<{ savedToSupabase: boolean }> {
  const enriched: GamePlaytestBuildConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  setLocalPlaytestBuildConfig(gameId, enriched);

  try {
    const supabase = createClient();
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: `playtest_build_${gameId}`,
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

export function isPlaytestBuildUnlocked(gameId: string): boolean {
  if (typeof window === 'undefined' || !gameId) return false;
  try {
    return sessionStorage.getItem(`${UNLOCKED_PREFIX}${gameId}`) === '1';
  } catch {
    return false;
  }
}

export function unlockPlaytestBuildWithPassword(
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
