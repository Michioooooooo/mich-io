'use client';

export interface UserSettings {
  iceAndSnowEnabled: boolean;
  reducedMotion: boolean;
  soundEffectsEnabled: boolean;
  showTrophyShowcase: boolean;
  hidePlaytime: boolean;
  showOnlineStatus: boolean;
  youtubeUrl: string;
  twitchUrl: string;
  tiktokUrl: string;
}

const SETTINGS_KEY = 'mich_user_settings_v1';

const DEFAULT_SETTINGS: UserSettings = {
  iceAndSnowEnabled: true,
  reducedMotion: false,
  soundEffectsEnabled: true,
  showTrophyShowcase: true,
  hidePlaytime: false,
  showOnlineStatus: true,
  youtubeUrl: '',
  twitchUrl: '',
  tiktokUrl: '',
};

export function getUserSettings(): UserSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const snowRaw = localStorage.getItem('mich_snow_enabled_v1');
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      iceAndSnowEnabled:
        snowRaw !== null
          ? snowRaw !== 'false'
          : parsed.iceAndSnowEnabled ?? DEFAULT_SETTINGS.iceAndSnowEnabled,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveUserSettings(patch: Partial<UserSettings>): UserSettings {
  const current = getUserSettings();
  const next: UserSettings = { ...current, ...patch };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      localStorage.setItem('mich_snow_enabled_v1', String(next.iceAndSnowEnabled));
      if (next.reducedMotion) {
        document.body.classList.add('reduce-motion');
      } else {
        document.body.classList.remove('reduce-motion');
      }
      window.dispatchEvent(new CustomEvent('mich-settings-updated', { detail: next }));
    } catch {}
  }
  return next;
}
