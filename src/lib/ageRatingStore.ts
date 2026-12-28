'use client';

export type AgeRatingKey = 'none' | 'usk0' | 'usk6' | 'usk12' | 'usk16' | 'usk18';

export interface AgeRatingMeta {
  key: AgeRatingKey;
  shortLabel: string;
  label: string;
  desc: string;
  badgeClass: string;
}

export const AGE_RATING_META: Record<AgeRatingKey, AgeRatingMeta> = {
  none: {
    key: 'none',
    shortLabel: '—',
    label: 'Keine Einstufung',
    desc: 'Noch keine Altersstufe festgelegt',
    badgeClass: 'bg-[#1e293b] text-[#94a3b8] border-[#475569]',
  },
  usk0: {
    key: 'usk0',
    shortLabel: '0',
    label: 'USK 0',
    desc: 'Freigegeben ohne Altersbeschränkung',
    badgeClass: 'bg-white text-black border-slate-300',
  },
  usk6: {
    key: 'usk6',
    shortLabel: '6',
    label: 'USK 6',
    desc: 'Freigegeben ab 6 Jahren',
    badgeClass: 'bg-[#facc15] text-black border-amber-300',
  },
  usk12: {
    key: 'usk12',
    shortLabel: '12',
    label: 'USK 12',
    desc: 'Freigegeben ab 12 Jahren',
    badgeClass: 'bg-[#22c55e] text-black border-emerald-300',
  },
  usk16: {
    key: 'usk16',
    shortLabel: '16',
    label: 'USK 16',
    desc: 'Freigegeben ab 16 Jahren',
    badgeClass: 'bg-[#2563eb] text-white border-sky-300',
  },
  usk18: {
    key: 'usk18',
    shortLabel: '18',
    label: 'USK 18',
    desc: 'Keine Jugendfreigabe (ab 18)',
    badgeClass: 'bg-[#dc2626] text-white border-rose-300',
  },
};

export const AGE_RATING_OPTIONS: AgeRatingKey[] = [
  'none',
  'usk0',
  'usk6',
  'usk12',
  'usk16',
  'usk18',
];

const SETTINGS_KEY = 'game_age_ratings_v1';
const LOCAL_PREFIX = 'mich_game_age_rating_';

export function getLocalGameAgeRating(gameId: string): AgeRatingKey {
  if (typeof window === 'undefined' || !gameId) return 'none';
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${gameId}`);
    if (raw && raw in AGE_RATING_META) return raw as AgeRatingKey;
  } catch {}
  return 'none';
}

export function setLocalGameAgeRating(gameId: string, rating: AgeRatingKey): void {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    if (rating === 'none') {
      localStorage.removeItem(`${LOCAL_PREFIX}${gameId}`);
    } else {
      localStorage.setItem(`${LOCAL_PREFIX}${gameId}`, rating);
    }
    window.dispatchEvent(new CustomEvent('mich-age-rating-updated'));
  } catch {}
}

export async function fetchAllAgeRatings(
  supabase: any
): Promise<Record<string, AgeRatingKey>> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      return data.value as Record<string, AgeRatingKey>;
    }
  } catch {}
  return {};
}

export async function fetchGameAgeRating(
  supabase: any,
  gameId: string
): Promise<AgeRatingKey> {
  if (!gameId) return 'none';
  const map = await fetchAllAgeRatings(supabase);
  const val = map[gameId];
  if (val && val in AGE_RATING_META) {
    setLocalGameAgeRating(gameId, val);
    return val;
  }
  return getLocalGameAgeRating(gameId);
}

export async function saveGameAgeRating(
  supabase: any,
  gameId: string,
  rating: AgeRatingKey
): Promise<boolean> {
  setLocalGameAgeRating(gameId, rating);
  if (!gameId) return false;
  try {
    const existing = await fetchAllAgeRatings(supabase);
    const next: Record<string, AgeRatingKey> = { ...existing };
    if (rating === 'none') {
      delete next[gameId];
    } else {
      next[gameId] = rating;
    }
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}
