export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isLive: boolean;
  shortLabel: string;
}

const PREFIX = 'mich_game_release_at_';

export function getGameReleaseAt(
  gameId: string,
  dbReleaseAt?: string | null
): string | null {
  let localVal: string | null = null;
  let hasLocal = false;

  if (typeof window !== 'undefined' && gameId) {
    try {
      const raw = localStorage.getItem(PREFIX + gameId);
      if (raw !== null) {
        hasLocal = true;
        localVal = raw || null;
      }
    } catch {}
  }

  const chosen = hasLocal ? localVal : dbReleaseAt || null;
  if (!chosen) return null;
  const ts = Date.parse(chosen);
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toISOString();
}

export function saveGameReleaseAt(gameId: string, releaseAtIso: string | null): void {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    if (releaseAtIso) {
      localStorage.setItem(PREFIX + gameId, releaseAtIso);
    } else {
      localStorage.setItem(PREFIX + gameId, '');
    }
    window.dispatchEvent(new CustomEvent('mich-release-updated'));
  } catch {}
}

export function getCountdownParts(
  releaseAtIso: string | null,
  nowMs: number = Date.now()
): CountdownParts {
  if (!releaseAtIso) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMs: 0,
      isLive: true,
      shortLabel: '',
    };
  }
  const target = Date.parse(releaseAtIso);
  if (Number.isNaN(target) || target <= nowMs) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMs: 0,
      isLive: true,
      shortLabel: '',
    };
  }

  const totalMs = target - nowMs;
  const totalSec = Math.floor(totalMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const shortLabel =
    days > 0
      ? `${days}T ${pad(hours)}Std ${pad(minutes)}m`
      : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMs,
    isLive: false,
    shortLabel,
  };
}

export function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const DEMO_SOON_PREFIX = 'mich_game_demo_coming_soon_';

export function getGameDemoOnlyComingSoon(
  gameId: string,
  dbVal?: boolean | null
): boolean {
  if (typeof window !== 'undefined' && gameId) {
    try {
      const raw = localStorage.getItem(DEMO_SOON_PREFIX + gameId);
      if (raw !== null) return raw === 'true';
    } catch {}
  }
  return Boolean(dbVal);
}

export function saveGameDemoOnlyComingSoon(gameId: string, enabled: boolean): void {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(DEMO_SOON_PREFIX + gameId, String(Boolean(enabled)));
    window.dispatchEvent(new CustomEvent('mich-release-updated'));
  } catch {}
}
