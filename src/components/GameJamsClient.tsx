'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game } from '@/types/database';
import {
  GameJam,
  JamRatingInput,
  JamStatus,
  createGameJam,
  deleteGameJam,
  fetchGameJams,
  formatJamCountdown,
  getJamCountdownTarget,
  getJamLeaderboard,
  getJamStatus,
  getMyJamVotes,
  getSubmissionScores,
  hasJoinedJamLocally,
  removeSubmissionFromJam,
  submitGameToJam,
  toggleJoinGameJam,
  voteForJamSubmission,
} from '@/lib/gameJamsStore';
import { unlockAchievement } from '@/lib/achievementsStore';
import { isOfficialMichTeam } from '@/lib/officialAccounts';
import { normalizeExternalBuildUrl } from '@/lib/buildUrlHelper';
import {
  Calendar,
  Clock,
  ExternalLink,
  Flame,
  Gamepad2,
  Plus,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Users,
  Vote,
  X,
} from 'lucide-react';

const STATUS_META: Record<JamStatus, { label: string; badgeClass: string; dotClass: string }> = {
  live: {
    label: 'LIVE · Abgabe offen',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    dotClass: 'bg-emerald-400 animate-pulse',
  },
  voting: {
    label: 'VOTING AKTIV',
    badgeClass: 'bg-purple-500/20 text-purple-200 border-purple-400/45',
    dotClass: 'bg-purple-400 animate-pulse',
  },
  upcoming: {
    label: 'BALD',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    dotClass: 'bg-sky-400',
  },
  ended: {
    label: 'BEENDET',
    badgeClass: 'bg-zinc-500/20 text-zinc-300 border-zinc-400/30',
    dotClass: 'bg-zinc-400',
  },
};

const JAM_EMOJIS = ['🎪', '🕳️', '🎆', '🕹️', '👾', '🚀', '👻', '🔥', '💎', '🤖', '🌈', '⚔️'];
const JAM_COLORS = ['#ff7a18', '#a855f7', '#22d3ee', '#fa5c5c', '#10b981', '#facc15'];

type DetailTab = 'overview' | 'submissions' | 'ranking' | 'submit';

function StarRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-bold text-zinc-300">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className="p-0.5 cursor-pointer transition-transform hover:scale-125"
            aria-label={`${label}: ${n} Sterne`}
          >
            <Star
              className={`w-4 h-4 ${
                n <= value ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function GameJamsClient() {
  const supabase = createClient();
  const [jams, setJams] = useState<GameJam[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [statusFilter, setStatusFilter] = useState<'all' | JamStatus>('all');
  const [search, setSearch] = useState('');
  const [myVotes, setMyVotes] = useState<Record<string, JamRatingInput>>({});
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Detail modal
  const [activeJamId, setActiveJamId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('overview');
  const [votingSubId, setVotingSubId] = useState<string | null>(null);
  const [draftRating, setDraftRating] = useState<JamRatingInput>({ fun: 5, style: 5, creativity: 5 });

  // Submit form inside jam modal
  const [submitMode, setSubmitMode] = useState<'mich' | 'external'>('mich');
  const [selectedGameId, setSelectedGameId] = useState('');
  const [extTitle, setExtTitle] = useState('');
  const [extUrl, setExtUrl] = useState('');
  const [submitNote, setSubmitNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Create jam modal
  const [showCreate, setShowCreate] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cTheme, setCTheme] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cRules, setCRules] = useState(
    'Spiel muss im Browser oder als kostenloser Download spielbar sein.\nDas Jam-Thema sollte deutlich erkennbar sein.\nFair bewerten & Spaß haben!'
  );
  const [cEmoji, setCEmoji] = useState('🎪');
  const [cColor, setCColor] = useState('#a855f7');
  const [cTags, setCTags] = useState('HTML5, Indie, Community');
  const [cPrizeCoins, setCPrizeCoins] = useState(5000);
  const [cPrizeLabel, setCPrizeLabel] = useState('🏆 Jam-Sieger-Pokal');
  const [cStart, setCStart] = useState(() => new Date().toISOString().slice(0, 16));
  const [cSubEnd, setCSubEnd] = useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [cVoteEnd, setCVoteEnd] = useState(() =>
    new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [creating, setCreating] = useState(false);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    setMyVotes(getMyJamVotes());
    const onUpdate = () => {
      fetchGameJams(supabase).then((list) => setJams(list));
      setMyVotes(getMyJamVotes());
    };
    window.addEventListener('mich-jams-updated', onUpdate);

    async function load() {
      setLoading(true);
      try {
        const [{ data: authData }, { data: gamesData }, list] = await Promise.all([
          supabase.auth.getUser(),
          supabase.from('games').select('*').eq('is_published', true).order('title'),
          fetchGameJams(supabase),
        ]);
        setJams(list);
        if (Array.isArray(gamesData)) {
          setGames(gamesData as Game[]);
        }
        if (authData?.user) {
          setUserId(authData.user.id);
          const { data: prof } = await supabase
            .from('profiles')
            .select('username, display_name, is_admin')
            .eq('id', authData.user.id)
            .maybeSingle();
          const name =
            prof?.display_name ||
            prof?.username ||
            authData.user.user_metadata?.display_name ||
            authData.user.email?.split('@')[0] ||
            'Indie-Dev';
          setUserName(name);
          setIsAdmin(Boolean(prof?.is_admin || isOfficialMichTeam(prof?.username)));
        }
      } finally {
        setLoading(false);
      }
    }
    load();

    return () => window.removeEventListener('mich-jams-updated', onUpdate);
  }, []);

  const activeJam = useMemo(
    () => jams.find((j) => j.id === activeJamId) || null,
    [jams, activeJamId]
  );

  const featuredJam = useMemo(() => {
    return (
      jams.find((j) => getJamStatus(j, nowMs) === 'live') ||
      jams.find((j) => getJamStatus(j, nowMs) === 'voting') ||
      jams[0] ||
      null
    );
  }, [jams, nowMs]);

  const stats = useMemo(() => {
    const activeCount = jams.filter((j) => {
      const s = getJamStatus(j, nowMs);
      return s === 'live' || s === 'voting';
    }).length;
    const totalSubs = jams.reduce((acc, j) => acc + (j.submissions?.length || 0), 0);
    const totalPrize = jams.reduce((acc, j) => acc + (j.prizeCoins || 0), 0);
    const totalParticipants = jams.reduce((acc, j) => acc + (j.participantIds?.length || 0), 0);
    return { activeCount, totalSubs, totalPrize, totalParticipants };
  }, [jams, nowMs]);

  const filteredJams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jams.filter((jam) => {
      if (statusFilter !== 'all' && getJamStatus(jam, nowMs) !== statusFilter) return false;
      if (!q) return true;
      return (
        jam.title.toLowerCase().includes(q) ||
        jam.theme.toLowerCase().includes(q) ||
        jam.hostName.toLowerCase().includes(q) ||
        jam.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [jams, statusFilter, search, nowMs]);

  const openJam = (jamId: string, tab: DetailTab = 'overview') => {
    setActiveJamId(jamId);
    setDetailTab(tab);
    setVotingSubId(null);
  };

  const handleJoinToggle = async (jam: GameJam) => {
    const key = userId || 'local-guest';
    const { jams: updated, joined } = await toggleJoinGameJam(supabase, jam.id, key);
    setJams(updated);
    notify('ok', joined ? `Du machst jetzt bei „${jam.title}“ mit!` : `Teilnahme bei „${jam.title}“ entfernt.`);
  };

  const handleCreateJam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTitle.trim() || !cTheme.trim()) {
      notify('err', 'Bitte Titel und Jam-Motto ausfüllen.');
      return;
    }
    setCreating(true);
    try {
      const updated = await createGameJam(supabase, {
        title: cTitle,
        theme: cTheme,
        description: cDesc || `Offizieller Community Game Jam zum Motto „${cTheme}“.`,
        rulesText: cRules,
        hostName: userName || 'Community Host',
        hostId: userId,
        bannerEmoji: cEmoji,
        accentColor: cColor,
        tags: cTags.split(',').map((t) => t.trim()).filter(Boolean),
        startsAt: cStart,
        submissionEndsAt: cSubEnd,
        votingEndsAt: cVoteEnd,
        prizeCoins: cPrizeCoins,
        prizeLabel: cPrizeLabel,
      });
      setJams(updated);
      setShowCreate(false);
      setCTitle('');
      setCTheme('');
      setCDesc('');
      unlockAchievement('jam-host', {
        title: 'Jam-Veranstalter',
        description: 'Erstelle deinen ersten eigenen Game Jam auf mich.io!',
        icon: '🎪',
        rarity: 'silver',
        xp: 120,
      });
      notify('ok', 'Dein Game Jam ist jetzt live!');
    } finally {
      setCreating(false);
    }
  };

  const handleSubmitGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJam) return;

    if (submitMode === 'mich') {
      const game = games.find((g) => g.id === selectedGameId);
      if (!game) {
        notify('err', 'Bitte wähle eines der veröffentlichten Spiele aus.');
        return;
      }
      setSubmitting(true);
      try {
        const updated = await submitGameToJam(supabase, activeJam.id, {
          gameId: game.id,
          gameSlug: game.slug,
          gameTitle: game.title,
          coverUrl: game.cover_url,
          creatorId: userId,
          creatorName: userName || 'Indie-Dev',
          note: submitNote,
        });
        setJams(updated);
        setSelectedGameId('');
        setSubmitNote('');
        setDetailTab('submissions');
        unlockAchievement('jam-participant', {
          title: 'Jam-Entwickler',
          description: 'Reiche ein Spiel bei einem mich.io Game Jam ein!',
          icon: '🚀',
          rarity: 'gold',
          xp: 150,
        });
        notify('ok', `„${game.title}“ wurde beim Jam eingereicht!`);
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!extTitle.trim() || !extUrl.trim()) {
        notify('err', 'Bitte Spieltitel und Link (z. B. itch.io) eingeben.');
        return;
      }
      setSubmitting(true);
      try {
        const cleanUrl = normalizeExternalBuildUrl(extUrl);
        const updated = await submitGameToJam(supabase, activeJam.id, {
          gameTitle: extTitle.trim(),
          externalUrl: cleanUrl,
          creatorId: userId,
          creatorName: userName || 'Indie-Dev',
          note: submitNote,
        });
        setJams(updated);
        setExtTitle('');
        setExtUrl('');
        setSubmitNote('');
        setDetailTab('submissions');
        unlockAchievement('jam-participant', {
          title: 'Jam-Entwickler',
          description: 'Reiche ein Spiel bei einem mich.io Game Jam ein!',
          icon: '🚀',
          rarity: 'gold',
          xp: 150,
        });
        notify('ok', `„${extTitle.trim()}“ wurde beim Jam eingereicht!`);
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleCastVote = async (jamId: string, submissionId: string) => {
    const res = await voteForJamSubmission(supabase, jamId, submissionId, draftRating);
    setJams(res.jams);
    if (!res.ok) {
      notify('err', res.error || 'Bewertung konnte nicht gespeichert werden.');
      return;
    }
    setMyVotes(getMyJamVotes());
    setVotingSubId(null);
    unlockAchievement('jam-voter', {
      title: 'Jam-Juror',
      description: 'Bewerte einen Beitrag bei einem mich.io Game Jam!',
      icon: '🗳️',
      rarity: 'silver',
      xp: 80,
    });
    notify('ok', 'Deine Sterne-Bewertung wurde gezählt!');
  };

  return (
    <div className="min-h-screen bg-[#0c0d16] text-white pb-24">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[9999] px-5 py-3 rounded-2xl border text-xs font-black shadow-2xl animate-in fade-in slide-in-from-bottom-4 ${
            toast.type === 'ok'
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 backdrop-blur-xl'
              : 'bg-red-500/20 border-red-400/50 text-red-200 backdrop-blur-xl'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_20%_20%,rgba(168,85,247,0.28),transparent_45%),radial-gradient(circle_at_85%_15%,rgba(255,122,24,0.24),transparent_40%),#0e0f1c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/40 text-purple-200 text-[11px] font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>mich.io Festival · Wettbewerbe &amp; Voting</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
                🎪 mich.io <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-purple-400 bg-clip-text text-transparent">Game Jams</span>
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                Baue Spiele zu einem geheimen Motto gegen die Uhr, reiche dein HTML5-Spiel oder deinen itch.io-Link ein und lass die Community in 3 Kategorien abstimmen: <strong>Spaß, Style &amp; Kreativität</strong>!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-500 hover:brightness-110 text-white font-black text-sm flex items-center gap-2 shadow-xl shadow-purple-500/25 cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Eigenen Jam starten</span>
              </button>
              <Link
                href="/tournaments"
                className="px-4 py-3 rounded-2xl bg-white/[0.06] hover:bg-white/15 border border-white/15 text-zinc-200 font-bold text-sm flex items-center gap-2 transition-colors"
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Turniere</span>
              </Link>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: 'Aktive Jams', value: stats.activeCount, icon: Flame, color: 'text-emerald-300' },
              { label: 'Eingereichte Spiele', value: stats.totalSubs, icon: Gamepad2, color: 'text-sky-300' },
              { label: 'Teilnehmer', value: stats.totalParticipants, icon: Users, color: 'text-purple-300' },
              { label: 'Preispool gesamt', value: `${stats.totalPrize.toLocaleString('de-DE')} 🪙`, icon: Trophy, color: 'text-amber-300' },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-black/40 border border-white/10 p-4 backdrop-blur-md"
                >
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    <Icon className={`w-3.5 h-3.5 ${stat.color}`} />
                    <span>{stat.label}</span>
                  </div>
                  <div className={`text-xl sm:text-2xl font-black mt-1 ${stat.color}`}>
                    {stat.value}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Featured Live Spotlight */}
        {featuredJam && (() => {
          const st = getJamStatus(featuredJam, nowMs);
          const meta = STATUS_META[st];
          const cd = getJamCountdownTarget(featuredJam, nowMs);
          const isJoined =
            (userId ? featuredJam.participantIds?.includes(userId) : false) ||
            hasJoinedJamLocally(featuredJam.id);
          return (
            <div
              style={{
                borderColor: `${featuredJam.accentColor}66`,
                boxShadow: `0 20px 60px ${featuredJam.accentColor}20`,
              }}
              className="relative overflow-hidden rounded-3xl border-2 bg-gradient-to-br from-[#161326] via-[#10101e] to-[#0a0a14] p-6 sm:p-8"
            >
              <div
                aria-hidden="true"
                style={{ backgroundColor: featuredJam.accentColor }}
                className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-[120px] opacity-25"
              />
              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider ${meta.badgeClass}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                      <span>{meta.label}</span>
                    </span>
                    <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[10px] font-black uppercase tracking-wider">
                      {featuredJam.prizeLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-4xl">{featuredJam.bannerEmoji}</span>
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-black text-white">
                        {featuredJam.title}
                      </h2>
                      <p className="text-sm font-bold" style={{ color: featuredJam.accentColor }}>
                        Motto: „{featuredJam.theme}“
                      </p>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {featuredJam.description}
                  </p>
                </div>

                <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
                  <div className="rounded-2xl bg-black/55 border border-white/15 px-5 py-3 text-center min-w-[220px]">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center justify-center gap-1">
                      <Clock className="w-3 h-3 text-amber-300" />
                      <span>{cd.label}</span>
                    </div>
                    <div className="text-2xl font-mono font-black text-white mt-0.5 tabular-nums">
                      {st === 'ended'
                        ? new Date(featuredJam.votingEndsAt).toLocaleDateString('de-DE')
                        : formatJamCountdown(cd.targetMs, nowMs)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleJoinToggle(featuredJam)}
                      className={`px-4 py-2.5 rounded-xl font-black text-xs border cursor-pointer transition-all ${
                        isJoined
                          ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                          : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                      }`}
                    >
                      {isJoined ? '✓ Dabei' : '🤝 Mitmachen'} ({featuredJam.participantIds?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => openJam(featuredJam.id, st === 'voting' ? 'submissions' : st === 'live' ? 'submit' : 'overview')}
                      style={{ backgroundColor: featuredJam.accentColor }}
                      className="px-5 py-2.5 rounded-xl text-black font-black text-xs shadow-lg hover:brightness-110 cursor-pointer transition-all"
                    >
                      {st === 'voting'
                        ? '🗳️ Jetzt abstimmen'
                        : st === 'live'
                        ? '🚀 Spiel einreichen'
                        : 'Details öffnen'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Alle' },
                { id: 'live', label: '🟢 Live' },
                { id: 'voting', label: '🗳️ Voting' },
                { id: 'upcoming', label: '⏳ Bald' },
                { id: 'ended', label: '🏁 Beendet' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black border cursor-pointer transition-all ${
                  statusFilter === f.id
                    ? 'bg-white text-black border-white shadow'
                    : 'bg-white/[0.04] text-zinc-300 border-white/10 hover:bg-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Jam oder Motto suchen..."
              className="w-full bg-[#151624] border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-purple-400"
            />
          </div>
        </div>

        {/* Jams Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-3xl bg-white/[0.04] border border-white/10 animate-pulse" />
            ))}
          </div>
        ) : filteredJams.length === 0 ? (
          <div className="rounded-3xl bg-[#141523] border border-white/10 p-12 text-center space-y-3">
            <div className="text-4xl">🎪</div>
            <h3 className="text-lg font-black text-white">Keine Game Jams gefunden</h3>
            <p className="text-xs text-zinc-400">
              Ändere deinen Filter oder starte einfach selbst den nächsten Wettbewerb!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredJams.map((jam) => {
              const st = getJamStatus(jam, nowMs);
              const meta = STATUS_META[st];
              const cd = getJamCountdownTarget(jam, nowMs);
              const isJoined =
                (userId ? jam.participantIds?.includes(userId) : false) ||
                hasJoinedJamLocally(jam.id);
              const canDelete = isAdmin || (userId && jam.hostId && jam.hostId === userId);
              return (
                <article
                  key={jam.id}
                  style={{ borderColor: `${jam.accentColor}40` }}
                  className="group relative rounded-3xl bg-[#141523] border overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-1 hover:shadow-2xl"
                >
                  <div
                    style={{
                      background: `linear-gradient(135deg, ${jam.accentColor}30 0%, rgba(16,17,30,0.95) 65%)`,
                    }}
                    className="p-5 space-y-3 border-b border-white/10"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase ${meta.badgeClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                        <span>{meta.label}</span>
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={async () => {
                            const updated = await deleteGameJam(supabase, jam.id);
                            setJams(updated);
                            if (activeJamId === jam.id) setActiveJamId(null);
                            notify('ok', 'Game Jam wurde gelöscht.');
                          }}
                          title="Jam löschen"
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{jam.bannerEmoji}</span>
                      <div className="min-w-0">
                        <h3 className="text-base font-black text-white truncate">{jam.title}</h3>
                        <p className="text-xs font-bold truncate" style={{ color: jam.accentColor }}>
                          „{jam.theme}“
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-300 line-clamp-2">{jam.description}</p>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {jam.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-lg bg-white/[0.06] border border-white/10 text-[10px] font-bold text-zinc-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-black/40 border border-white/5 p-2">
                        <div className="text-[10px] text-zinc-400 font-bold">Spiele</div>
                        <div className="text-sm font-black text-white">{jam.submissions?.length || 0}</div>
                      </div>
                      <div className="rounded-xl bg-black/40 border border-white/5 p-2">
                        <div className="text-[10px] text-zinc-400 font-bold">Dabei</div>
                        <div className="text-sm font-black text-white">{jam.participantIds?.length || 0}</div>
                      </div>
                      <div className="rounded-xl bg-black/40 border border-white/5 p-2">
                        <div className="text-[10px] text-zinc-400 font-bold">Preis</div>
                        <div className="text-sm font-black text-amber-300">
                          {jam.prizeCoins >= 1000 ? `${Math.round(jam.prizeCoins / 1000)}K` : jam.prizeCoins} 🪙
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-zinc-300 flex items-center justify-between bg-black/35 rounded-xl px-3 py-2 border border-white/5">
                      <span className="text-zinc-400">{cd.label}:</span>
                      <span className="font-black text-white tabular-nums">
                        {st === 'ended'
                          ? new Date(jam.votingEndsAt).toLocaleDateString('de-DE')
                          : formatJamCountdown(cd.targetMs, nowMs)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openJam(jam.id, st === 'voting' ? 'submissions' : 'overview')}
                        style={{ backgroundColor: jam.accentColor }}
                        className="flex-1 py-2.5 rounded-xl text-black font-black text-xs hover:brightness-110 cursor-pointer transition-all"
                      >
                        {st === 'voting' ? '🗳️ Abstimmen' : st === 'live' ? 'Ansehen & Einreichen' : 'Jam öffnen'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleJoinToggle(jam)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                          isJoined
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                            : 'bg-white/[0.06] border-white/10 text-zinc-200 hover:bg-white/15'
                        }`}
                      >
                        {isJoined ? '✓' : '＋'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Jam Detail Modal */}
      {activeJam && (() => {
        const st = getJamStatus(activeJam, nowMs);
        const meta = STATUS_META[st];
        const leaderboard = getJamLeaderboard(activeJam);
        const cd = getJamCountdownTarget(activeJam, nowMs);

        return (
          <div
            onClick={() => setActiveJamId(null)}
            className="fixed inset-0 z-[9990] bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ borderColor: `${activeJam.accentColor}55` }}
              className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#111220] border-2 shadow-2xl"
            >
              {/* Modal Header */}
              <div
                style={{
                  background: `linear-gradient(135deg, ${activeJam.accentColor}35 0%, #111220 75%)`,
                }}
                className="p-6 border-b border-white/10 space-y-4 sticky top-0 z-10 backdrop-blur-xl"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-4xl">{activeJam.bannerEmoji}</span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase ${meta.badgeClass}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                          <span>{meta.label}</span>
                        </span>
                        <span className="text-[11px] text-zinc-400 font-bold">
                          Host: {activeJam.hostName}
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white truncate">
                        {activeJam.title}
                      </h2>
                      <p className="text-xs sm:text-sm font-bold" style={{ color: activeJam.accentColor }}>
                        Motto: „{activeJam.theme}“
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveJamId(null)}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'overview', label: 'Übersicht' },
                      { id: 'submissions', label: `Beiträge (${activeJam.submissions?.length || 0})` },
                      { id: 'ranking', label: 'Rangliste 🏆' },
                      { id: 'submit', label: '🚀 Einreichen' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDetailTab(t.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer transition-all ${
                        detailTab === t.id
                          ? 'bg-white text-black shadow'
                          : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">
                {detailTab === 'overview' && (
                  <div className="space-y-6">
                    <p className="text-sm text-zinc-200 leading-relaxed">{activeJam.description}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-zinc-400 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-sky-400" />
                          <span>Start</span>
                        </div>
                        <div className="text-sm font-black text-white">
                          {new Date(activeJam.startsAt).toLocaleString('de-DE')}
                        </div>
                      </div>
                      <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-zinc-400 flex items-center gap-1">
                          <Send className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Abgabe-Ende</span>
                        </div>
                        <div className="text-sm font-black text-white">
                          {new Date(activeJam.submissionEndsAt).toLocaleString('de-DE')}
                        </div>
                      </div>
                      <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-zinc-400 flex items-center gap-1">
                          <Vote className="w-3.5 h-3.5 text-purple-400" />
                          <span>Voting-Ende</span>
                        </div>
                        <div className="text-sm font-black text-white">
                          {new Date(activeJam.votingEndsAt).toLocaleString('de-DE')}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-amber-500/10 border border-amber-400/35 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                          Preis &amp; Belohnung
                        </div>
                        <div className="text-base font-black text-white mt-0.5">
                          {activeJam.prizeLabel}
                        </div>
                      </div>
                      <div className="text-xs font-mono font-bold text-amber-200 bg-black/40 px-3 py-1.5 rounded-xl border border-amber-400/25">
                        {cd.label}: {st === 'ended' ? 'Fertig' : formatJamCountdown(cd.targetMs, nowMs)}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-black/35 border border-white/10 p-5 space-y-3">
                      <h4 className="text-sm font-black text-white">Regeln</h4>
                      <ul className="space-y-2 text-xs text-zinc-300 list-disc pl-5">
                        {activeJam.rules.map((rule, idx) => (
                          <li key={idx}>{rule}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {detailTab === 'submissions' && (
                  <div className="space-y-4">
                    {(activeJam.submissions || []).length === 0 ? (
                      <div className="rounded-2xl bg-black/35 border border-white/10 p-10 text-center space-y-3">
                        <div className="text-3xl">🎮</div>
                        <p className="text-sm font-bold text-zinc-200">
                          Noch keine Einreichungen — sei der Erste!
                        </p>
                        <button
                          type="button"
                          onClick={() => setDetailTab('submit')}
                          className="px-4 py-2 rounded-xl bg-white text-black font-black text-xs cursor-pointer"
                        >
                          Spiel jetzt einreichen
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {activeJam.submissions.map((sub) => {
                          const scores = getSubmissionScores(sub);
                          const voteKey = `${activeJam.id}::${sub.id}`;
                          const alreadyVoted = Boolean(myVotes[voteKey]);
                          const isVotingThis = votingSubId === sub.id;
                          const canRemove = isAdmin || (userId && sub.creatorId === userId);
                          const playHref = sub.gameSlug ? `/games/${sub.gameSlug}` : sub.externalUrl || '#';
                          const isExternal = !sub.gameSlug && Boolean(sub.externalUrl);

                          return (
                            <div
                              key={sub.id}
                              className="rounded-2xl bg-[#18192a] border border-white/10 p-4 flex flex-col justify-between gap-4"
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <h4 className="text-base font-black text-white truncate">
                                      {sub.gameTitle}
                                    </h4>
                                    <p className="text-[11px] text-zinc-400">
                                      von <strong className="text-zinc-200">{sub.creatorName}</strong>
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[11px] font-black">
                                      <Star className="w-3 h-3 fill-amber-400" />
                                      {sub.votes?.count > 0 ? scores.overall.toFixed(1) : 'Neu'}
                                    </span>
                                    {canRemove && (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          const updated = await removeSubmissionFromJam(supabase, activeJam.id, sub.id);
                                          setJams(updated);
                                          notify('ok', 'Beitrag entfernt.');
                                        }}
                                        className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {sub.note && (
                                  <p className="text-xs text-zinc-300 leading-relaxed">{sub.note}</p>
                                )}

                                {sub.votes?.count > 0 && (
                                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-zinc-300">
                                    <div className="bg-black/35 rounded-lg px-2 py-1 text-center">
                                      🎮 {scores.fun.toFixed(1)}
                                    </div>
                                    <div className="bg-black/35 rounded-lg px-2 py-1 text-center">
                                      🎨 {scores.style.toFixed(1)}
                                    </div>
                                    <div className="bg-black/35 rounded-lg px-2 py-1 text-center">
                                      💡 {scores.creativity.toFixed(1)}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {isVotingThis ? (
                                <div className="rounded-xl bg-black/50 border border-purple-400/40 p-3 space-y-2.5">
                                  <StarRow
                                    label="🎮 Spaß"
                                    value={draftRating.fun}
                                    onChange={(fun) => setDraftRating((p) => ({ ...p, fun }))}
                                  />
                                  <StarRow
                                    label="🎨 Style"
                                    value={draftRating.style}
                                    onChange={(style) => setDraftRating((p) => ({ ...p, style }))}
                                  />
                                  <StarRow
                                    label="💡 Kreativität"
                                    value={draftRating.creativity}
                                    onChange={(creativity) => setDraftRating((p) => ({ ...p, creativity }))}
                                  />
                                  <div className="flex items-center gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => handleCastVote(activeJam.id, sub.id)}
                                      className="flex-1 py-2 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-black text-xs cursor-pointer"
                                    >
                                      Bewertung absenden
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setVotingSubId(null)}
                                      className="px-3 py-2 rounded-lg bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                                    >
                                      Abbruch
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  {isExternal ? (
                                    <a
                                      href={playHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black flex items-center justify-center gap-1.5"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                      <span>Spielen</span>
                                    </a>
                                  ) : (
                                    <Link
                                      href={playHref}
                                      className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black flex items-center justify-center gap-1.5"
                                    >
                                      <Gamepad2 className="w-3.5 h-3.5" />
                                      <span>Spielen</span>
                                    </Link>
                                  )}

                                  <button
                                    type="button"
                                    disabled={alreadyVoted || st === 'ended'}
                                    onClick={() => {
                                      setDraftRating({ fun: 5, style: 5, creativity: 5 });
                                      setVotingSubId(sub.id);
                                    }}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                                      alreadyVoted
                                        ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 cursor-default'
                                        : st === 'ended'
                                        ? 'bg-white/5 text-zinc-500 cursor-not-allowed'
                                        : 'bg-purple-500 hover:bg-purple-400 text-white cursor-pointer'
                                    }`}
                                  >
                                    {alreadyVoted ? '✓ Bewertet' : '🗳️ Bewerten'}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {detailTab === 'ranking' && (
                  <div className="space-y-3">
                    {leaderboard.length === 0 ? (
                      <p className="text-sm text-zinc-400 text-center py-8">
                        Noch keine Beiträge in der Rangliste.
                      </p>
                    ) : (
                      leaderboard.map((sub, idx) => {
                        const s = getSubmissionScores(sub);
                        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                        return (
                          <div
                            key={sub.id}
                            className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              idx === 0
                                ? 'bg-amber-500/15 border-amber-400/50'
                                : idx === 1
                                ? 'bg-zinc-400/10 border-zinc-300/35'
                                : idx === 2
                                ? 'bg-orange-500/10 border-orange-400/35'
                                : 'bg-black/35 border-white/10'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-2xl font-black w-10 text-center shrink-0">
                                {medal}
                              </span>
                              <div className="min-w-0">
                                <div className="text-sm font-black text-white truncate">
                                  {sub.gameTitle}
                                </div>
                                <div className="text-[11px] text-zinc-400">
                                  von {sub.creatorName} · {sub.votes?.count || 0} Bewertungen
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 sm:gap-3 text-xs font-bold shrink-0">
                              <span className="text-zinc-300">🎮 {s.fun.toFixed(1)}</span>
                              <span className="text-zinc-300">🎨 {s.style.toFixed(1)}</span>
                              <span className="text-zinc-300">💡 {s.creativity.toFixed(1)}</span>
                              <span className="px-3 py-1 rounded-full bg-amber-400 text-black font-black">
                                ★ {s.overall.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {detailTab === 'submit' && (
                  <form onSubmit={handleSubmitGame} className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSubmitMode('mich')}
                        className={`p-3 rounded-xl border text-xs font-black cursor-pointer ${
                          submitMode === 'mich'
                            ? 'bg-purple-500/20 border-purple-400 text-white'
                            : 'bg-black/30 border-white/10 text-zinc-400'
                        }`}
                      >
                        🎮 mich.io-Spiel wählen
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubmitMode('external')}
                        className={`p-3 rounded-xl border text-xs font-black cursor-pointer ${
                          submitMode === 'external'
                            ? 'bg-[#fa5c5c]/20 border-[#fa5c5c] text-white'
                            : 'bg-black/30 border-white/10 text-zinc-400'
                        }`}
                      >
                        🔗 itch.io / Externer Link
                      </button>
                    </div>

                    {submitMode === 'mich' ? (
                      <div>
                        <label className="block text-xs font-bold uppercase text-zinc-400 mb-1.5">
                          Spiel auswählen *
                        </label>
                        <select
                          value={selectedGameId}
                          onChange={(e) => setSelectedGameId(e.target.value)}
                          className="w-full bg-[#18192a] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                        >
                          <option value="">-- Spiel wählen --</option>
                          {games.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.title} ({g.genre})
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-bold uppercase text-zinc-400 mb-1.5">
                            Spieltitel *
                          </label>
                          <input
                            type="text"
                            value={extTitle}
                            onChange={(e) => setExtTitle(e.target.value)}
                            placeholder="z. B. Gravity Jump"
                            className="w-full bg-[#18192a] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase text-zinc-400 mb-1.5">
                            itch.io- oder Game-Link *
                          </label>
                          <input
                            type="text"
                            value={extUrl}
                            onChange={(e) => setExtUrl(e.target.value)}
                            placeholder="https://name.itch.io/gravity-jump"
                            className="w-full bg-[#18192a] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold uppercase text-zinc-400 mb-1.5">
                        Kurze Beschreibung / Pitch (optional)
                      </label>
                      <textarea
                        rows={3}
                        value={submitNote}
                        onChange={(e) => setSubmitNote(e.target.value)}
                        placeholder="Was macht dein Spiel besonders? Wie passt es zum Motto?"
                        className="w-full bg-[#18192a] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-black font-black text-sm hover:brightness-110 cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? 'Reiche ein...' : '🚀 Spiel beim Jam einreichen'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Create Jam Modal */}
      {showCreate && (
        <div
          onClick={() => setShowCreate(false)}
          className="fixed inset-0 z-[9990] bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-y-auto"
        >
          <form
            onSubmit={handleCreateJam}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#121322] border border-purple-400/40 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-xl font-black text-white">🎪 Neuen Game Jam erstellen</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                  Jam-Titel *
                </label>
                <input
                  type="text"
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="z. B. Weekend Horror Jam"
                  className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                  Motto / Thema *
                </label>
                <input
                  type="text"
                  required
                  value={cTheme}
                  onChange={(e) => setCTheme(e.target.value)}
                  placeholder="z. B. Kein Licht erlaubt"
                  className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                Beschreibung
              </label>
              <textarea
                rows={2}
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                placeholder="Worum geht es in deinem Jam?"
                className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                  Emoji
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {JAM_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setCEmoji(em)}
                      className={`w-9 h-9 rounded-xl border text-lg cursor-pointer ${
                        cEmoji === em ? 'bg-white/20 border-white' : 'bg-black/30 border-white/10'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                  Akzentfarbe
                </label>
                <div className="flex flex-wrap gap-2">
                  {JAM_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setCColor(col)}
                      style={{ backgroundColor: col }}
                      className={`w-9 h-9 rounded-xl cursor-pointer transition-transform ${
                        cColor === col ? 'ring-2 ring-white scale-110' : 'opacity-75'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                  Start
                </label>
                <input
                  type="datetime-local"
                  value={cStart}
                  onChange={(e) => setCStart(e.target.value)}
                  className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                  Abgabe-Ende
                </label>
                <input
                  type="datetime-local"
                  value={cSubEnd}
                  onChange={(e) => setCSubEnd(e.target.value)}
                  className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                  Voting-Ende
                </label>
                <input
                  type="datetime-local"
                  value={cVoteEnd}
                  onChange={(e) => setCVoteEnd(e.target.value)}
                  className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                  Preispool (MichCoins)
                </label>
                <input
                  type="number"
                  min={0}
                  value={cPrizeCoins}
                  onChange={(e) => setCPrizeCoins(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-amber-300 font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                  Preis-Label
                </label>
                <input
                  type="text"
                  value={cPrizeLabel}
                  onChange={(e) => setCPrizeLabel(e.target.value)}
                  className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                Tags (Kommagetrennt)
              </label>
              <input
                type="text"
                value={cTags}
                onChange={(e) => setCTags(e.target.value)}
                className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1">
                Regeln (eine Regel pro Zeile)
              </label>
              <textarea
                rows={3}
                value={cRules}
                onChange={(e) => setCRules(e.target.value)}
                className="w-full bg-[#191a2e] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2.5 rounded-xl bg-white/10 text-zinc-200 text-xs font-bold cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black text-xs cursor-pointer disabled:opacity-50"
              >
                {creating ? 'Erstelle...' : '🎪 Jam veröffentlichen'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
