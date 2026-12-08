'use client';

export interface GameMaintenanceWindow {
  startIso: string;
  endIso: string;
  reason: string;
}

const MAINT_WINDOW_PREFIX = 'mich_game_maint_window_v1_';

export function getGameMaintenanceWindow(gameId: string): GameMaintenanceWindow | null {
  if (typeof window === 'undefined' || !gameId) return null;
  try {
    const raw = localStorage.getItem(MAINT_WINDOW_PREFIX + gameId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameMaintenanceWindow;
    if (!parsed?.startIso || !parsed?.endIso) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveGameMaintenanceWindow(
  gameId: string,
  win: GameMaintenanceWindow | null
) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    if (!win) {
      localStorage.removeItem(MAINT_WINDOW_PREFIX + gameId);
    } else {
      localStorage.setItem(MAINT_WINDOW_PREFIX + gameId, JSON.stringify(win));
    }
    window.dispatchEvent(new CustomEvent('mich-game-maint-updated', { detail: { gameId } }));
  } catch {}
}

export interface EvaluatedMaintenance {
  isDowntimeActive: boolean;
  reason: string | null;
  estimatedEnd: string | null;
  isScheduledWindow: boolean;
  warningBeforeStart: boolean;
  minutesUntilStart: number;
}

export function evaluateGameMaintenance(
  gameId: string,
  manualDowntime: boolean,
  manualReason?: string | null,
  manualEnd?: string | null
): EvaluatedMaintenance {
  const now = Date.now();
  const win = getGameMaintenanceWindow(gameId);

  if (win) {
    const startMs = new Date(win.startIso).getTime();
    const endMs = new Date(win.endIso).getTime();
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs)) {
      if (now >= startMs && now < endMs) {
        return {
          isDowntimeActive: true,
          reason: win.reason || manualReason || 'Geplantes Wartungsfenster aktiv.',
          estimatedEnd: win.endIso,
          isScheduledWindow: true,
          warningBeforeStart: false,
          minutesUntilStart: 0,
        };
      }
      if (now < startMs && startMs - now <= 15 * 60 * 1000) {
        return {
          isDowntimeActive: manualDowntime,
          reason: win.reason || manualReason || null,
          estimatedEnd: win.endIso,
          isScheduledWindow: false,
          warningBeforeStart: true,
          minutesUntilStart: Math.max(1, Math.ceil((startMs - now) / 60000)),
        };
      }
    }
  }

  // Also check if manual downtime has an estimatedEnd in the past -> auto-end
  if (manualDowntime && manualEnd) {
    const endMs = new Date(manualEnd).getTime();
    if (!Number.isNaN(endMs) && now >= endMs) {
      return {
        isDowntimeActive: false,
        reason: null,
        estimatedEnd: null,
        isScheduledWindow: false,
        warningBeforeStart: false,
        minutesUntilStart: 0,
      };
    }
  }

  return {
    isDowntimeActive: manualDowntime,
    reason: manualReason || null,
    estimatedEnd: manualEnd || null,
    isScheduledWindow: false,
    warningBeforeStart: false,
    minutesUntilStart: 0,
  };
}
