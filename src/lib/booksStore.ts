'use client';

import { playCoinSound, spendCoins } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';

export type BookCategory = 'guide' | 'comic' | 'devbook' | 'artbook';

export interface BookChapter {
  id: string;
  title: string;
  content: string;
  imageUrl?: string;
}

export interface BookItem {
  id: string;
  slug: string;
  title: string;
  author: string;
  authorId?: string;
  category: BookCategory;
  description: string;
  coverUrl?: string;
  priceCoins: number;
  linkedGameSlug?: string;
  chapters: BookChapter[];
  createdAt: string;
  readsCount: number;
}

export const BOOK_CATEGORY_META: Record<
  BookCategory,
  { label: string; icon: string; badgeClass: string; accent: string }
> = {
  guide: {
    label: 'Game-Guide',
    icon: '🧭',
    badgeClass: 'bg-[#66c0f4]/20 text-[#66c0f4] border-[#66c0f4]/50',
    accent: '#66c0f4',
  },
  comic: {
    label: 'Comic',
    icon: '💬',
    badgeClass: 'bg-[#c084fc]/20 text-[#c084fc] border-[#c084fc]/50',
    accent: '#c084fc',
  },
  devbook: {
    label: 'Dev-Buch',
    icon: '📘',
    badgeClass: 'bg-[#a4d007]/20 text-[#a4d007] border-[#a4d007]/50',
    accent: '#a4d007',
  },
  artbook: {
    label: 'Artbook',
    icon: '🎨',
    badgeClass: 'bg-[#facc15]/20 text-[#facc15] border-[#facc15]/50',
    accent: '#facc15',
  },
};

export const SEEDED_BOOKS: BookItem[] = [
  {
    id: 'seed-devbook-michsdk',
    slug: 'michsdk-starter-guide',
    title: 'MichSDK: Dein erstes Web-Spiel mit DLCs & Coins',
    author: 'mich.io Team',
    category: 'devbook',
    description:
      'Das kompakte Praxis-Handbuch für Entwickler auf mich.io: HTML5-Upload, In-Game-Währung, Patch-Notes und DLC-Sync in unter 15 Minuten.',
    priceCoins: 0,
    chapters: [
      {
        id: 'ch-1',
        title: 'Kapitel 1: Perfektes Spiel-Setup',
        content:
          'Lade dein HTML5-Spiel als ZIP mit einer index.html im Hauptordner hoch.\n\nTipp: Nutze im /dashboard/edit die Patch-Notes-Timeline, damit alle Spieler in ihrer /library sofort ein UPDATE-Badge sehen, sobald du ein neues Feature veröffentlichst.\n\nDenke außerdem an ein auffälliges Cover-Bild im 16:9- oder 4:3-Format – das steigert die Klickrate auf der Startseite enorm.',
      },
      {
        id: 'ch-2',
        title: 'Kapitel 2: In-Game-Währung & DLCs anbinden',
        content:
          'Lege im Dev Studio deine Pakete (z. B. 500 Gems für 150 MichCoins) an. Sobald ein Spieler kauft, schickt mich.io automatisch ein postMessage-Event in dein Spiel-Iframe.\n\nBestätige die Lieferung mit einem ACK – so ist kein Kauf jemals verloren!\n\nCreator-Code-Bonus: Unterstützer erhalten beim Kauf von In-Game-Währung auch automatisch ihren Creator-Anteil.',
      },
      {
        id: 'ch-3',
        title: 'Kapitel 3: Launch-Checkliste',
        content:
          '1. Trailer & mindestens 3 Screenshots hochladen.\n2. Mindestens 1 Patch-Note (v1.0.0 Launch) anlegen.\n3. Ersten kostenlosen Game-Guide oder Comic hier auf /books verknüpfen.\n4. Creator-Code auf TikTok / YouTube teilen.\n\nViel Erfolg beim Launch!',
      },
    ],
    createdAt: '2026-12-20T12:00:00.000Z',
    readsCount: 142,
  },
  {
    id: 'seed-guide-speedrun',
    slug: 'mineblock-survival-guide',
    title: 'Mineblock: Der ultimative Survival- & Bau-Guide',
    author: 'Tim',
    category: 'guide',
    description:
      'Alle Tipps, Start-Routen und geheimen Tricks, um in der ersten Nacht zu überleben und schneller die beste Ausrüstung zu bauen.',
    priceCoins: 0,
    linkedGameSlug: 'mineblock',
    chapters: [
      {
        id: 'mb-1',
        title: '1. Die ersten 5 Minuten',
        content:
          'Sammle sofort Holz und Stein, bevor die Sonne untergeht.\n\nBaue dir eine kompakte Zuflucht mit klarer Sicht nach außen und markiere deinen Rückweg zum Spawn, damit du bei nächtlichen Erkundungen keine Zeit verlierst.',
      },
      {
        id: 'mb-2',
        title: '2. Ressourcen effizient farmen',
        content:
          'Grabe gezielt in Ebenen statt wahllos nach unten zu graben. So findest du schneller wertvolle Erze und riskierst keinen unnötigen Sturz.',
      },
    ],
    createdAt: '2026-12-22T15:30:00.000Z',
    readsCount: 98,
  },
  {
    id: 'seed-comic-arcade-zero',
    slug: 'chroniken-der-arcade',
    title: 'Chroniken der Arcade — Band #1: Der verlorene Patch',
    author: 'mich.io Comics',
    category: 'comic',
    description:
      'Ein kurzer Indie-Comic über einen Entwickler, der um 03:17 Uhr ein Hotfix veröffentlicht – und plötzlich selbst in seinem eigenen Level landet.',
    priceCoins: 0,
    chapters: [
      {
        id: 'ac-1',
        title: 'Seite 1: 03:17 Uhr',
        content:
          'PANEL 1: Dunkles Zimmer. Nur das blaue Leuchten des Steam-Dashboards.\n\n„Nur noch ein kleiner Hotfix… dann gehe ich schlafen.“\n\nPANEL 2: Ein grüner Button blinkt: [PATCH VERÖFFENTLICHEN].\n\nPANEL 3: KLICK. Der Bildschirm flackert smaragdgrün. Eine Meldung erscheint: „Verbindung zum Level hergestellt…“',
      },
      {
        id: 'ac-2',
        title: 'Seite 2: Willkommen im Tutorial',
        content:
          'PANEL 1: Die Spielfigur schaut nach oben und grinst.\n\n„Na endlich! Du hast vergessen, den Ausgang in Level 3 zu programmieren.“\n\nFORTSETZUNG FOLGT in Band #2…',
      },
    ],
    createdAt: '2026-12-24T18:00:00.000Z',
    readsCount: 215,
  },
];

