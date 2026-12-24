'use client';

export interface LibraryCollection {
  id: string;
  name: string;
  gameIds: string[];
}

export interface LibraryState {
  addedGameIds: string[];
  favoriteGameIds: string[];
  collections: LibraryCollection[];
  playtimeSeconds: Record<string, number>;
  lastPlayedAt: Record<string, string>;
  disabledDlcIds: string[];
}

const STORAGE_KEY = 'mich_library_state_v1';

const DEFAULT_STATE: LibraryState = {
  addedGameIds: [],
  favoriteGameIds: [],
  collections: [
    { id: 'col-later', name: 'Später zocken', gameIds: [] },
  ],
  playtimeSeconds: {},
  lastPlayedAt: {},
  disabledDlcIds: [],
};

export function getLibraryState(): LibraryState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<LibraryState>;
    return {
      addedGameIds: Array.isArray(parsed.addedGameIds) ? parsed.addedGameIds : [],
      favoriteGameIds: Array.isArray(parsed.favoriteGameIds) ? parsed.favoriteGameIds : [],
      collections:
        Array.isArray(parsed.collections) && parsed.collections.length > 0
          ? parsed.collections
          : DEFAULT_STATE.collections,
      playtimeSeconds:
        parsed.playtimeSeconds && typeof parsed.playtimeSeconds === 'object'
          ? parsed.playtimeSeconds
          : {},
      lastPlayedAt:
        parsed.lastPlayedAt && typeof parsed.lastPlayedAt === 'object'
          ? parsed.lastPlayedAt
          : {},
      disabledDlcIds: Array.isArray(parsed.disabledDlcIds) ? parsed.disabledDlcIds : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function saveLibraryState(next: LibraryState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('mich-library-updated'));
  } catch {}
}

export function addGameToLibrary(gameId: string): LibraryState {
  const cur = getLibraryState();
  if (cur.addedGameIds.includes(gameId)) return cur;
  const next = { ...cur, addedGameIds: [...cur.addedGameIds, gameId] };
  saveLibraryState(next);
  return next;
}

export function removeGameFromLibrary(gameId: string): LibraryState {
  const cur = getLibraryState();
  const next = {
    ...cur,
    addedGameIds: cur.addedGameIds.filter((id) => id !== gameId),
    favoriteGameIds: cur.favoriteGameIds.filter((id) => id !== gameId),
    collections: cur.collections.map((c) => ({
      ...c,
      gameIds: c.gameIds.filter((id) => id !== gameId),
    })),
  };
  saveLibraryState(next);
  return next;
}

export function toggleFavoriteGame(gameId: string): LibraryState {
  const cur = getLibraryState();
  const exists = cur.favoriteGameIds.includes(gameId);
  const next = {
    ...cur,
    favoriteGameIds: exists
      ? cur.favoriteGameIds.filter((id) => id !== gameId)
      : [...cur.favoriteGameIds, gameId],
  };
  saveLibraryState(next);
  return next;
}

export function createCollection(name: string): LibraryState {
  const trimmed = name.trim();
  const cur = getLibraryState();
  if (!trimmed) return cur;
  const newCol: LibraryCollection = {
    id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmed,
    gameIds: [],
  };
  const next = { ...cur, collections: [...cur.collections, newCol] };
  saveLibraryState(next);
  return next;
}

export function deleteCollection(collectionId: string): LibraryState {
  const cur = getLibraryState();
  const next = {
    ...cur,
    collections: cur.collections.filter((c) => c.id !== collectionId),
  };
  saveLibraryState(next);
  return next;
}

export function toggleGameInCollection(collectionId: string, gameId: string): LibraryState {
  const cur = getLibraryState();
  const next = {
    ...cur,
    collections: cur.collections.map((c) => {
      if (c.id !== collectionId) return c;
      const has = c.gameIds.includes(gameId);
      return {
        ...c,
        gameIds: has ? c.gameIds.filter((id) => id !== gameId) : [...c.gameIds, gameId],
      };
    }),
  };
  saveLibraryState(next);
  return next;
}

export function isDlcEnabledInLibrary(dlcId: string): boolean {
  return !getLibraryState().disabledDlcIds.includes(dlcId);
}

export function toggleDlcEnabledInLibrary(dlcId: string): LibraryState {
  const cur = getLibraryState();
  const isDisabled = cur.disabledDlcIds.includes(dlcId);
  const next = {
    ...cur,
    disabledDlcIds: isDisabled
      ? cur.disabledDlcIds.filter((id) => id !== dlcId)
      : [...cur.disabledDlcIds, dlcId],
  };
  saveLibraryState(next);
  return next;
}

export function recordLibraryPlay(gameId: string, seconds = 60): LibraryState {
  const cur = getLibraryState();
  const added = cur.addedGameIds.includes(gameId) ? cur.addedGameIds : [...cur.addedGameIds, gameId];
  const next = {
    ...cur,
    addedGameIds: added,
    playtimeSeconds: {
      ...cur.playtimeSeconds,
      [gameId]: (cur.playtimeSeconds[gameId] || 0) + Math.max(0, Math.round(seconds)),
    },
    lastPlayedAt: {
      ...cur.lastPlayedAt,
      [gameId]: new Date().toISOString(),
    },
  };
  saveLibraryState(next);
  return next;
}

export function formatPlaytime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  if (s === 0) return 'Noch nicht gespielt';
  const hrs = s / 3600;
  if (hrs >= 1) return `${hrs.toFixed(1).replace('.', ',')} Std.`;
  const mins = Math.max(1, Math.round(s / 60));
  return `${mins} Min.`;
}
