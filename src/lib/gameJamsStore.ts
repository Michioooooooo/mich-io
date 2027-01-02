'use client';

export type JamStatus = 'upcoming' | 'live' | 'voting' | 'ended';

export interface JamVotes {
  fun: number;
  style: number;
  creativity: number;
  count: number;
}

export interface JamSubmission {
  id: string;
  gameId?: string | null;
  gameSlug?: string | null;
  gameTitle: string;
  coverUrl?: string | null;
  externalUrl?: string | null;
  creatorId?: string | null;
  creatorName: string;
  note?: string;
  submittedAt: string;
  votes: JamVotes;
}

export interface GameJam {
  id: string;
  title: string;
  theme: string;
  description: string;
  rules: string[];
  hostName: string;
  hostId?: string | null;
  bannerEmoji: string;
  accentColor: string;
  tags: string[];
  startsAt: string;
  submissionEndsAt: string;
  votingEndsAt: string;
  prizeCoins: number;
  prizeLabel: string;
  participantIds: string[];
  submissions: JamSubmission[];
  createdAt: string;
}

export interface JamRatingInput {
  fun: number;
  style: number;
  creativity: number;
}

const SETTINGS_KEY = 'game_jams_v1';
const LOCAL_KEY = 'mich_game_jams_cache_v1';
const MY_VOTES_KEY = 'mich_game_jams_my_votes_v1';
const MY_JOINED_KEY = 'mich_game_jams_joined_v1';

