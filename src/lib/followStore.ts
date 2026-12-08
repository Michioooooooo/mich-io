'use client';

const FOLLOWED_CREATORS_KEY = 'mich_followed_creators_v1';
const FOLLOWER_COUNTS_KEY = 'mich_creator_follower_counts_v1';

function readFollowedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FOLLOWED_CREATORS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFollowedIds(ids: string[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FOLLOWED_CREATORS_KEY, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent('mich-follows-updated'));
  } catch {}
}

function readLocalCounts(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(FOLLOWER_COUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalCounts(map: Record<string, number>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FOLLOWER_COUNTS_KEY, JSON.stringify(map));
  } catch {}
}

export function isFollowingCreatorLocally(creatorId: string): boolean {
  return readFollowedIds().includes(creatorId);
}

export async function fetchCreatorFollowState(
  supabase: any,
  creatorId: string,
  viewerUserId?: string | null
): Promise<{ isFollowing: boolean; followerCount: number }> {
  const localFollowed = isFollowingCreatorLocally(creatorId);
  const localCounts = readLocalCounts();
  const fallbackCount = Math.max(localFollowed ? 1 : 0, Number(localCounts[creatorId] || 0));

  try {
    const { count, error: countErr } = await supabase
      .from('creator_follows')
      .select('*', { count: 'exact', head: true })
      .eq('creator_id', creatorId);

    if (countErr) {
      return { isFollowing: localFollowed, followerCount: fallbackCount };
    }

    let isFollowing = localFollowed;
    if (viewerUserId) {
      const { data: row } = await supabase
        .from('creator_follows')
        .select('id')
        .eq('creator_id', creatorId)
        .eq('follower_id', viewerUserId)
        .maybeSingle();
      isFollowing = Boolean(row);
    }

    const remoteCount = Number(count || 0);
    writeLocalCounts({ ...localCounts, [creatorId]: remoteCount });
    return { isFollowing, followerCount: remoteCount };
  } catch {
    return { isFollowing: localFollowed, followerCount: fallbackCount };
  }
}

export async function toggleCreatorFollow(
  supabase: any,
  creatorId: string,
  viewerUserId?: string | null
): Promise<{ isFollowing: boolean; followerCount: number }> {
  const currentFollowed = readFollowedIds();
  const wasFollowing = currentFollowed.includes(creatorId);
  const nextFollowing = !wasFollowing;

  const nextIds = nextFollowing
    ? Array.from(new Set([...currentFollowed, creatorId]))
    : currentFollowed.filter((id) => id !== creatorId);
  writeFollowedIds(nextIds);

  const localCounts = readLocalCounts();
  const currentCount = Number(localCounts[creatorId] || (wasFollowing ? 1 : 0));
  const nextLocalCount = Math.max(0, currentCount + (nextFollowing ? 1 : -1));
  writeLocalCounts({ ...localCounts, [creatorId]: nextLocalCount });

  if (viewerUserId) {
    try {
      if (nextFollowing) {
        await supabase.from('creator_follows').upsert(
          { creator_id: creatorId, follower_id: viewerUserId },
          { onConflict: 'creator_id,follower_id' }
        );
      } else {
        await supabase
          .from('creator_follows')
          .delete()
          .eq('creator_id', creatorId)
          .eq('follower_id', viewerUserId);
      }
      const refreshed = await fetchCreatorFollowState(supabase, creatorId, viewerUserId);
      return refreshed;
    } catch {}
  }

  return { isFollowing: nextFollowing, followerCount: nextLocalCount };
}
