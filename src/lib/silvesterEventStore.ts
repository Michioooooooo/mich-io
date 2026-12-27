'use client';

export const SILVESTER_START_ISO = '2026-12-31T15:00:00+01:00';
export const SILVESTER_END_ISO = '2027-01-01T16:00:00+01:00';
export const SILVESTER_BANK_WEEKLY_RATE = 20.27; // +2.027 % pro Woche

export function isSilvesterEventActive(nowMs: number = Date.now()): boolean {
  const start = new Date(SILVESTER_START_ISO).getTime();
  const end = new Date(SILVESTER_END_ISO).getTime();
  return nowMs >= start && nowMs <= end;
}

export function isSilvesterShopActive(nowMs: number = Date.now()): boolean {
  const end = new Date(SILVESTER_END_ISO).getTime();
  return nowMs <= end;
}

export function isSilvesterUpcoming(nowMs: number = Date.now()): boolean {
  const start = new Date(SILVESTER_START_ISO).getTime();
  return nowMs < start;
}