function buildDefaultJams(): GameJam[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  return [
    {
      id: 'jam-black-hole-1',
      title: 'mich.io Singularität Jam #1',
      theme: 'Schwerkraft, Raum & Chaos',
      description:
        'Baue in wenigen Tagen ein abgefahrenes Browser-Spiel rund um Schwarze Löcher, Gravitation, Zeitreisen oder kosmisches Chaos. HTML5-ZIP oder itch.io-Link — alles ist erlaubt!',
      rules: [
        'Das Spiel muss im Browser (HTML5 / itch.io Embed) oder als kostenloser Download spielbar sein.',
        'Das Thema „Schwerkraft, Raum & Chaos“ sollte deutlich erkennbar sein.',
        'Keine geklauten Assets ohne Erlaubnis — eigene Pixel-, 2D- oder 3D-Werke sind willkommen!',
        'Fair bleiben: Bewertet werden Spaß, Style und Kreativität.',
      ],
      hostName: 'Michiooffizial',
      bannerEmoji: '🕳️',
      accentColor: '#ff7a18',
      tags: ['Sci-Fi', 'HTML5', 'Physik', 'Offen für alle'],
      startsAt: new Date(now - 1 * day).toISOString(),
      submissionEndsAt: new Date(now + 6 * day).toISOString(),
      votingEndsAt: new Date(now + 10 * day).toISOString(),
      prizeCoins: 25000,
      prizeLabel: '🥇 Jam-Sieger-Pokal + 25.000 🪙',
      participantIds: ['seed-1', 'seed-2', 'seed-3', 'seed-4'],
      submissions: [
        {
          id: 'sub-silvester-2027',
          gameSlug: 'silvester-sky-show-2027',
          gameTitle: 'Silvester Sky-Show 2027',
          creatorName: 'Michiooffizial',
          note: 'Explosive Partikel-Physik über der Skyline — perfekte Lichtshow zum Start ins Jahr 2027!',
          submittedAt: new Date(now - 8 * 60 * 60 * 1000).toISOString(),
          votes: { fun: 19, style: 20, creativity: 18, count: 4 },
        },
      ],
      createdAt: new Date(now - 2 * day).toISOString(),
    },
    {
      id: 'jam-silvester-arcade',
      title: 'Neujahrs Arcade Jam 2027',
      theme: 'Feuerwerk & Highscore-Fieber',
      description:
        'Die Einreichungsphase ist abgeschlossen — jetzt entscheidet die Community! Spiele die Beiträge, vergib Sterne in 3 Kategorien und kür den ersten Arcade-Champion des Jahres.',
      rules: [
        'Jeder Spieler darf jeden Beitrag genau 1× in den Kategorien Spaß, Style & Kreativität bewerten.',
        'Nach Ablauf des Voting-Countdowns steht die finale Rangliste fest.',
      ],
      hostName: 'mich.io Team',
      bannerEmoji: '🎆',
      accentColor: '#a855f7',
      tags: ['Arcade', 'Community-Voting', 'Highscore'],
      startsAt: new Date(now - 10 * day).toISOString(),
      submissionEndsAt: new Date(now - 1 * day).toISOString(),
      votingEndsAt: new Date(now + 3 * day).toISOString(),
      prizeCoins: 15000,
      prizeLabel: '🏆 Arcade-Champion 2027 + 15.000 🪙',
      participantIds: ['seed-1', 'seed-2', 'seed-5'],
      submissions: [
        {
          id: 'sub-mineblock-jam',
          gameSlug: 'mineblock-infinite',
          gameTitle: 'Mineblock Infinite',
          creatorName: 'TimADMIN',
          note: 'Actionreiches 3D-Battle-Royale mit Nonstop-Updates und Custom-Maps.',
          submittedAt: new Date(now - 3 * day).toISOString(),
          votes: { fun: 24, style: 23, creativity: 22, count: 5 },
        },
        {
          id: 'sub-michbank-jam',
          gameSlug: 'michbank-tycoon',
          gameTitle: 'MichBank Tycoon',
          creatorName: 'Michiooffizial',
          note: '2D-Bank-Tycoon mit Rebirth-System, Tresor-Upgrades & Live-Events.',
          submittedAt: new Date(now - 4 * day).toISOString(),
          votes: { fun: 18, style: 19, creativity: 19, count: 4 },
        },
      ],
      createdAt: new Date(now - 12 * day).toISOString(),
    },
    {
      id: 'jam-one-button',
      title: 'Ein-Button Challenge #2',
      theme: 'Nur 1 Taste — maximale Suchtgefahr',
      description:
        'Wie gut kann ein Spiel sein, das man nur mit der Leertaste oder einem Mausklick steuert? Melde dich jetzt an, um beim Start direkt benachrichtigt zu werden!',
      rules: [
        'Das gesamte Gameplay darf nur über eine einzige Taste / einen Klick gesteuert werden.',
        'Ideal für Einsteiger, Mobile-Games und blitzschnelle Arcade-Ideen.',
        'Teams bis zu 3 Personen sind erlaubt.',
      ],
      hostName: 'mich.io Team',
      bannerEmoji: '🕹️',
      accentColor: '#22d3ee',
      tags: ['Casual', 'One-Button', 'Einsteigerfreundlich'],
      startsAt: new Date(now + 4 * day).toISOString(),
      submissionEndsAt: new Date(now + 11 * day).toISOString(),
      votingEndsAt: new Date(now + 15 * day).toISOString(),
      prizeCoins: 10000,
      prizeLabel: '⚡ One-Button-Meister + 10.000 🪙',
      participantIds: ['seed-2'],
      submissions: [],
      createdAt: new Date(now - 1 * day).toISOString(),
    },
  ];
}

export function getJamStatus(jam: GameJam, nowMs: number = Date.now()): JamStatus {
  const start = new Date(jam.startsAt).getTime();
  const subEnd = new Date(jam.submissionEndsAt).getTime();
  const voteEnd = new Date(jam.votingEndsAt).getTime();
  if (nowMs < start) return 'upcoming';
  if (nowMs < subEnd) return 'live';
  if (nowMs < voteEnd) return 'voting';
  return 'ended';
}

export function getJamCountdownTarget(jam: GameJam, nowMs: number = Date.now()): {
  label: string;
  targetMs: number;
} {
  const status = getJamStatus(jam, nowMs);
  if (status === 'upcoming') {
    return { label: 'Startet in', targetMs: new Date(jam.startsAt).getTime() };
  }
  if (status === 'live') {
    return { label: 'Abgabe endet in', targetMs: new Date(jam.submissionEndsAt).getTime() };
  }
  if (status === 'voting') {
    return { label: 'Voting endet in', targetMs: new Date(jam.votingEndsAt).getTime() };
  }
  return { label: 'Beendet am', targetMs: new Date(jam.votingEndsAt).getTime() };
}

