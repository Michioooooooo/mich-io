'use client';

export type TournamentRewardType = 'coins' | 'xp' | 'cosmetic' | 'mixed';

export interface TournamentEntry {
  userId: string;
  username: string;
  score: number;
  proofText?: string;
  updatedAt: string;
}

export interface TournamentItem {
  id: string;
  title: string;
  gameSlug: string;
  gameTitle: string;
  creatorId?: string;
  creatorName: string;
  description: string;
  rewardType: TournamentRewardType;
  prizePoolCoins: number;
  rewardText: string;
  startsAt: string;
  endsAt: string;
  entries: TournamentEntry[];
  createdAt: string;
}

export const REWARD_TYPE_META: Record<
  TournamentRewardType,
  { label: string; icon: string; badgeClass: string }
> = {
  coins: {
    label: 'MichCoins',
    icon: '🪙',
    badgeClass: 'bg-[#facc15]/20 text-[#facc15] border-[#facc15]/50',
  },
  xp: {
    label: 'XP-Cup',
    icon: '⚡',
    badgeClass: 'bg-[#66c0f4]/20 text-[#66c0f4] border-[#66c0f4]/50',
  },
  cosmetic: {
    label: 'Cosmetics',
    icon: '🎭',
    badgeClass: 'bg-[#c084fc]/20 text-[#c084fc] border-[#c084fc]/50',
  },
  mixed: {
    label: 'Coins + XP + Cosmetic',
    icon: '🏆',
    badgeClass: 'bg-[#a4d007]/20 text-[#a4d007] border-[#a4d007]/50',
  },
};

export function getTournamentStatus(t: TournamentItem): 'upcoming' | 'live' | 'ended' {
  const now = Date.now();
  const start = new Date(t.startsAt).getTime();
  const end = new Date(t.endsAt).getTime();
  if (Number.isFinite(start) && now < start) return 'upcoming';
  if (Number.isFinite(end) && now > end) return 'ended';
  return 'live';
}

const GLOBAL_KEY = 'mich_tournaments_v1';
const LOCAL_KEY = 'mich_tournaments_local_v1';

export function getLocalTournaments(): TournamentItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getLocalTournamentsForGame(gameSlug: string): TournamentItem[] {
  const slug = (gameSlug || '').toLowerCase();
  return getLocalTournaments().filter((t) => !slug || t.gameSlug.toLowerCase() === slug);
}

function saveLocalTournaments(items: TournamentItem[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('mich-tournaments-updated'));
  } catch {}
}

export async function fetchTournaments(supabase: any): Promise<TournamentItem[]> {
  const local = getLocalTournaments();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', GLOBAL_KEY)
      .maybeSingle();
    if (!error && Array.isArray(data?.value)) {
      const remote = data.value as TournamentItem[];
      saveLocalTournaments(remote);
      return remote;
    }
  } catch {}
  return local;
}

export async function createTournament(
  supabase: any,
  input: Omit<TournamentItem, 'id' | 'entries' | 'createdAt'>
): Promise<{ item: TournamentItem; savedToSupabase: boolean }> {
  const item: TournamentItem = {
    ...input,
    id: `cup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    entries: [],
    createdAt: new Date().toISOString(),
  };

  const current = await fetchTournaments(supabase);
  const next = [item, ...current];
  saveLocalTournaments(next);

  let savedToSupabase = false;
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    savedToSupabase = !error;
  } catch {}

  return { item, savedToSupabase };
}

export async function deleteTournament(
  supabase: any,
  tournamentId: string
): Promise<TournamentItem[]> {
  const current = await fetchTournaments(supabase);
  const next = current.filter((t) => t.id !== tournamentId);
  saveLocalTournaments(next);
  try {
    await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}
  return next;
}

export async function submitTournamentScore(
  supabase: any,
  tournamentId: string,
  userId: string,
  username: string,
  score: number,
  proofText?: string
): Promise<{ ok: boolean; isNewBest: boolean; items: TournamentItem[] }> {
  const numericScore = Math.floor(Number(score));
  if (!Number.isFinite(numericScore) || numericScore < 0) {
    return { ok: false, isNewBest: false, items: getLocalTournaments() };
  }

  const current = await fetchTournaments(supabase);
  let isNewBest = false;
  const next = current.map((t) => {
    if (t.id !== tournamentId) return t;
    const entries = Array.isArray(t.entries) ? [...t.entries] : [];
    const idx = entries.findIndex((e) => e.userId === userId || e.username.toLowerCase() === username.toLowerCase());
    if (idx >= 0) {
      if (numericScore > entries[idx].score) {
        entries[idx] = {
          ...entries[idx],
          score: numericScore,
          proofText: proofText || entries[idx].proofText,
          updatedAt: new Date().toISOString(),
        };
        isNewBest = true;
      }
    } else {
      entries.push({
        userId,
        username,
        score: numericScore,
        proofText,
        updatedAt: new Date().toISOString(),
      });
      isNewBest = true;
    }
    entries.sort((a, b) => b.score - a.score);
    return { ...t, entries };
  });

  saveLocalTournaments(next);
  try {
    await supabase.from('platform_settings').upsert(
      {
        key: GLOBAL_KEY,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}

  return { ok: true, isNewBest, items: next };
}

export const TOURNAMENT_SDK_SNIPPET = `<!-- mich.io Turnier / Cup SDK (z. B. für Mineblock Cups mit XP oder Cosmetics) -->
<script>
  window.MichTournaments = {
    cups: [],
    refresh() {
      window.parent.postMessage({ type: 'MICH_CHECK_TOURNAMENTS' }, '*');
    },
    submitScore(tournamentId, score) {
      window.parent.postMessage({
        type: 'MICH_SUBMIT_TOURNAMENT_SCORE',
        tournamentId: String(tournamentId),
        score: Number(score)
      }, '*');
    }
  };

  window.addEventListener('message', (e) => {
    if (!e.data) return;
    if (e.data.type === 'MICH_TOURNAMENTS_STATUS') {
      window.MichTournaments.cups = e.data.tournaments || [];
      console.log('🏆 Aktive Cups:', window.MichTournaments.cups);
      window.dispatchEvent(new CustomEvent('mich-tournaments-ready', {
        detail: window.MichTournaments.cups
      }));
    }
    if (e.data.type === 'MICH_TOURNAMENT_SCORE_SAVED') {
      console.log('✅ Score gespeichert:', e.data);
    }
  });

  // Beim Start alle Turniere für dieses Spiel laden
  window.MichTournaments.refresh();

  // Beispiel am Ende einer Runde / Cup-Match:
  // window.MichTournaments.submitScore('DEINE_TOURNAMENT_ID', 4200);
</script>`;
