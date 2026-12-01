import fs from 'fs';
import path from 'path';

export interface AdminAnnouncement {
  enabled: boolean;
  text: string;
  variant: 'info' | 'promo' | 'warning';
  linkHref: string;
  linkLabel: string;
}

export interface AdminSaleEvent {
  enabled: boolean;
  title: string;
  discountPercent: number; // 0 - 75
}

export interface AdminNewsItem {
  id: string;
  date: string;
  badge: string;
  title: string;
  summary: string;
  highlights: string[];
  ctaLabel: string;
  ctaHref: string;
}

export interface SiteConfig {
  announcement: AdminAnnouncement;
  saleEvent: AdminSaleEvent;
  featuredGameSlug: string;
  customNews: AdminNewsItem[];
  updatedAt: string;
}

const DEFAULT_CONFIG: SiteConfig = {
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

let memoryConfig: SiteConfig = { ...DEFAULT_CONFIG };

function getCandidatePaths(): string[] {
  return [
    path.join(/*turbopackIgnore: true*/ process.cwd(), '.mich-site-config.json'),
    path.join(/*turbopackIgnore: true*/ '/tmp', '.mich-site-config.json'),
  ];
}

export function readSiteConfig(): SiteConfig {
  for (const p of getCandidatePaths()) {
    try {
      if (fs.existsSync(/*turbopackIgnore: true*/ p)) {
        const raw = fs.readFileSync(/*turbopackIgnore: true*/ p, 'utf8');
        const parsed = JSON.parse(raw);
        memoryConfig = {
          announcement: { ...DEFAULT_CONFIG.announcement, ...(parsed.announcement || {}) },
          saleEvent: { ...DEFAULT_CONFIG.saleEvent, ...(parsed.saleEvent || {}) },
          featuredGameSlug: typeof parsed.featuredGameSlug === 'string' ? parsed.featuredGameSlug : '',
          customNews: Array.isArray(parsed.customNews) ? parsed.customNews : [],
          updatedAt: parsed.updatedAt || '',
        };
        return memoryConfig;
      }
    } catch {}
  }
  return memoryConfig;
}

export function writeSiteConfig(patch: Partial<SiteConfig>): SiteConfig {
  const current = readSiteConfig();
  const next: SiteConfig = {
    announcement: patch.announcement
      ? { ...current.announcement, ...patch.announcement }
      : current.announcement,
    saleEvent: patch.saleEvent
      ? {
          ...current.saleEvent,
          ...patch.saleEvent,
          discountPercent: Math.max(
            0,
            Math.min(75, Math.round(Number(patch.saleEvent.discountPercent ?? current.saleEvent.discountPercent) || 0))
          ),
        }
      : current.saleEvent,
    featuredGameSlug:
      patch.featuredGameSlug !== undefined
        ? String(patch.featuredGameSlug)
        : current.featuredGameSlug,
    customNews: Array.isArray(patch.customNews) ? patch.customNews : current.customNews,
    updatedAt: new Date().toISOString(),
  };

  memoryConfig = next;

  for (const p of getCandidatePaths()) {
    try {
      fs.writeFileSync(/*turbopackIgnore: true*/ p, JSON.stringify(next, null, 2), 'utf8');
      break;
    } catch {}
  }

  return next;
}

export function applySiteEventDiscountCents(baseCents: number): number {
  const cfg = readSiteConfig();
  if (!cfg.saleEvent.enabled || cfg.saleEvent.discountPercent <= 0) {
    return baseCents;
  }
  const discounted = Math.round(baseCents * (1 - cfg.saleEvent.discountPercent / 100));
  return Math.max(50, discounted);
}
