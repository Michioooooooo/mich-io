'use client';

export type TrailerCategory = 'trailer' | 'gameplay' | 'teaser' | 'devlog';

export interface TrailerComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface GameTrailer {
  id: string;
  title: string;
  description: string;
  category: TrailerCategory;
  videoUrl: string;
  videoSource: 'upload' | 'youtube' | 'url';
  thumbnailUrl: string;
  gameSlug: string;
  gameTitle: string;
  creatorId: string;
  creatorUsername: string;
  views: number;
  likes: number;
  comments: TrailerComment[];
  createdAt: string;
}

export const TRAILER_CATEGORIES: { id: TrailerCategory; label: string; icon: string }[] = [
  { id: 'trailer', label: 'Offizieller Trailer', icon: '🎬' },
  { id: 'gameplay', label: 'Gameplay', icon: '🎮' },
  { id: 'teaser', label: 'Teaser', icon: '✨' },
  { id: 'devlog', label: 'Devlog', icon: '🛠️' },
];

const SETTINGS_KEY = 'mich_trailers_v1';
const LOCAL_KEY = 'mich_trailers_local_v1';
const LIKED_KEY = 'mich_trailers_liked_v1';

export function getYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl.trim());
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith('/embed/')) return rawUrl.trim();
      if (u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
  } catch {}
  return null;
}

function getLocalTrailers(): GameTrailer[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function setLocalTrailers(list: GameTrailer[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  } catch {}
}

export async function fetchAllTrailers(supabase: any): Promise<GameTrailer[]> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    if (!error && Array.isArray(data?.value)) {
      const list = data.value as GameTrailer[];
      setLocalTrailers(list);
      return list;
    }
  } catch {}
  return getLocalTrailers();
}

export async function saveAllTrailers(supabase: any, list: GameTrailer[]): Promise<boolean> {
  setLocalTrailers(list);
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: list.slice(0, 120),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export function getLikedTrailerIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LIKED_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function toggleLocalTrailerLike(id: string): boolean {
  const liked = getLikedTrailerIds();
  const has = liked.includes(id);
  const next = has ? liked.filter((x) => x !== id) : [...liked, id];
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LIKED_KEY, JSON.stringify(next));
    } catch {}
  }
  return !has;
}

const SUBS_SETTINGS_KEY = 'mich_tv_subscribers_v1';
const SUBS_LOCAL_KEY = 'mich_tv_subscribers_local_v1';

export type TvSubscribersMap = Record<string, string[]>;

function getLocalSubsMap(): TvSubscribersMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(SUBS_LOCAL_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? (obj as TvSubscribersMap) : {};
  } catch {
    return {};
  }
}

export async function fetchTvSubscribers(supabase: any): Promise<TvSubscribersMap> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SUBS_SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const map = data.value as TvSubscribersMap;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(SUBS_LOCAL_KEY, JSON.stringify(map));
        } catch {}
      }
      return map;
    }
  } catch {}
  return getLocalSubsMap();
}

export async function toggleTvSubscribe(
  supabase: any,
  channelUsername: string,
  subscriberId: string
): Promise<{ subscribed: boolean; count: number; map: TvSubscribersMap }> {
  const key = channelUsername.replace(/^@+/, '').trim().toLowerCase();
  const map = { ...(await fetchTvSubscribers(supabase)) };
  const list = Array.isArray(map[key]) ? [...map[key]] : [];
  const idx = list.indexOf(subscriberId);
  let subscribed = false;
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(subscriberId);
    subscribed = true;
  }
  map[key] = list;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(SUBS_LOCAL_KEY, JSON.stringify(map));
    } catch {}
  }
  try {
    await supabase.from('platform_settings').upsert(
      {
        key: SUBS_SETTINGS_KEY,
        value: map,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}
  return { subscribed, count: list.length, map };
}
