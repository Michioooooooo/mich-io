'use client';

export interface GuestbookEntry {
  id: string;
  authorName: string;
  message: string;
  createdAt: string;
}

const SETTINGS_KEY = 'profile_guestbook_v1';
const LOCAL_PREFIX = 'mich_guestbook_v1_';

export function getLocalGuestbook(profileId: string): GuestbookEntry[] {
  if (typeof window === 'undefined' || !profileId) return [];
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + profileId);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalGuestbook(profileId: string, entries: GuestbookEntry[]) {
  if (typeof window === 'undefined' || !profileId) return;
  try {
    localStorage.setItem(LOCAL_PREFIX + profileId, JSON.stringify(entries.slice(0, 30)));
  } catch {}
}

export async function fetchGuestbookEntries(
  supabase: any,
  profileId: string
): Promise<GuestbookEntry[]> {
  const local = getLocalGuestbook(profileId);
  if (!profileId) return local;
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const map = data.value as Record<string, GuestbookEntry[]>;
      const list = Array.isArray(map[profileId]) ? map[profileId] : [];
      saveLocalGuestbook(profileId, list);
      return list;
    }
  } catch {}
  return local;
}

export async function addGuestbookEntry(
  supabase: any,
  profileId: string,
  authorName: string,
  message: string
): Promise<GuestbookEntry[]> {
  const cleanMsg = message.trim().slice(0, 240);
  const cleanAuthor = (authorName || 'Gast').trim().slice(0, 40) || 'Gast';
  if (!profileId || !cleanMsg) return getLocalGuestbook(profileId);

  const entry: GuestbookEntry = {
    id: `gb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    authorName: cleanAuthor,
    message: cleanMsg,
    createdAt: new Date().toISOString(),
  };

  const nextLocal = [entry, ...getLocalGuestbook(profileId)].slice(0, 30);
  saveLocalGuestbook(profileId, nextLocal);

  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    const map: Record<string, GuestbookEntry[]> =
      data?.value && typeof data.value === 'object'
        ? { ...(data.value as Record<string, GuestbookEntry[]>) }
        : {};
    const remoteList = Array.isArray(map[profileId]) ? map[profileId] : [];
    const updated = [entry, ...remoteList].slice(0, 30);
    map[profileId] = updated;
    await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: map,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    saveLocalGuestbook(profileId, updated);
    return updated;
  } catch {
    return nextLocal;
  }
}