export function formatJamCountdown(targetMs: number, nowMs: number = Date.now()): string {
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / (24 * 3600 * 1000));
  const hours = Math.floor((diff % (24 * 3600 * 1000)) / (3600 * 1000));
  const minutes = Math.floor((diff % (3600 * 1000)) / (60 * 1000));
  const seconds = Math.floor((diff % (60 * 1000)) / 1000);
  if (days > 0) {
    return `${days}T ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function getSubmissionScores(sub: JamSubmission): {
  fun: number;
  style: number;
  creativity: number;
  overall: number;
} {
  const count = sub.votes?.count || 0;
  if (count <= 0) return { fun: 0, style: 0, creativity: 0, overall: 0 };
  const fun = sub.votes.fun / count;
  const style = sub.votes.style / count;
  const creativity = sub.votes.creativity / count;
  const overall = (fun + style + creativity) / 3;
  return { fun, style, creativity, overall };
}

export function getJamLeaderboard(jam: GameJam): JamSubmission[] {
  return [...(jam.submissions || [])].sort((a, b) => {
    const scoreA = getSubmissionScores(a).overall;
    const scoreB = getSubmissionScores(b).overall;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return (b.votes?.count || 0) - (a.votes?.count || 0);
  });
}

export function getMyJamVotes(): Record<string, JamRatingInput> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(MY_VOTES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function hasJoinedJamLocally(jamId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(MY_JOINED_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    return list.includes(jamId);
  } catch {
    return false;
  }
}

function saveLocalJams(jams: GameJam[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(jams));
    window.dispatchEvent(new CustomEvent('mich-jams-updated'));
  } catch {}
}

function loadLocalJams(): GameJam[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

async function persistJams(supabase: any, jams: GameJam[]): Promise<void> {
  saveLocalJams(jams);
  try {
    await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: jams,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}
}

export async function fetchGameJams(supabase: any): Promise<GameJam[]> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    if (!error && Array.isArray(data?.value) && data.value.length > 0) {
      const list = data.value as GameJam[];
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
        } catch {}
      }
      return list;
    }
  } catch {}

  const local = loadLocalJams();
  if (local) return local;
  return buildDefaultJams();
}

export async function createGameJam(
  supabase: any,
  input: {
    title: string;
    theme: string;
    description: string;
    rulesText: string;
    hostName: string;
    hostId?: string | null;
    bannerEmoji: string;
    accentColor: string;
    tags: string[];
    startsAt: string;
    submissionEndsAt: string;
    votingEndsAt: string;
    prizeCoins: number;
    prizeLabel: string;
  }
): Promise<GameJam[]> {
  const current = await fetchGameJams(supabase);
  const rules = input.rulesText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const newJam: GameJam = {
    id: `jam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    theme: input.theme.trim(),
    description: input.description.trim(),
    rules:
      rules.length > 0
        ? rules
        : ['Spiel muss im Browser oder als kostenloser Download spielbar sein.', 'Fair bleiben & Spaß haben!'],
    hostName: input.hostName || 'Community Host',
    hostId: input.hostId || null,
    bannerEmoji: input.bannerEmoji || '🎪',
    accentColor: input.accentColor || '#a855f7',
    tags: input.tags.length > 0 ? input.tags : ['Community', 'Game Jam'],
    startsAt: new Date(input.startsAt).toISOString(),
    submissionEndsAt: new Date(input.submissionEndsAt).toISOString(),
    votingEndsAt: new Date(input.votingEndsAt).toISOString(),
    prizeCoins: Math.max(0, Math.round(Number(input.prizeCoins) || 0)),
    prizeLabel: input.prizeLabel.trim() || '🏆 Jam-Sieger-Pokal',
    participantIds: input.hostId ? [input.hostId] : [],
    submissions: [],
    createdAt: new Date().toISOString(),
  };

  const next = [newJam, ...current];
  await persistJams(supabase, next);
  return next;
}

export async function deleteGameJam(supabase: any, jamId: string): Promise<GameJam[]> {
  const current = await fetchGameJams(supabase);
  const next = current.filter((j) => j.id !== jamId);
  await persistJams(supabase, next);
  return next;
}

