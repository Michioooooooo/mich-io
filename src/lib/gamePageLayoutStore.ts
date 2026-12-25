'use client';

export type GamePageSectionId =
  | 'trailer'
  | 'description'
  | 'dlcs'
  | 'widgets'
  | 'devlogs'
  | 'reviews';

export type GameWidgetType = 'controls' | 'patchnotes' | 'credits' | 'cta_links';

export interface GameWidgetItem {
  label: string;
  value: string;
  url?: string;
}

export interface GameCustomWidget {
  id: string;
  type: GameWidgetType;
  title: string;
  items: GameWidgetItem[];
}

export interface GamePageLayoutConfig {
  order: GamePageSectionId[];
  hidden: GamePageSectionId[];
  widgets: GameCustomWidget[];
  updatedAt?: string;
}

export const SECTION_LABELS: Record<GamePageSectionId, { icon: string; label: string; desc: string }> = {
  trailer: { icon: '🎬', label: 'Trailer & Screenshots', desc: 'PRO Medien-Galerie' },
  description: { icon: '📝', label: 'Beschreibung & Tags', desc: 'Spiel-Infos & Story' },
  dlcs: { icon: '🎟️', label: 'DLCs & Add-ons', desc: 'Erweiterungen & Pässe' },
  widgets: { icon: '🧩', label: 'Custom-Karten & Widgets', desc: 'Steuerung, Credits, Patchnotes & Links' },
  devlogs: { icon: '📰', label: 'Devlogs / Updates', desc: 'Entwickler-Beiträge' },
  reviews: { icon: '💬', label: 'Kommentare & Bewertungen', desc: 'Spieler-Reviews' },
};

export const WIDGET_TEMPLATES: Record<GameWidgetType, Omit<GameCustomWidget, 'id'>> = {
  controls: {
    type: 'controls',
    title: 'Steuerung / Tastenbelegung',
    items: [
      { label: 'WASD / Pfeile', value: 'Bewegen' },
      { label: 'Leertaste', value: 'Springen / Aktion' },
      { label: 'ESC', value: 'Pause / Menü' },
    ],
  },
  patchnotes: {
    type: 'patchnotes',
    title: 'Aktuelle Patchnotes',
    items: [
      { label: 'v1.1', value: 'Neue Level & Performance-Verbesserungen' },
      { label: 'Fix', value: 'Steuerungs-Bug auf Mobilgeräten behoben' },
    ],
  },
  credits: {
    type: 'credits',
    title: 'Team & Credits',
    items: [
      { label: 'Programmierung', value: 'Lead Dev' },
      { label: 'Grafik & Musik', value: 'Indie Team' },
    ],
  },
  cta_links: {
    type: 'cta_links',
    title: 'Wichtige Links',
    items: [
      { label: 'Discord Community', value: 'Beitreten', url: 'https://discord.com' },
      { label: 'Presskit / Infos', value: 'Öffnen', url: 'https://example.com' },
    ],
  },
};

export const DEFAULT_GAME_PAGE_LAYOUT: GamePageLayoutConfig = {
  order: ['trailer', 'description', 'dlcs', 'widgets', 'devlogs', 'reviews'],
  hidden: [],
  widgets: [],
};

const SETTINGS_KEY = 'game_page_layouts_v1';
const LOCAL_PREFIX = 'mich_game_page_layout_v1_';

function normalizeLayout(raw?: Partial<GamePageLayoutConfig> | null): GamePageLayoutConfig {
  const allIds = DEFAULT_GAME_PAGE_LAYOUT.order;
  const rawOrder = Array.isArray(raw?.order) ? raw!.order : [];
  const validOrder = rawOrder.filter((id): id is GamePageSectionId => allIds.includes(id));
  const missing = allIds.filter((id) => !validOrder.includes(id));
  return {
    order: [...validOrder, ...missing],
    hidden: Array.isArray(raw?.hidden)
      ? raw!.hidden.filter((id): id is GamePageSectionId => allIds.includes(id))
      : [],
    widgets: Array.isArray(raw?.widgets) ? raw!.widgets : [],
    updatedAt: typeof raw?.updatedAt === 'string' ? raw!.updatedAt : undefined,
  };
}

export function getLocalGamePageLayout(gameId: string): GamePageLayoutConfig {
  if (typeof window === 'undefined' || !gameId) return DEFAULT_GAME_PAGE_LAYOUT;
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + gameId);
    return raw ? normalizeLayout(JSON.parse(raw)) : DEFAULT_GAME_PAGE_LAYOUT;
  } catch {
    return DEFAULT_GAME_PAGE_LAYOUT;
  }
}

function writeLocalGamePageLayout(gameId: string, cfg: GamePageLayoutConfig) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(LOCAL_PREFIX + gameId, JSON.stringify(cfg));
    window.dispatchEvent(new CustomEvent('mich-game-layout-updated', { detail: { gameId } }));
  } catch {}
}

export async function fetchGamePageLayout(
  supabase: any,
  gameId: string
): Promise<GamePageLayoutConfig> {
  const local = getLocalGamePageLayout(gameId);
  if (!gameId) return local;
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const map = data.value as Record<string, GamePageLayoutConfig>;
      if (map[gameId]) {
        const normalized = normalizeLayout(map[gameId]);
        writeLocalGamePageLayout(gameId, normalized);
        return normalized;
      }
    }
  } catch {}
  return local;
}

export async function saveGamePageLayout(
  supabase: any,
  gameId: string,
  cfg: GamePageLayoutConfig
): Promise<{ savedToSupabase: boolean; config: GamePageLayoutConfig }> {
  const enriched: GamePageLayoutConfig = {
    ...normalizeLayout(cfg),
    updatedAt: new Date().toISOString(),
  };
  writeLocalGamePageLayout(gameId, enriched);

  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    const map: Record<string, GamePageLayoutConfig> =
      data?.value && typeof data.value === 'object'
        ? { ...(data.value as Record<string, GamePageLayoutConfig>) }
        : {};
    map[gameId] = enriched;
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: map,
        updated_at: enriched.updatedAt,
      },
      { onConflict: 'key' }
    );
    return { savedToSupabase: !error, config: enriched };
  } catch {
    return { savedToSupabase: false, config: enriched };
  }
}
