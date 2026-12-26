'use client';

export type ProfileOnlineStatus = 'online' | 'away' | 'busy' | 'invisible';

export interface ProfileStatusData {
  status: ProfileOnlineStatus;
  customText: string;
  currentGameTitle?: string | null;
  currentGameSlug?: string | null;
  updatedAt?: string;
}

export const STATUS_META: Record<
  ProfileOnlineStatus,
  { label: string; steamText: string; color: string; dotClass: string }
> = {
  online: {
    label: 'Online',
    steamText: 'Derzeit Online',
    color: '#57cbde',
    dotClass: 'bg-[#57cbde]',
  },
  away: {
    label: 'Abwesend',
    steamText: 'Derzeit Abwesend',
    color: '#e5a93c',
    dotClass: 'bg-[#e5a93c]',
  },
  busy: {
    label: 'Beschäftigt',
    steamText: 'Bitte nicht stören',
    color: '#f43f5e',
    dotClass: 'bg-[#f43f5e]',
  },
  invisible: {
    label: 'Unsichtbar',
    steamText: 'Offline',
    color: '#8f98a0',
    dotClass: 'bg-[#8f98a0]',
  },
};

export const DEFAULT_PROFILE_STATUS: ProfileStatusData = {
  status: 'online',
  customText: '',
  currentGameTitle: null,
  currentGameSlug: null,
};

const SETTINGS_KEY = 'profile_statuses_v1';
const LOCAL_PREFIX = 'mich_profile_status_v1_';

export function getLocalProfileStatus(profileId: string): ProfileStatusData {
  if (typeof window === 'undefined' || !profileId) return DEFAULT_PROFILE_STATUS;
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + profileId);
    if (!raw) return DEFAULT_PROFILE_STATUS;
    const p = JSON.parse(raw) as Partial<ProfileStatusData>;
    return {
      status: p.status && STATUS_META[p.status] ? p.status : 'online',
      customText: typeof p.customText === 'string' ? p.customText : '',
      currentGameTitle: p.currentGameTitle || null,
      currentGameSlug: p.currentGameSlug || null,
      updatedAt: p.updatedAt,
    };
  } catch {
    return DEFAULT_PROFILE_STATUS;
  }
}

function saveLocalProfileStatus(profileId: string, data: ProfileStatusData) {
  if (typeof window === 'undefined' || !profileId) return;
  try {
    localStorage.setItem(LOCAL_PREFIX + profileId, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('mich-profile-status-updated', { detail: { profileId } }));
  } catch {}
}

export async function fetchProfileStatus(
  supabase: any,
  profileId: string
): Promise<ProfileStatusData> {
  const local = getLocalProfileStatus(profileId);
  if (!profileId) return local;
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const map = data.value as Record<string, ProfileStatusData>;
      if (map[profileId]) {
        const merged: ProfileStatusData = {
          ...DEFAULT_PROFILE_STATUS,
          ...map[profileId],
        };
        saveLocalProfileStatus(profileId, merged);
        return merged;
      }
    }
  } catch {}
  return local;
}

export async function saveProfileStatus(
  supabase: any,
  profileId: string,
  next: Partial<ProfileStatusData>
): Promise<ProfileStatusData> {
  const cur = getLocalProfileStatus(profileId);
  const updated: ProfileStatusData = {
    ...cur,
    ...next,
    customText: (next.customText ?? cur.customText).slice(0, 80),
    updatedAt: new Date().toISOString(),
  };
  saveLocalProfileStatus(profileId, updated);

  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    const map: Record<string, ProfileStatusData> =
      data?.value && typeof data.value === 'object'
        ? { ...(data.value as Record<string, ProfileStatusData>) }
        : {};
    map[profileId] = updated;
    await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: map,
        updated_at: updated.updatedAt,
      },
      { onConflict: 'key' }
    );
  } catch {}
  return updated;
}
