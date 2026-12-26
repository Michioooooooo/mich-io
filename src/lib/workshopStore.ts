'use client';

import { syncStateToSupabaseAccount } from '@/lib/accountSync';

export type WorkshopCategory = 'mod' | 'map' | 'skin' | 'texturepack' | 'script';

export interface WorkshopItem {
  id: string;
  title: string;
  author: string;
  authorId?: string;
  category: WorkshopCategory;
  gameSlug: string;
  gameTitle: string;
  description: string;
  previewUrl?: string;
  downloadUrl?: string;
  version: string;
  subscribers: number;
  upvotes: number;
  createdAt: string;
}

export const WORKSHOP_CATEGORY_META: Record<
  WorkshopCategory,
  { label: string; icon: string; badgeClass: string }
> = {
  mod: {
    label: 'Mod',
    icon: '🔧',
    badgeClass: 'bg-[#66c0f4]/20 text-[#66c0f4] border-[#66c0f4]/50',
  },
  map: {
    label: 'Map / Level',
    icon: '🗺️',
    badgeClass: 'bg-[#a4d007]/20 text-[#a4d007] border-[#a4d007]/50',
  },
  skin: {
    label: 'Skin',
    icon: '🎭',
    badgeClass: 'bg-[#c084fc]/20 text-[#c084fc] border-[#c084fc]/50',
  },
  texturepack: {
    label: 'Texture Pack',
    icon: '🎨',
    badgeClass: 'bg-[#facc15]/20 text-[#facc15] border-[#facc15]/50',
  },
  script: {
    label: 'Script / Plugin',
    icon: '⚡',
    badgeClass: 'bg-[#f472b6]/20 text-[#f472b6] border-[#f472b6]/50',
  },
};

export const SEEDED_WORKSHOP_ITEMS: WorkshopItem[] = [
  {
    id: 'ws-seed-mineblock-sky',
    title: 'Skyblock Floating Islands Map',
    author: 'Tim',
    category: 'map',
    gameSlug: 'mineblock',
    gameTitle: 'Mineblock',
    description:
      'Starte auf einer winzigen schwebenden Insel mit nur einer Truhe, einem Baum und versteckten Boss-Plattformen in den Wolken.',
    version: 'v1.2.0',
    subscribers: 184,
    upvotes: 67,
    createdAt: '2026-12-20T10:00:00.000Z',
  },
  {
    id: 'ws-seed-mineblock-neon',
    title: 'Neon Cyberpunk Texture Pack (16x)',
    author: 'mich.io Workshop',
    category: 'texturepack',
    gameSlug: 'mineblock',
    gameTitle: 'Mineblock',
    description:
      'Überarbeitete Blöcke mit leuchtenden Cyan-, Magenta- und Gold-Akzenten für einen komplett neuen Arcade-Look bei Nacht.',
    version: 'v2.0.1',
    subscribers: 129,
    upvotes: 52,
    createdAt: '2026-12-22T14:00:00.000Z',
  },
  {
    id: 'ws-seed-doom-armor',
    title: 'Emerald Doom Armor Skin',
    author: 'DoomCraft',
    category: 'skin',
    gameSlug: 'mineblock',
    gameTitle: 'Mineblock',
    description:
      'Dunkle Metall-Rüstung mit smaragdgrünen Riss-Effekten im Stil der aktuellen mich.io × Doomsday Cooperation.',
    version: 'v1.0.0',
    subscribers: 243,
    upvotes: 98,
    createdAt: '2026-12-25T11:30:00.000Z',
  },
  {
    id: 'ws-seed-turbo-hud',
    title: 'Pro FPS & Speedrun Timer Mod',
    author: 'SpeedLab',
    category: 'mod',
    gameSlug: 'mineblock',
    gameTitle: 'Mineblock',
    description:
      'Fügt ein kompaktes Live-FPS-Overlay, Split-Zeiten und eine optionale Tastendruck-Anzeige für Streamer & Speedrunner hinzu.',
    version: 'v1.4.2',
    subscribers: 96,
    upvotes: 41,
    createdAt: '2026-12-26T09:00:00.000Z',
  },
];

const GLOBAL_KEY = 'mich_workshop_v1';
const LOCAL_KEY = 'mich_workshop_local_v1';
const SUBS_KEY = 'mich_workshop_subs_v1';
const VOTES_KEY = 'mich_workshop_votes_v1';

export function getLocalWorkshopItems(): WorkshopItem[] {
  if (typeof window === 'undefined') return SEEDED_WORKSHOP_ITEMS;
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return SEEDED_WORKSHOP_ITEMS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEEDED_WORKSHOP_ITEMS;
    const ids = new Set(parsed.map((i: WorkshopItem) => i.id));
    return [...parsed, ...SEEDED_WORKSHOP_ITEMS.filter((s) => !ids.has(s.id))];
  } catch {
    return SEEDED_WORKSHOP_ITEMS;
  }
}

