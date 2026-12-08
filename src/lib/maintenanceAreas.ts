export type MaintenanceAreaId =
  | 'shop'
  | 'upload'
  | 'dashboard'
  | 'advent'
  | 'premium'
  | 'news'
  | 'event';

export interface MaintenanceAreaMeta {
  id: MaintenanceAreaId;
  label: string;
  description: string;
  routes: string[];
}

export const MAINTENANCE_AREAS: MaintenanceAreaMeta[] = [
  {
    id: 'shop',
    label: 'Shop & Coins',
    description: 'Coin-Bundles, Mystery Box & Cosmetics (/shop)',
    routes: ['/shop'],
  },
  {
    id: 'upload',
    label: 'Game-Uploads',
    description: 'Neue Spiele hochladen (/dashboard/upload)',
    routes: ['/dashboard/upload'],
  },
  {
    id: 'dashboard',
    label: 'Creator-Dashboard',
    description: 'Creator-Studio & eigene Spiele verwalten (/dashboard)',
    routes: ['/dashboard'],
  },
  {
    id: 'advent',
    label: 'Adventskalender',
    description: 'Tägliche Türchen & Belohnungen (/advent)',
    routes: ['/advent'],
  },
  {
    id: 'premium',
    label: 'mich.io PRO',
    description: 'PRO-Mitgliedschaft & Vorteile (/premium)',
    routes: ['/premium'],
  },
  {
    id: 'news',
    label: 'News & Devlogs',
    description: 'Plattform-Neuigkeiten (/news)',
    routes: ['/news'],
  },
  {
    id: 'event',
    label: 'Live-Events',
    description: 'Event-Arena & Specials (/event)',
    routes: ['/event'],
  },
];

export type MaintenanceAreasMap = Partial<Record<MaintenanceAreaId, boolean>>;
export type MaintenanceAreaMessagesMap = Partial<Record<MaintenanceAreaId, string>>;

/**
 * Matches the current pathname against enabled maintenance areas.
 * More specific routes (like /dashboard/upload) are checked before broader prefixes (/dashboard).
 */
export function matchMaintenanceArea(
  pathname: string | null | undefined,
  areas?: MaintenanceAreasMap | null
): MaintenanceAreaMeta | null {
  if (!pathname || !areas) return null;

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  const cleanPath =
    basePath && pathname.startsWith(basePath)
      ? pathname.slice(basePath.length) || '/'
      : pathname;

  const candidates: Array<{ area: MaintenanceAreaMeta; route: string }> = [];
  for (const area of MAINTENANCE_AREAS) {
    if (!areas[area.id]) continue;
    for (const route of area.routes) {
      if (cleanPath === route || cleanPath.startsWith(`${route}/`)) {
        candidates.push({ area, route });
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.route.length - a.route.length);
  return candidates[0].area;
}