const GLOBAL_KEY = 'mich_books_v1';
const LOCAL_KEY = 'mich_books_local_v1';
const OWNED_KEY = 'mich_books_owned_v1';

export function getLocalBooks(): BookItem[] {
  if (typeof window === 'undefined') return SEEDED_BOOKS;
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return SEEDED_BOOKS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEEDED_BOOKS;
    const ids = new Set(parsed.map((b: BookItem) => b.id));
    const missingSeeds = SEEDED_BOOKS.filter((s) => !ids.has(s.id));
    return [...parsed, ...missingSeeds];
  } catch {
    return SEEDED_BOOKS;
  }
}

function saveLocalBooks(books: BookItem[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(books));
    window.dispatchEvent(new CustomEvent('mich-books-updated'));
  } catch {}
}

export async function fetchAllBooks(supabase: any): Promise<BookItem[]> {
  const local = getLocalBooks();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_KEY)
      .maybeSingle();
    if (!error && Array.isArray(data?.value) && data.value.length > 0) {
      const remote = data.value as BookItem[];
      const ids = new Set(remote.map((b) => b.id));
      const merged = [...remote, ...SEEDED_BOOKS.filter((s) => !ids.has(s.id))];
      saveLocalBooks(merged);
      return merged;
    }
  } catch {}
  return local;
}

export async function publishBook(
  supabase: any,
  input: Omit<BookItem, 'id' | 'slug' | 'createdAt' | 'readsCount'>
): Promise<{ book: BookItem; savedToSupabase: boolean }> {
  const slugBase = input.title
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const book: BookItem = {
    ...input,
    id: `book_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    slug: `${slugBase || 'book'}-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    readsCount: 1,
  };

  const current = await fetchAllBooks(supabase);
  const userCreated = [book, ...current.filter((b) => !b.id.startsWith('seed-'))];
  const merged = [book, ...current.filter((b) => b.id !== book.id)];
  saveLocalBooks(merged);

  let savedToSupabase = false;
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: userCreated,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    savedToSupabase = !error;
  } catch {}

  return { book, savedToSupabase };
}

export async function deleteBook(supabase: any, bookId: string): Promise<BookItem[]> {
  const current = await fetchAllBooks(supabase);
  const next = current.filter((b) => b.id !== bookId);
  saveLocalBooks(next);
  try {
    await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: next.filter((b) => !b.id.startsWith('seed-')),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}
  return next;
}

export function getOwnedBookIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OWNED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function unlockBookWithCoins(book: BookItem): { ok: boolean; error?: string } {
  const owned = getOwnedBookIds();
  if (book.priceCoins <= 0 || owned.includes(book.id)) return { ok: true };
  const ok = spendCoins(book.priceCoins, `📚 ${book.title}`);
  if (!ok) return { ok: false, error: 'Nicht genug MichCoins.' };
  playCoinSound();
  try {
    localStorage.setItem(OWNED_KEY, JSON.stringify([...owned, book.id]));
    window.dispatchEvent(new CustomEvent('mich-books-updated'));
    syncStateToSupabaseAccount();
  } catch {}
  return { ok: true };
}
