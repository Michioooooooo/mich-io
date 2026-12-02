'use client';

import { addCoins, playCoinSound } from '@/lib/coinsStore';

export type WinterEventPhase = 'countdown' | 'live' | 'frozen' | 'thawed';

export interface WinterEventState {
  phase: WinterEventPhase;
  targetTimeIso: string;
  rewardClaimed: boolean;
  frozenAt?: string;
}

const STORAGE_KEY = 'mich_winter_fracture_v1';

function getDefaultTargetTime(): string {
  // Default: tomorrow at 18:00 local time
  const d = new Date(Date.now() + 24 * 3600 * 1000);
  d.setHours(18, 0, 0, 0);
  return d.toISOString();
}

export function getWinterEventState(): WinterEventState {
  if (typeof window === 'undefined') {
    return { phase: 'countdown', targetTimeIso: getDefaultTargetTime(), rewardClaimed: false };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial: WinterEventState = {
        phase: 'countdown',
        targetTimeIso: getDefaultTargetTime(),
        rewardClaimed: false,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as WinterEventState;
    return {
      phase: parsed.phase || 'countdown',
      targetTimeIso: parsed.targetTimeIso || getDefaultTargetTime(),
      rewardClaimed: Boolean(parsed.rewardClaimed),
      frozenAt: parsed.frozenAt,
    };
  } catch {
    return { phase: 'countdown', targetTimeIso: getDefaultTargetTime(), rewardClaimed: false };
  }
}

export function saveWinterEventState(next: Partial<WinterEventState>): WinterEventState {
  const current = getWinterEventState();
  const merged: WinterEventState = { ...current, ...next };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      window.dispatchEvent(new CustomEvent('mich-winter-event-updated'));
    } catch {}
  }
  return merged;
}

export function startWinterEventLive(): WinterEventState {
  return saveWinterEventState({ phase: 'live' });
}

export function freezePlatformAfterEvent(): WinterEventState {
  return saveWinterEventState({
    phase: 'frozen',
    frozenAt: new Date().toISOString(),
  });
}

export function thawPlatformFromEvent(): WinterEventState {
  return saveWinterEventState({
    phase: 'thawed',
  });
}

export function resetWinterEventCountdown(minutesFromNow = 60): WinterEventState {
  const target = new Date(Date.now() + minutesFromNow * 60 * 1000).toISOString();
  return saveWinterEventState({
    phase: 'countdown',
    targetTimeIso: target,
  });
}

export function claimWinterEventReward(): { claimedNow: boolean; coins: number } {
  const current = getWinterEventState();
  if (current.rewardClaimed) {
    return { claimedNow: false, coins: 0 };
  }
  addCoins(500);
  playCoinSound();
  saveWinterEventState({ rewardClaimed: true });
  return { claimedNow: true, coins: 500 };
}
