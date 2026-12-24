'use client';

export type NewsReactionKey = 'fire' | 'party' | 'heart' | 'eyes';

export const NEWS_REACTION_META: { key: NewsReactionKey; emoji: string; label: string }[] = [
  { key: 'fire', emoji: '🔥', label: 'Hype' },
  { key: 'party', emoji: '🎉', label: 'Feier ich' },
  { key: 'heart', emoji: '❤️', label: 'Liebe' },
  { key: 'eyes', emoji: '👀', label: 'Interessant' },
];

export type NewsReactionCounts = Record<string, Partial<Record<NewsReactionKey, number>>>;
export type MyNewsReactions = Record<string, NewsReactionKey[]>;

const SETTINGS_KEY = 'news_reactions_v1';
const LOCAL_COUNTS_KEY = 'mich_news_reaction_counts_v1';
const LOCAL_MINE_KEY = 'mich_my_news_reactions_v1';

export function getLocalReactionCounts(): NewsReactionCounts {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LOCAL_COUNTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getMyNewsReactions(): MyNewsReactions {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LOCAL_MINE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalCounts(counts: NewsReactionCounts) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_COUNTS_KEY, JSON.stringify(counts));
  } catch {}
}

function writeLocalMine(mine: MyNewsReactions) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_MINE_KEY, JSON.stringify(mine));
  } catch {}
}

export async function fetchNewsReactionCounts(supabase: any): Promise<NewsReactionCounts> {
  const local = getLocalReactionCounts();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const remote = data.value as NewsReactionCounts;
      writeLocalCounts(remote);
      return remote;
    }
  } catch {}
  return local;
}

export async function toggleNewsReaction(
  supabase: any,
  postId: string,
  reaction: NewsReactionKey
): Promise<{ counts: NewsReactionCounts; mine: MyNewsReactions }> {
  const counts = { ...getLocalReactionCounts() };
  const mine = { ...getMyNewsReactions() };

  const myList = Array.isArray(mine[postId]) ? [...mine[postId]] : [];
  const postCounts = { ...(counts[postId] || {}) };
  const current = Math.max(0, Number(postCounts[reaction]) || 0);

  if (myList.includes(reaction)) {
    mine[postId] = myList.filter((r) => r !== reaction);
    postCounts[reaction] = Math.max(0, current - 1);
  } else {
    mine[postId] = [...myList, reaction];
    postCounts[reaction] = current + 1;
  }

  counts[postId] = postCounts;
  writeLocalMine(mine);
  writeLocalCounts(counts);

  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    const remoteBase: NewsReactionCounts =
      data?.value && typeof data.value === 'object' ? { ...(data.value as NewsReactionCounts) } : {};
    const remotePost = { ...(remoteBase[postId] || {}) };
    const prevRemote = Math.max(0, Number(remotePost[reaction]) || 0);
    const added = mine[postId].includes(reaction);
    remotePost[reaction] = added ? prevRemote + 1 : Math.max(0, prevRemote - 1);
    remoteBase[postId] = remotePost;

    await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: remoteBase,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    writeLocalCounts(remoteBase);
    return { counts: remoteBase, mine };
  } catch {
    return { counts, mine };
  }
}
