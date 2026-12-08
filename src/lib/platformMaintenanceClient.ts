'use client';

import { createClient } from '@/lib/supabase/client';
import type {
  MaintenanceAreasMap,
  MaintenanceAreaMessagesMap,
} from '@/lib/maintenanceAreas';

export interface ClientMaintenancePayload {
  enabled: boolean;
  message: string;
  estimatedEnd: string;
  areas: MaintenanceAreasMap;
  areaMessages: MaintenanceAreaMessagesMap;
  updatedAt?: string;
}

const LOCAL_KEY = 'mich_global_maintenance_v1';

export function isStaticHostEnvironment(): boolean {
  if (Boolean(process.env.NEXT_PUBLIC_BASE_PATH)) return true;
  if (typeof window !== 'undefined' && window.location.hostname.includes('github.io')) {
    return true;
  }
  return false;
}

export function readLocalMaintenance(): ClientMaintenancePayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      message: parsed.message || '',
      estimatedEnd: parsed.estimatedEnd || '',
      areas: parsed.areas && typeof parsed.areas === 'object' ? parsed.areas : {},
      areaMessages:
        parsed.areaMessages && typeof parsed.areaMessages === 'object'
          ? parsed.areaMessages
          : {},
      updatedAt: parsed.updatedAt || '',
    };
  } catch {
    return null;
  }
}

export function writeLocalMaintenance(payload: ClientMaintenancePayload) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(payload));
  } catch {}
}

export async function fetchMaintenanceClient(): Promise<ClientMaintenancePayload | null> {
  const local = readLocalMaintenance();
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value, updated_at')
      .eq('key', 'maintenance')
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const v = data.value as any;
      const remote: ClientMaintenancePayload = {
        enabled: Boolean(v.enabled),
        message: v.message || '',
        estimatedEnd: v.estimatedEnd || '',
        areas: v.areas && typeof v.areas === 'object' ? v.areas : {},
        areaMessages:
          v.areaMessages && typeof v.areaMessages === 'object' ? v.areaMessages : {},
        updatedAt: data.updated_at || v.updatedAt || '',
      };
      writeLocalMaintenance(remote);
      return remote;
    }
  } catch {}
  return local;
}

export async function saveMaintenanceClient(
  payload: ClientMaintenancePayload
): Promise<{ savedToSupabase: boolean }> {
  const enriched: ClientMaintenancePayload = {
    ...payload,
    updatedAt: new Date().toISOString(),
  };
  writeLocalMaintenance(enriched);

  try {
    const supabase = createClient();
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: 'maintenance',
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
