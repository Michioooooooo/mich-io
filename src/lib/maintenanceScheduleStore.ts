'use client';

export type MaintenanceBannerTemplate = 'steam' | 'hazard' | 'neon' | 'season' | 'minimal';
export type MaintenanceReasonTag = 'update' | 'bugfix' | 'server' | 'cup' | 'security';

export const MAINT_BANNER_TEMPLATES: Record<
  MaintenanceBannerTemplate,
  { label: string; containerClass: string; badgeClass: string; textClass: string }
> = {
  steam: {
    label: 'Steam Classic',
    containerClass: 'bg-gradient-to-r from-[#16202d] via-[#1b2838] to-[#2a475e] border border-[#66c0f4]/70',
    badgeClass: 'bg-[#66c0f4] text-[#0e141b]',
    textClass: 'text-[#dbe4ed]',
  },
  hazard: {
    label: 'Hazard Gelb',
    containerClass: 'bg-amber-950/60 border border-amber-400/80 shadow-[0_0_24px_rgba(251,191,36,0.2)]',
    badgeClass: 'bg-amber-400 text-black',
    textClass: 'text-amber-100',
  },
  neon: {
    label: 'Neon Cyan',
    containerClass: 'bg-gradient-to-r from-[#061822] via-[#0c2130] to-[#1a0d2e] border border-cyan-400/80 shadow-[0_0_24px_rgba(34,211,238,0.25)]',
    badgeClass: 'bg-cyan-400 text-black',
    textClass: 'text-cyan-100',
  },
  season: {
    label: 'Season Glow',
    containerClass: 'bg-gradient-to-r from-[#231029] via-[#16202d] to-[#0f2920] border border-purple-400/75 shadow-[0_0_24px_rgba(192,132,252,0.22)]',
    badgeClass: 'bg-gradient-to-r from-purple-400 to-emerald-400 text-black',
    textClass: 'text-purple-100',
  },
  minimal: {
    label: 'Minimal',
    containerClass: 'bg-[#101822] border border-[#2a475e]',
    badgeClass: 'bg-[#2a475e] text-white',
    textClass: 'text-[#c7d5e0]',
  },
};

export const MAINT_REASON_TAGS: Record<
  MaintenanceReasonTag,
  { label: string; icon: string }
> = {
  update: { label: 'Neues Update', icon: '🚀' },
  bugfix: { label: 'Bugfix', icon: '🐛' },
  server: { label: 'Server-Neustart', icon: '🖥️' },
  cup: { label: 'Cup-Vorbereitung', icon: '🏆' },
  security: { label: 'Sicherheit', icon: '🛡️' },
};

export interface GameMaintenanceWindow {
  startIso: string;
  endIso: string;
  reason: string;
  bannerTemplate?: MaintenanceBannerTemplate;
  reasonTag?: MaintenanceReasonTag;
  warnMinutesBefore?: number;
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
  bannerTemplate: MaintenanceBannerTemplate;
  reasonTag: MaintenanceReasonTag;
}

export function evaluateGameMaintenance(
  gameId: string,
  manualDowntime: boolean,
  manualReason?: string | null,
  manualEnd?: string | null
): EvaluatedMaintenance {
  const now = Date.now();
  const win = getGameMaintenanceWindow(gameId);
  const bannerTemplate: MaintenanceBannerTemplate = win?.bannerTemplate || 'hazard';
  const reasonTag: MaintenanceReasonTag = win?.reasonTag || 'update';
  const warnMins = Math.max(5, Math.min(180, Number(win?.warnMinutesBefore) || 30));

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
          bannerTemplate,
          reasonTag,
        };
      }
      if (now < startMs && startMs - now <= warnMins * 60 * 1000) {
        return {
          isDowntimeActive: manualDowntime,
          reason: win.reason || manualReason || null,
          estimatedEnd: win.endIso,
          isScheduledWindow: false,
          warningBeforeStart: true,
          minutesUntilStart: Math.max(1, Math.ceil((startMs - now) / 60000)),
          bannerTemplate,
          reasonTag,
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
        bannerTemplate,
        reasonTag,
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
    bannerTemplate,
    reasonTag,
  };
}
