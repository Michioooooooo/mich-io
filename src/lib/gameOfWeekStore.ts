'use client';

export interface GotwState {
  weekKey: string;
  votes: Record<string, number>;
}

const SETTINGS_KEY = 'game_of_the_week_v1';
const MY_VOTE_PREFIX = 'mich_gotw_vote_';

export function getCurrentWeekKey(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getMyGotwVote(weekKey: string = getCurrentWeekKey()): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(`${MY_VOTE_PREFIX}${weekKey}`);
  } catch {
    return null;
  }
}

export function setMyGotwVote(gameId: string, weekKey: string = getCurrentWeekKey()): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${MY_VOTE_PREFIX}${weekKey}`, gameId);
  } catch {}
}

export async function fetchGotwState(supabase: any): Promise<GotwState> {
  const weekKey = getCurrentWeekKey();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const val = data.value as Partial<GotwState>;
      if (val.weekKey === weekKey && val.votes && typeof val.votes === 'object') {
        return { weekKey, votes: val.votes as Record<string, number> };
      }
    }
  } catch {}
  return { weekKey, votes: {} };
}

export async function castGotwVote(
  supabase: any,
  gameId: string
): Promise<{ ok: boolean; state: GotwState; error?: string }> {
  const weekKey = getCurrentWeekKey();
  const prevVote = getMyGotwVote(weekKey);
  if (prevVote) {
    const cur = await fetchGotwState(supabase);
    return { ok: false, state: cur, error: 'Du hast diese Woche bereits abgestimmt!' };
  }

  const cur = await fetchGotwState(supabase);
  const nextVotes: Record<string, number> = {
    ...cur.votes,
    [gameId]: (Number(cur.votes[gameId]) || 0) + 1,
  };
  const nextState: GotwState = { weekKey, votes: nextVotes };

  setMyGotwVote(gameId, weekKey);
  try {
    await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: nextState,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}

  return { ok: true, state: nextState };
}
