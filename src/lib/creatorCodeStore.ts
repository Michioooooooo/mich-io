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
): Promise<{ creatorCode?: string; creatorCoinsAdded?: number }> {
  const active = getActiveCreatorCode();
  if (!active || purchaseCoinsEquivalent <= 0) return {};

  const creatorShare = Math.max(5, Math.round(purchaseCoinsEquivalent * CREATOR_SHARE_RATE));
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

  return { creatorCode: active.code, creatorCoinsAdded: creatorShare };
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
