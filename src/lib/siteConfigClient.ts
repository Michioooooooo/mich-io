'use client';

import type { SiteConfig } from '@/lib/siteConfigStore';

const LOCAL_KEY = 'mich_site_config_v1';
const SETTINGS_KEY = 'site_config';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  announcement: {
    enabled: false,
    text: 'Willkommen auf mich.io — entdecke neue Indie-Games direkt im Browser!',
    variant: 'info',
    linkHref: '/news',
    linkLabel: 'Mehr erfahren',
  },
  saleEvent: {
    enabled: false,
    title: 'Wochenend-Sale',
    discountPercent: 20,
  },
  featuredGameSlug: '',
  customNews: [],
  updatedAt: '',
};

function normalizeSiteConfig(raw: any): SiteConfig {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    announcement: {
      ...DEFAULT_SITE_CONFIG.announcement,
      ...(src.announcement || {}),
    },
    saleEvent: {
      ...DEFAULT_SITE_CONFIG.saleEvent,
      ...(src.saleEvent || {}),
      discountPercent: Math.max(
        0,
        Math.min(75, Math.round(Number(src.saleEvent?.discountPercent ?? DEFAULT_SITE_CONFIG.saleEvent.discountPercent) || 0))
      ),
    },
    featuredGameSlug:
      typeof src.featuredGameSlug === 'string' ? src.featuredGameSlug : '',
    customNews: Array.isArray(src.customNews) ? src.customNews : [],
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : '',
  };
}

export function readLocalSiteConfig(): SiteConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_SITE_CONFIG };
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return { ...DEFAULT_SITE_CONFIG };
    return normalizeSiteConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SITE_CONFIG };
  }
}

export function writeLocalSiteConfig(cfg: SiteConfig) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(cfg));
  } catch {}
}

export async function fetchSiteConfigClient(supabase: any): Promise<SiteConfig> {
  const local = readLocalSiteConfig();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value, updated_at')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const normalized = normalizeSiteConfig({
        ...data.value,
        updatedAt: data.updated_at || (data.value as any).updatedAt || '',
      });
      writeLocalSiteConfig(normalized);
      return normalized;
    }
  } catch {}
  return local;
}

export async function saveSiteConfigClient(
  supabase: any,
  patch: Partial<SiteConfig>
): Promise<{ savedToSupabase: boolean; config: SiteConfig }> {
  const current = await fetchSiteConfigClient(supabase);
  const next = normalizeSiteConfig({
    ...current,
    ...patch,
    announcement: patch.announcement
      ? { ...current.announcement, ...patch.announcement }
      : current.announcement,
    saleEvent: patch.saleEvent
      ? { ...current.saleEvent, ...patch.saleEvent }
      : current.saleEvent,
    updatedAt: new Date().toISOString(),
  });

  writeLocalSiteConfig(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mich-site-config-updated', { detail: next }));
  }

  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: next,
        updated_at: next.updatedAt,
      },
      { onConflict: 'key' }
    );
    return { savedToSupabase: !error, config: next };
  } catch {
    return { savedToSupabase: false, config: next };
  }
}