export async function toggleJoinGameJam(
  supabase: any,
  jamId: string,
  participantKey: string
): Promise<{ jams: GameJam[]; joined: boolean }> {
  const current = await fetchGameJams(supabase);
  let joinedNow = false;
  const next = current.map((jam) => {
    if (jam.id !== jamId) return jam;
    const set = new Set(jam.participantIds || []);
    if (set.has(participantKey)) {
      set.delete(participantKey);
      joinedNow = false;
    } else {
      set.add(participantKey);
      joinedNow = true;
    }
    return { ...jam, participantIds: Array.from(set) };
  });

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(MY_JOINED_KEY);
      const list = new Set<string>(raw ? JSON.parse(raw) : []);
      if (joinedNow) list.add(jamId);
      else list.delete(jamId);
      localStorage.setItem(MY_JOINED_KEY, JSON.stringify(Array.from(list)));
    } catch {}
  }

  await persistJams(supabase, next);
  return { jams: next, joined: joinedNow };
}

export async function submitGameToJam(
  supabase: any,
  jamId: string,
  input: {
    gameId?: string | null;
    gameSlug?: string | null;
    gameTitle: string;
    coverUrl?: string | null;
    externalUrl?: string | null;
    creatorId?: string | null;
    creatorName: string;
    note?: string;
  }
): Promise<GameJam[]> {
  const current = await fetchGameJams(supabase);
  const newSub: JamSubmission = {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    gameId: input.gameId || null,
    gameSlug: input.gameSlug || null,
    gameTitle: input.gameTitle.trim(),
    coverUrl: input.coverUrl || null,
    externalUrl: input.externalUrl?.trim() || null,
    creatorId: input.creatorId || null,
    creatorName: input.creatorName || 'Indie-Dev',
    note: input.note?.trim() || '',
    submittedAt: new Date().toISOString(),
    votes: { fun: 0, style: 0, creativity: 0, count: 0 },
  };

  const next = current.map((jam) => {
    if (jam.id !== jamId) return jam;
    const pSet = new Set(jam.participantIds || []);
    if (input.creatorId) pSet.add(input.creatorId);
    return {
      ...jam,
      participantIds: Array.from(pSet),
      submissions: [newSub, ...(jam.submissions || [])],
    };
  });

  await persistJams(supabase, next);
  return next;
}

export async function removeSubmissionFromJam(
  supabase: any,
  jamId: string,
  submissionId: string
): Promise<GameJam[]> {
  const current = await fetchGameJams(supabase);
  const next = current.map((jam) => {
    if (jam.id !== jamId) return jam;
    return {
      ...jam,
      submissions: (jam.submissions || []).filter((s) => s.id !== submissionId),
    };
  });
  await persistJams(supabase, next);
  return next;
}

export async function voteForJamSubmission(
  supabase: any,
  jamId: string,
  submissionId: string,
  rating: JamRatingInput
): Promise<{ ok: boolean; jams: GameJam[]; error?: string }> {
  const voteKey = `${jamId}::${submissionId}`;
  const myVotes = getMyJamVotes();
  if (myVotes[voteKey]) {
    const cur = await fetchGameJams(supabase);
    return { ok: false, jams: cur, error: 'Du hast diesen Beitrag bereits bewertet!' };
  }

  const fun = Math.max(1, Math.min(5, Math.round(rating.fun)));
  const style = Math.max(1, Math.min(5, Math.round(rating.style)));
  const creativity = Math.max(1, Math.min(5, Math.round(rating.creativity)));

  const current = await fetchGameJams(supabase);
  const next = current.map((jam) => {
    if (jam.id !== jamId) return jam;
    return {
      ...jam,
      submissions: (jam.submissions || []).map((sub) => {
        if (sub.id !== submissionId) return sub;
        return {
          ...sub,
          votes: {
            fun: (sub.votes?.fun || 0) + fun,
            style: (sub.votes?.style || 0) + style,
            creativity: (sub.votes?.creativity || 0) + creativity,
            count: (sub.votes?.count || 0) + 1,
          },
        };
      }),
    };
  });

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(
        MY_VOTES_KEY,
        JSON.stringify({ ...myVotes, [voteKey]: { fun, style, creativity } })
      );
    } catch {}
  }

  await persistJams(supabase, next);
  return { ok: true, jams: next };
}
