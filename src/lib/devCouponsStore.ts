'use client';

import { markGamePurchased } from '@/lib/gamePurchasesStore';

export interface DevCoupon {
  id: string;
  gameId: string;
  code: string;
  discountPercent: number; // 5 - 100
  maxUses: number; // 0 = unbegrenzt
  usedCount: number;
  createdAt: string;
}

const COUPONS_STORAGE_KEY = 'mich_dev_coupons_v1';
const REDEEMED_STORAGE_KEY = 'mich_dev_coupons_redeemed_v1';

function readAllCoupons(): Record<string, DevCoupon[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(COUPONS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeAllCoupons(data: Record<string, DevCoupon[]>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('mich-dev-coupons-updated'));
  } catch {}
}

function readRedeemedKeys(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(REDEEMED_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getGameCoupons(gameId: string): DevCoupon[] {
  if (!gameId) return [];
  const all = readAllCoupons();
  return all[gameId] || [];
}

export function createGameCoupon(
  gameId: string,
  rawCode: string,
  discountPercent: number,
  maxUses: number
): { success: boolean; coupon?: DevCoupon; error?: string } {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!code || code.length < 3) {
    return { success: false, error: 'Code muss mindestens 3 Zeichen (A-Z, 0-9) haben.' };
  }
  const pct = Math.max(5, Math.min(100, Math.round(discountPercent)));
  const limit = Math.max(0, Math.round(maxUses));

  const all = readAllCoupons();
  const list = all[gameId] || [];
  if (list.some((c) => c.code === code)) {
    return { success: false, error: `Der Code "${code}" existiert bereits für dieses Spiel.` };
  }

  const coupon: DevCoupon = {
    id: `cpn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    gameId,
    code,
    discountPercent: pct,
    maxUses: limit,
    usedCount: 0,
    createdAt: new Date().toISOString(),
  };

  all[gameId] = [coupon, ...list];
  writeAllCoupons(all);
  return { success: true, coupon };
}

export function deleteGameCoupon(gameId: string, couponId: string) {
  const all = readAllCoupons();
  const list = all[gameId] || [];
  all[gameId] = list.filter((c) => c.id !== couponId);
  writeAllCoupons(all);
}

export function redeemGameCoupon(
  gameId: string,
  rawCode: string
): { success: boolean; coupon?: DevCoupon; unlockedFree?: boolean; error?: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { success: false, error: 'Bitte gib einen Rabattcode ein.' };
  }

  const all = readAllCoupons();
  const list = all[gameId] || [];
  const idx = list.findIndex((c) => c.code === code);
  if (idx === -1) {
    return { success: false, error: `Ungültiger Code "${code}" für dieses Spiel.` };
  }

  const coupon = list[idx];
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return { success: false, error: `Der Code "${code}" wurde bereits maximal oft eingelöst.` };
  }

  const redeemed = readRedeemedKeys();
  const redeemKey = `${gameId}:${coupon.id}`;
  if (!redeemed.includes(redeemKey)) {
    list[idx] = { ...coupon, usedCount: coupon.usedCount + 1 };
    all[gameId] = list;
    writeAllCoupons(all);
    try {
      localStorage.setItem(REDEEMED_STORAGE_KEY, JSON.stringify([...redeemed, redeemKey]));
    } catch {}
  }

  let unlockedFree = false;
  if (coupon.discountPercent >= 100) {
    markGamePurchased(gameId, `coupon-${coupon.code}-${Date.now()}`);
    unlockedFree = true;
  }

  return { success: true, coupon: list[idx], unlockedFree };
}
