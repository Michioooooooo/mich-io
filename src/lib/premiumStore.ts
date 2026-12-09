'use client';

export interface PremiumStatus {
  isPremium: boolean;
  tier?: 'pro' | 'studio-vip';
  activatedAt?: string;
  sessionId?: string;
  planName: string;
  priceMonthly: string;
}

export interface GameAnalyticsData {
  plays: number;
  totalSeconds: number;
  dailyPlays: number[]; // Last 7 days
}

export interface GameMediaShowcase {
  trailerUrl: string;
  screenshots: string[];
}

const PREMIUM_KEY = 'mich_premium_status_v1';
const ANALYTICS_PREFIX = 'mich_game_analytics_v1_';
const MEDIA_PREFIX = 'mich_game_media_v1_';

export function getPremiumStatus(): PremiumStatus {
  if (typeof window === 'undefined') {
    return { isPremium: false, planName: 'Free', priceMonthly: '13,79 €' };
  }
  try {
    const raw = localStorage.getItem(PREMIUM_KEY);
    if (!raw) {
      return { isPremium: false, planName: 'Free', priceMonthly: '13,79 €' };
    }
    return JSON.parse(raw);
  } catch {
    return { isPremium: false, planName: 'Free', priceMonthly: '13,79 €' };
  }
}

export function isPremiumUser(): boolean {
  return getPremiumStatus().isPremium === true;
}

export function isStudioVipUser(): boolean {
  const s = getPremiumStatus();
  return s.isPremium === true && s.tier === 'studio-vip';
}

export function activatePremium(sessionId?: string): PremiumStatus {
  const status: PremiumStatus = {
    isPremium: true,
    tier: 'pro',
    activatedAt: new Date().toISOString(),
    sessionId,
    planName: 'mich.io PRO',
    priceMonthly: '13,79 € / Monat',
  };
  if (typeof window !== 'undefined') {
    localStorage.setItem(PREMIUM_KEY, JSON.stringify(status));
    window.dispatchEvent(new CustomEvent('mich-premium-updated', { detail: status }));
  }
  return status;
}

export function activateStudioVip(sessionId?: string): PremiumStatus {
  const status: PremiumStatus = {
    isPremium: true,
    tier: 'studio-vip',
    activatedAt: new Date().toISOString(),
    sessionId,
    planName: 'Studio VIP / Ultra',
    priceMonthly: '22,99 € / Woche',
  };
  if (typeof window !== 'undefined') {
    localStorage.setItem(PREMIUM_KEY, JSON.stringify(status));
    window.dispatchEvent(new CustomEvent('mich-premium-updated', { detail: status }));
  }
  return status;
}

export function deactivatePremium() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(PREMIUM_KEY);
  window.dispatchEvent(
    new CustomEvent('mich-premium-updated', {
      detail: { isPremium: false, planName: 'Free', priceMonthly: '11,99 €' },
    })
  );
}

// ==========================================
// PREMIUM FEATURE 1: PRO CREATOR ANALYTICS
// ==========================================

export function getGameAnalytics(gameKey: string): GameAnalyticsData {
  if (typeof window === 'undefined') {
    return { plays: 0, totalSeconds: 0, dailyPlays: [0, 0, 0, 0, 0, 0, 0] };
  }
  try {
    const raw = localStorage.getItem(ANALYTICS_PREFIX + gameKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        plays: Number(parsed?.plays || 0),
        totalSeconds: Number(parsed?.totalSeconds || 0),
        dailyPlays:
          Array.isArray(parsed?.dailyPlays) && parsed.dailyPlays.length === 7
            ? parsed.dailyPlays
            : [0, 0, 0, 0, 0, 0, 0],
        ...parsed,
      };
    }
  } catch {}
  return { plays: 0, totalSeconds: 0, dailyPlays: [0, 0, 0, 0, 0, 0, 0] };
}

export function recordGamePlayStart(gameKey: string) {
  if (typeof window === 'undefined' || !gameKey) return;
  try {
    const data = getGameAnalytics(gameKey);
    data.plays += 1;
    // Increment today (last index)
    if (!Array.isArray(data.dailyPlays) || data.dailyPlays.length !== 7) {
      data.dailyPlays = [0, 0, 0, 0, 0, 0, 0];
    }
    data.dailyPlays[6] += 1;
    localStorage.setItem(ANALYTICS_PREFIX + gameKey, JSON.stringify(data));
  } catch {}
}

export function recordGamePlaySeconds(gameKey: string, seconds: number) {
  if (typeof window === 'undefined' || !gameKey || seconds <= 0) return;
  try {
    const data = getGameAnalytics(gameKey);
    data.totalSeconds += seconds;
    localStorage.setItem(ANALYTICS_PREFIX + gameKey, JSON.stringify(data));
  } catch {}
}

// ==========================================
// PREMIUM FEATURE 2: TRAILER & SCREENSHOTS
// ==========================================

export function getGameMediaShowcase(gameId: string): GameMediaShowcase {
  if (typeof window === 'undefined') return { trailerUrl: '', screenshots: [] };
  try {
    const raw = localStorage.getItem(MEDIA_PREFIX + gameId);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { trailerUrl: '', screenshots: [] };
}

export function saveGameMediaShowcase(gameId: string, media: GameMediaShowcase) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(MEDIA_PREFIX + gameId, JSON.stringify(media));
}

// Helper to convert YouTube watch/share URLs into embed URLs
export function toYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (watchMatch) return `https://www.youtube.com/embed/${watchMatch[1]}`;

  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}`;

  const embedMatch = trimmed.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
  if (embedMatch) return trimmed;

  return null;
}
