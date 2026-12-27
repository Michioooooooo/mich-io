'use client';

import { addCoins, playCoinSound } from '@/lib/coinsStore';

export interface CreatorCodeRecord {
  id: string;
  user_id: string | null;
  code: string;
  creator_name: string;
  is_active: boolean;
  supporters_count: number;
  purchases_count: number;
  earned_coins: number;
  created_at: string;
}

export interface ActiveCreatorSupport {
  code: string;
  creatorName: string;
  userId: string | null;
  expiresAt: number;
}

const ACTIVE_CREATOR_KEY = 'mich_active_creator_code_v1';
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
export const CREATOR_SHARE_PERCENT = 75;
export const CREATOR_SHARE_RATE = CREATOR_SHARE_PERCENT / 100;
export const CHRISTMAS_CREATOR_SHARE_PERCENT = 100;
export const CHRISTMAS_PROMO_START_ISO = '2026-12-21T00:00:00+01:00';
export const CHRISTMAS_PROMO_END_ISO = '2026-12-24T23:59:59+01:00';
export const DOOMSDAY_CREATOR_SHARE_PERCENT = 300;
export const DOOMSDAY_PROMO_START_ISO = '2026-12-25T00:00:00+01:00';
export const DOOMSDAY_PROMO_END_ISO = '2026-12-27T15:00:00+01:00';
export const IRON_MAN_CREATOR_SHARE_PERCENT = 600;
export const IRON_MAN_PROMO_START_ISO = '2026-12-27T00:00:00+01:00';
export const IRON_MAN_PROMO_END_ISO = '2026-12-31T23:59:59+01:00';
export const MINECRAFT_CREATOR_SHARE_PERCENT = 3000;
export const MINECRAFT_PROMO_START_ISO = '2026-12-27T23:26:00+01:00';
export const MINECRAFT_PROMO_END_ISO = '2026-12-28T01:26:00+01:00';

export function isMinecraftCreatorShareActive(nowMs: number = Date.now()): boolean {
  const start = new Date(MINECRAFT_PROMO_START_ISO).getTime();
  const end = new Date(MINECRAFT_PROMO_END_ISO).getTime();
  return nowMs >= start && nowMs <= end;
}

export function isDoomsdayEventExpired(nowMs: number = Date.now()): boolean {
  const end = new Date(DOOMSDAY_PROMO_END_ISO).getTime();
  return nowMs > end;
}

export function isIronManCreatorShareActive(nowMs: number = Date.now()): boolean {
  const start = new Date(IRON_MAN_PROMO_START_ISO).getTime();
  const end = new Date(IRON_MAN_PROMO_END_ISO).getTime();
  return nowMs >= start && nowMs <= end;
}

export function isDoomsdayCreatorShareActive(nowMs: number = Date.now()): boolean {
  const start = new Date(DOOMSDAY_PROMO_START_ISO).getTime();
  const end = new Date(DOOMSDAY_PROMO_END_ISO).getTime();
  return nowMs >= start && nowMs <= end;
}

export function isChristmasCreatorShareActive(nowMs: number = Date.now()): boolean {
  const start = new Date(CHRISTMAS_PROMO_START_ISO).getTime();
  const end = new Date(CHRISTMAS_PROMO_END_ISO).getTime();
  return nowMs >= start && nowMs <= end;
}

export function getBaseCreatorSharePercent(nowMs: number = Date.now()): number {
  if (isMinecraftCreatorShareActive(nowMs)) return MINECRAFT_CREATOR_SHARE_PERCENT;
  if (isIronManCreatorShareActive(nowMs)) return IRON_MAN_CREATOR_SHARE_PERCENT;
  if (isDoomsdayCreatorShareActive(nowMs)) return DOOMSDAY_CREATOR_SHARE_PERCENT;
  return isChristmasCreatorShareActive(nowMs)
    ? CHRISTMAS_CREATOR_SHARE_PERCENT
    : CREATOR_SHARE_PERCENT;
}

export interface DoubleCreatorEventConfig {
  enabled: boolean;
  title: string;
  multiplier: number; // e.g. 2 for 2x (150% Coins)
  endsAt: string; // ISO string or ''
  updatedAt?: string;
}

const DOUBLE_EVENT_LOCAL_KEY = 'mich_double_creator_event_v1';
const DOUBLE_EVENT_SETTINGS_KEY = 'double_creator_weekend';

export const DEFAULT_DOUBLE_CREATOR_EVENT: DoubleCreatorEventConfig = {
  enabled: false,
  title: 'Doppel-Creator-Wochenende',
  multiplier: 2,
  endsAt: '',
};

