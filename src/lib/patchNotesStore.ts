'use client';

export type PatchNoteType = 'major' | 'minor' | 'hotfix' | 'event';

export interface PatchNote {
  id: string;
  game_id: string;
  version: string;
  title: string;
  type: PatchNoteType;
  summary: string;
  changes: string[];
  banner_url?: string;
  published_at: string;
}

export const PATCH_TYPE_META: Record<
  PatchNoteType,
  { label: string; badgeClass: string; dotColor: string }
> = {
  major: {
    label: 'MAJOR UPDATE',
    badgeClass: 'bg-[#66c0f4]/20 text-[#66c0f4] border-[#66c0f4]/60',
    dotColor: '#66c0f4',
  },
  minor: {
    label: 'UPDATE',
    badgeClass: 'bg-[#a4d007]/20 text-[#a4d007] border-[#a4d007]/60',
    dotColor: '#a4d007',
  },
  hotfix: {
    label: 'HOTFIX',
    badgeClass: 'bg-[#e5a93c]/20 text-[#e5a93c] border-[#e5a93c]/60',
    dotColor: '#e5a93c',
  },
  event: {
    label: 'EVENT',
    badgeClass: 'bg-[#c084fc]/20 text-[#c084fc] border-[#c084fc]/60',
    dotColor: '#c084fc',
  },
};

const GLOBAL_KEY = 'game_patch_notes_v1';
const LOCAL_PREFIX = 'mich_patch_notes_v1_';
const SEEN_KEY = 'mich_patch_notes_seen_v1';

export function getLocalPatchNotes(gameId: string): PatchNote[] {
  if (typeof window === 'undefined' || !gameId) return [];
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + gameId);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalPatchNotes(gameId: string, notes: PatchNote[]) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(LOCAL_PREFIX + gameId, JSON.stringify(notes));
    window.dispatchEvent(new CustomEvent('mich-patch-notes-updated', { detail: { gameId } }));
  } catch {}
}

export async function fetchAllPatchNotesMap(
  supabase: any
): Promise<Record<string, PatchNote[]>> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      return data.value as Record<string, PatchNote[]>;
    }
  } catch {}
  return {};
}

async function saveAllPatchNotesMap(
  supabase: any,
  map: Record<string, PatchNote[]>
): Promise<boolean> {
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: map,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function fetchGamePatchNotes(
  supabase: any,
  gameId: string
): Promise<PatchNote[]> {
  const local = getLocalPatchNotes(gameId);
  if (!gameId) return local;
  const map = await fetchAllPatchNotesMap(supabase);
  const remote = Array.isArray(map[gameId]) ? map[gameId] : [];
  if (remote.length > 0) {
    saveLocalPatchNotes(gameId, remote);
    return remote;
  }
  return local;
}

export async function createPatchNote(
  supabase: any,
  input: Omit<PatchNote, 'id' | 'published_at'>
): Promise<{ note: PatchNote; savedToSupabase: boolean }> {
  const note: PatchNote = {
    ...input,
    id: `patch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    published_at: new Date().toISOString(),
  };

  const current = getLocalPatchNotes(input.game_id);
  saveLocalPatchNotes(input.game_id, [note, ...current]);

  const map = await fetchAllPatchNotesMap(supabase);
  const existing = Array.isArray(map[input.game_id]) ? map[input.game_id] : [];
  map[input.game_id] = [note, ...existing];
  const savedToSupabase = await saveAllPatchNotesMap(supabase, map);

  return { note, savedToSupabase };
}

export async function deletePatchNote(
  supabase: any,
  gameId: string,
  noteId: string
): Promise<PatchNote[]> {
  const current = getLocalPatchNotes(gameId).filter((n) => n.id !== noteId);
  saveLocalPatchNotes(gameId, current);

  const map = await fetchAllPatchNotesMap(supabase);
  const existing = Array.isArray(map[gameId]) ? map[gameId] : [];
  map[gameId] = existing.filter((n) => n.id !== noteId);
  await saveAllPatchNotesMap(supabase, map);

  return current;
}

export function getSeenPatchTimestamps(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function markPatchNoteSeen(gameId: string, publishedAt: string) {
  if (typeof window === 'undefined' || !gameId || !publishedAt) return;
  try {
    const seen = getSeenPatchTimestamps();
    if (seen[gameId] === publishedAt) return;
    seen[gameId] = publishedAt;
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
    window.dispatchEvent(new CustomEvent('mich-patch-notes-seen', { detail: { gameId } }));
  } catch {}
}

export function hasUnseenPatchUpdate(
  gameId: string,
  notes: PatchNote[] | undefined,
  seenMap: Record<string, string>
): boolean {
  if (!notes || notes.length === 0) return false;
  const latest = notes[0];
  if (!latest?.published_at) return false;
  const seenAt = seenMap[gameId];
  if (!seenAt) return true;
  return new Date(latest.published_at).getTime() > new Date(seenAt).getTime();
}
