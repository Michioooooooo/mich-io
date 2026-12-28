'use client';

export const MINEBLOCK_W3_START_ISO = '2026-12-28T14:12:00+01:00';
export const MINEBLOCK_W3_END_ISO = '2026-12-28T15:12:00+01:00';

export function isMineblockWave3Active(nowMs: number = Date.now()): boolean {
  const start = new Date(MINEBLOCK_W3_START_ISO).getTime();
  const end = new Date(MINEBLOCK_W3_END_ISO).getTime();
  return nowMs >= start && nowMs <= end;
}

export function getMineblockWave3RemainingMs(nowMs: number = Date.now()): number {
  const end = new Date(MINEBLOCK_W3_END_ISO).getTime();
  return Math.max(0, end - nowMs);
}

export function formatWave3Countdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