export function isDoubleCreatorEventActive(cfg: DoubleCreatorEventConfig | null | undefined): boolean {
  if (!cfg || !cfg.enabled) return false;
  if (cfg.endsAt) {
    const endMs = new Date(cfg.endsAt).getTime();
    if (!Number.isNaN(endMs) && Date.now() >= endMs) {
      return false;
    }
  }
  return true;
}

export function getEffectiveCreatorSharePercent(
  cfg: DoubleCreatorEventConfig | null | undefined
): number {
  const basePercent = getBaseCreatorSharePercent();
  if (!isDoubleCreatorEventActive(cfg)) return basePercent;
  const mult = Math.max(1, Number(cfg?.multiplier) || 2);
  return Math.round(basePercent * mult);
}

export function getLocalDoubleCreatorEvent(): DoubleCreatorEventConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_DOUBLE_CREATOR_EVENT };
  try {
    const raw = localStorage.getItem(DOUBLE_EVENT_LOCAL_KEY);
    if (!raw) return { ...DEFAULT_DOUBLE_CREATOR_EVENT };
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : DEFAULT_DOUBLE_CREATOR_EVENT.title,
      multiplier: Math.max(1, Math.min(5, Number(parsed.multiplier) || 2)),
      endsAt: typeof parsed.endsAt === 'string' ? parsed.endsAt : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return { ...DEFAULT_DOUBLE_CREATOR_EVENT };
  }
}

function writeLocalDoubleCreatorEvent(cfg: DoubleCreatorEventConfig) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DOUBLE_EVENT_LOCAL_KEY, JSON.stringify(cfg));
  } catch {}
}

export async function fetchDoubleCreatorEvent(supabase: any): Promise<DoubleCreatorEventConfig> {
  const local = getLocalDoubleCreatorEvent();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value, updated_at')
      .eq('key', DOUBLE_EVENT_SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const v = data.value as any;
      const remote: DoubleCreatorEventConfig = {
        enabled: Boolean(v.enabled),
        title: typeof v.title === 'string' && v.title.trim() ? v.title : DEFAULT_DOUBLE_CREATOR_EVENT.title,
        multiplier: Math.max(1, Math.min(5, Number(v.multiplier) || 2)),
        endsAt: typeof v.endsAt === 'string' ? v.endsAt : '',
        updatedAt: data.updated_at || v.updatedAt || '',
      };
      writeLocalDoubleCreatorEvent(remote);
      return remote;
    }
  } catch {}
  return local;
}

export async function saveDoubleCreatorEvent(
  supabase: any,
  cfg: DoubleCreatorEventConfig
): Promise<{ savedToSupabase: boolean; config: DoubleCreatorEventConfig }> {
  const enriched: DoubleCreatorEventConfig = {
    enabled: Boolean(cfg.enabled),
    title: cfg.title.trim() || DEFAULT_DOUBLE_CREATOR_EVENT.title,
    multiplier: Math.max(1, Math.min(5, Number(cfg.multiplier) || 2)),
    endsAt: cfg.endsAt || '',
    updatedAt: new Date().toISOString(),
  };

  writeLocalDoubleCreatorEvent(enriched);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mich-creator-event-updated', { detail: enriched }));
  }

  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: DOUBLE_EVENT_SETTINGS_KEY,
        value: enriched,
        updated_at: enriched.updatedAt,
      },
      { onConflict: 'key' }
    );
    return { savedToSupabase: !error, config: enriched };
  } catch {
    return { savedToSupabase: false, config: enriched };
  }
}

export function getActiveCreatorCode(): (ActiveCreatorSupport & { daysLeft: number }) | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ACTIVE_CREATOR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveCreatorSupport;
    if (!parsed?.code || !parsed?.expiresAt) return null;
    if (Date.now() > parsed.expiresAt) {
      localStorage.removeItem(ACTIVE_CREATOR_KEY);
      return null;
    }
    const daysLeft = Math.max(1, Math.ceil((parsed.expiresAt - Date.now()) / (24 * 60 * 60 * 1000)));
    return { ...parsed, daysLeft };
  } catch {
    return null;
  }
}

export function clearActiveCreatorCode() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(ACTIVE_CREATOR_KEY);
    window.dispatchEvent(new CustomEvent('mich-creator-code-updated'));
  } catch {}
}

