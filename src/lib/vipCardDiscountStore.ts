'use client';

import { BANK_VIP_TIERS } from '@/lib/bankStore';

export type VipDiscountTierId = 'silver' | 'gold' | 'platinum' | 'black';

export interface GameVipDiscountRule {
  enabled: boolean;
  minTier: VipDiscountTierId;
  discountPercent: number;
  updatedAt?: string;
}

export const DEFAULT_VIP_DISCOUNT: GameVipDiscountRule = {
  enabled: false,
  minTier: 'gold',
  discountPercent: 20,
};

const LOCAL_PREFIX = 'mich_vip_discount_v1_';
const GLOBAL_KEY = 'game_vip_discounts_v1';

export function getLocalGameVipDiscount(gameId: string): GameVipDiscountRule {
  if (typeof window === 'undefined' || !gameId) return DEFAULT_VIP_DISCOUNT;
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + gameId);
    if (!raw) return DEFAULT_VIP_DISCOUNT;
    const p = JSON.parse(raw) as Partial<GameVipDiscountRule>;
    return {
      enabled: Boolean(p.enabled),
      minTier: p.minTier || 'gold',
      discountPercent: Math.max(5, Math.min(80, Number(p.discountPercent) || 20)),
      updatedAt: p.updatedAt,
    };
  } catch {
    return DEFAULT_VIP_DISCOUNT;
  }
}

export async function fetchGameVipDiscount(
  supabase: any,
  gameId: string
): Promise<GameVipDiscountRule> {
  const local = getLocalGameVipDiscount(gameId);
  if (!gameId) return local;
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const map = data.value as Record<string, GameVipDiscountRule>;
      if (map[gameId]) {
        const merged: GameVipDiscountRule = {
          ...DEFAULT_VIP_DISCOUNT,
          ...map[gameId],
        };
        try {
          localStorage.setItem(LOCAL_PREFIX + gameId, JSON.stringify(merged));
        } catch {}
        return merged;
      }
    }
  } catch {}
  return local;
}

export async function saveGameVipDiscount(
  supabase: any,
  gameId: string,
  rule: GameVipDiscountRule
): Promise<boolean> {
  const normalized: GameVipDiscountRule = {
    enabled: Boolean(rule.enabled),
    minTier: rule.minTier || 'gold',
    discountPercent: Math.max(5, Math.min(80, Math.round(Number(rule.discountPercent) || 20))),
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(LOCAL_PREFIX + gameId, JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent('mich-vip-discount-updated', { detail: { gameId } }));
  } catch {}
  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_KEY)
      .maybeSingle();
    const map: Record<string, GameVipDiscountRule> =
      data?.value && typeof data.value === 'object'
        ? { ...(data.value as Record<string, GameVipDiscountRule>) }
        : {};
    map[gameId] = normalized;
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: map,
        updated_at: normalized.updatedAt,
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export function evaluateVipCardDiscount(
  rule: GameVipDiscountRule | null | undefined,
  vaultBalance: number
): {
  configured: boolean;
  eligible: boolean;
  discountPercent: number;
  tierName: string;
  minVault: number;
} {
  if (!rule || !rule.enabled || rule.discountPercent <= 0) {
    return { configured: false, eligible: false, discountPercent: 0, tierName: '', minVault: 0 };
  }
  const tier = BANK_VIP_TIERS.find((t) => t.id === rule.minTier) || BANK_VIP_TIERS[2];
  return {
    configured: true,
    eligible: vaultBalance >= tier.minVault,
    discountPercent: rule.discountPercent,
    tierName: tier.name,
    minVault: tier.minVault,
  };
}