function saveLocalWorkshopItems(items: WorkshopItem[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('mich-workshop-updated'));
  } catch {}
}

export async function fetchWorkshopItems(supabase: any): Promise<WorkshopItem[]> {
  const local = getLocalWorkshopItems();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_KEY)
      .maybeSingle();
    if (!error && Array.isArray(data?.value) && data.value.length > 0) {
      const remote = data.value as WorkshopItem[];
      const ids = new Set(remote.map((i) => i.id));
      const merged = [...remote, ...SEEDED_WORKSHOP_ITEMS.filter((s) => !ids.has(s.id))];
      saveLocalWorkshopItems(merged);
      return merged;
    }
  } catch {}
  return local;
}

export async function publishWorkshopItem(
  supabase: any,
  input: Omit<WorkshopItem, 'id' | 'subscribers' | 'upvotes' | 'createdAt'>
): Promise<{ item: WorkshopItem; savedToSupabase: boolean }> {
  const item: WorkshopItem = {
    ...input,
    id: `ws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subscribers: 1,
    upvotes: 1,
    createdAt: new Date().toISOString(),
  };

  const current = await fetchWorkshopItems(supabase);
  const userItems = [item, ...current.filter((i) => !i.id.startsWith('ws-seed-'))];
  const merged = [item, ...current.filter((i) => i.id !== item.id)];
  saveLocalWorkshopItems(merged);

  let savedToSupabase = false;
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: userItems,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    savedToSupabase = !error;
  } catch {}

  return { item, savedToSupabase };
}

export async function deleteWorkshopItem(
  supabase: any,
  itemId: string
): Promise<WorkshopItem[]> {
  const current = await fetchWorkshopItems(supabase);
  const next = current.filter((i) => i.id !== itemId);
  saveLocalWorkshopItems(next);
  try {
    await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: next.filter((i) => !i.id.startsWith('ws-seed-')),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}
  return next;
}

export function getSubscribedWorkshopIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SUBS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleSubscribeWorkshop(itemId: string): {
  subscribed: boolean;
  ids: string[];
} {
  const cur = getSubscribedWorkshopIds();
  const exists = cur.includes(itemId);
  const next = exists ? cur.filter((id) => id !== itemId) : [...cur, itemId];
  try {
    localStorage.setItem(SUBS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('mich-workshop-updated'));
    syncStateToSupabaseAccount().catch(() => {});
  } catch {}
  return { subscribed: !exists, ids: next };
}

export function getUpvotedWorkshopIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(VOTES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleUpvoteWorkshop(itemId: string): {
  upvoted: boolean;
  ids: string[];
} {
  const cur = getUpvotedWorkshopIds();
  const exists = cur.includes(itemId);
  const next = exists ? cur.filter((id) => id !== itemId) : [...cur, itemId];
  try {
    localStorage.setItem(VOTES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('mich-workshop-updated'));
  } catch {}
  return { upvoted: !exists, ids: next };
}

export function getSubscribedWorkshopItemsForGame(gameSlug: string): WorkshopItem[] {
  const subs = getSubscribedWorkshopIds();
  if (subs.length === 0) return [];
  const all = getLocalWorkshopItems();
  const slug = (gameSlug || '').toLowerCase();
  return all.filter(
    (it) => subs.includes(it.id) && (!slug || it.gameSlug.toLowerCase() === slug)
  );
}

export const WORKSHOP_SDK_SNIPPET = `<!-- mich.io Workshop SDK (einfach in deine index.html einfügen) -->
<script>
  window.MichWorkshop = {
    items: [],
    has(id) { return this.items.some(i => i.id === id); },
    getByCategory(cat) { return this.items.filter(i => i.category === cat); },
    refresh() { window.parent.postMessage({ type: 'MICH_CHECK_WORKSHOP' }, '*'); }
  };

  window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'MICH_WORKSHOP_STATUS') {
      window.MichWorkshop.items = e.data.items || [];
      console.log('🔧 Workshop aktiv:', window.MichWorkshop.items);

      // Beispiel: Skin / Mod aktivieren
      if (window.MichWorkshop.has('ws-seed-doom-armor')) {
        console.log('✅ Emerald Doom Armor Skin ist abonniert!');
        // activateDoomArmorSkin();
      }

      // Beispiel: Alle abonnierten Maps laden
      const maps = window.MichWorkshop.getByCategory('map');
      maps.forEach(m => console.log('🗺️ Map:', m.title, m.downloadUrl));

      // Eigenes Custom-Event für dein Spiel
      window.dispatchEvent(new CustomEvent('mich-workshop-ready', {
        detail: window.MichWorkshop.items
      }));
    }
  });

  // Direkt beim Spielstart anfragen
  window.MichWorkshop.refresh();
</script>`;