export async function validateAndSetCreatorCode(
  supabase: any,
  rawCode: string
): Promise<{ success: boolean; support?: ActiveCreatorSupport; error?: string }> {
  const clean = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!clean || clean.length < 2) {
    return { success: false, error: 'Bitte gib einen gültigen Creator-Code ein.' };
  }

  try {
    const { data, error } = await supabase
      .from('creator_codes')
      .select('*')
      .ilike('code', clean)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      return { success: false, error: 'Creator-Code konnte nicht geprüft werden (Supabase).' };
    }
    if (!data) {
      return { success: false, error: `Creator-Code "${clean}" wurde nicht gefunden oder ist inaktiv.` };
    }

    const support: ActiveCreatorSupport = {
      code: data.code,
      creatorName: data.creator_name || data.code,
      userId: data.user_id || null,
      expiresAt: Date.now() + FOURTEEN_DAYS_MS,
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem(ACTIVE_CREATOR_KEY, JSON.stringify(support));
      window.dispatchEvent(new CustomEvent('mich-creator-code-updated'));
    }

    // Increment supporters count gracefully
    try {
      await supabase
        .from('creator_codes')
        .update({ supporters_count: (Number(data.supporters_count) || 0) + 1 })
        .eq('id', data.id);
    } catch {}

    return { success: true, support };
  } catch {
    return { success: false, error: 'Verbindungsfehler beim Prüfen des Creator-Codes.' };
  }
}

export async function recordCreatorPurchaseSupport(
  supabase: any,
  purchaseCoinsEquivalent: number
): Promise<{ creatorCode?: string; creatorCoinsAdded?: number; eventMultiplier?: number }> {
  const active = getActiveCreatorCode();
  if (!active || purchaseCoinsEquivalent <= 0) return {};

  const eventCfg = await fetchDoubleCreatorEvent(supabase);
  const activeMult = isDoubleCreatorEventActive(eventCfg)
    ? Math.max(1, Number(eventCfg.multiplier) || 2)
    : 1;
  const baseRate = getBaseCreatorSharePercent() / 100;
  const creatorShare = Math.max(5, Math.round(purchaseCoinsEquivalent * baseRate * activeMult));
  try {
    const { data } = await supabase
      .from('creator_codes')
      .select('id, purchases_count, earned_coins')
      .eq('code', active.code)
      .maybeSingle();

    if (data?.id) {
      await supabase
        .from('creator_codes')
        .update({
          purchases_count: (Number(data.purchases_count) || 0) + 1,
          earned_coins: (Number(data.earned_coins) || 0) + creatorShare,
        })
        .eq('id', data.id);
    }
  } catch {}

  return { creatorCode: active.code, creatorCoinsAdded: creatorShare, eventMultiplier: activeMult };
}

export async function fetchMyCreatorCode(
  supabase: any,
  userId: string
): Promise<CreatorCodeRecord | null> {
  if (!userId) return null;
  try {
    const { data } = await supabase
      .from('creator_codes')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    return (data as CreatorCodeRecord) || null;
  } catch {
    return null;
  }
}

export async function claimCreatorEarnedCoins(
  supabase: any,
  record: CreatorCodeRecord
): Promise<{ success: boolean; coinsClaimed: number }> {
  const coinsToClaim = Math.max(0, Number(record.earned_coins) || 0);
  if (coinsToClaim <= 0) return { success: false, coinsClaimed: 0 };

  addCoins(coinsToClaim);
  playCoinSound();
  try {
    await supabase
      .from('creator_codes')
      .update({ earned_coins: 0 })
      .eq('id', record.id);
  } catch {}
  return { success: true, coinsClaimed: coinsToClaim };
}

export async function toggleMyCreatorCodeActive(
  supabase: any,
  record: CreatorCodeRecord
): Promise<{ success: boolean; is_active: boolean }> {
  const nextActive = !record.is_active;
  try {
    const { error } = await supabase
      .from('creator_codes')
      .update({ is_active: nextActive })
      .eq('id', record.id);
    if (error) return { success: false, is_active: record.is_active };
    return { success: true, is_active: nextActive };
  } catch {
    return { success: false, is_active: record.is_active };
  }
}

export async function fetchCreatorCodeLeaderboard(
  supabase: any,
  limit = 10
): Promise<CreatorCodeRecord[]> {
  try {
    const { data } = await supabase
      .from('creator_codes')
      .select('*')
      .eq('is_active', true)
      .order('purchases_count', { ascending: false })
      .order('supporters_count', { ascending: false })
      .limit(limit);
    return (data as CreatorCodeRecord[]) || [];
  } catch {
    return [];
  }
}
