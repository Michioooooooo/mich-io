'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game } from '@/types/database';
import {
  REWARD_TYPE_META,
  TOURNAMENT_SDK_SNIPPET,
  TournamentItem,
  TournamentRewardType,
  createTournament,
  deleteTournament,
  fetchTournaments,
  getTournamentStatus,
  submitTournamentScore,
} from '@/lib/tournamentsStore';
import {
  Code2,
  Copy,
  Check,
  Gamepad2,
  Plus,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';

export default function TournamentsPage() {
  const supabase = createClient();
  const [items, setItems] = useState<TournamentItem[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming' | 'ended'>('all');
  const [search, setSearch] = useState('');

  // UI
  const [showSdk, setShowSdk] = useState(false);
  const [copiedSdk, setCopiedSdk] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [activeCup, setActiveCup] = useState<TournamentItem | null>(null);
  const [scoreInput, setScoreInput] = useState('');
  const [proofInput, setProofInput] = useState('');
  const [submittingScore, setSubmittingScore] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Create form
  const [fTitle, setFTitle] = useState('');
  const [fGameSlug, setFGameSlug] = useState('mineblock');
  const [fRewardType, setFRewardType] = useState<TournamentRewardType>('mixed');
  const [fPrizeCoins, setFPrizeCoins] = useState(0);
  const [fRewardText, setFRewardText] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [fStartsAt, setFStartsAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [fEndsAt, setFEndsAt] = useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [creating, setCreating] = useState(false);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const syncLocal = () => {
      fetchTournaments(supabase).then((list) => {
        setItems(list);
        setActiveCup((prev) => (prev ? list.find((x) => x.id === prev.id) || null : null));
      });
    };
    window.addEventListener('mich-tournaments-updated', syncLocal);

    async function load() {
      setLoading(true);
      try {
        const [{ data: authData }, { data: gamesData }, list] = await Promise.all([
          supabase.auth.getUser(),
          supabase.from('games').select('*').eq('is_published', true).order('title'),
          fetchTournaments(supabase),
        ]);
        setItems(list);
        if (Array.isArray(gamesData)) setGames(gamesData as Game[]);
        if (authData?.user) {
          setUserId(authData.user.id);
          setUserName(
            authData.user.user_metadata?.display_name ||
              authData.user.email?.split('@')[0] ||
              'Spieler'
          );
        }
      } finally {
        setLoading(false);
      }
    }
    load();

    return () => {
      window.removeEventListener('mich-tournaments-updated', syncLocal);
    };
  }, []);

  const gameOptions = useMemo(() => {
    const map = new Map<string, string>();
    map.set('mineblock', 'Mineblock');
    games.forEach((g) => map.set(g.slug, g.title));
    return Array.from(map.entries());
  }, [games]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((t) => {
      if (statusFilter !== 'all' && getTournamentStatus(t) !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.gameTitle.toLowerCase().includes(q) ||
        t.creatorName.toLowerCase().includes(q) ||
        t.rewardText.toLowerCase().includes(q)
      );
    });
  }, [items, statusFilter, search]);

  const handleCreate = async () => {
    if (!fTitle.trim() || !fDesc.trim()) {
      notify('err', 'Bitte Titel und Beschreibung angeben.');
      return;
    }
    setCreating(true);
    try {
      const matched = gameOptions.find(([s]) => s === fGameSlug);
      const { item, savedToSupabase } = await createTournament(supabase, {
        title: fTitle.trim(),
        gameSlug: fGameSlug,
        gameTitle: matched?.[1] || fGameSlug,
        creatorId: userId || undefined,
        creatorName: userName || 'Creator',
        description: fDesc.trim(),
        rewardType: fRewardType,
        prizePoolCoins: Math.max(0, Number(fPrizeCoins) || 0),
        rewardText: fRewardText.trim() || REWARD_TYPE_META[fRewardType].label,
        startsAt: new Date(fStartsAt).toISOString(),
        endsAt: new Date(fEndsAt).toISOString(),
      });
      setItems((prev) => [item, ...prev]);
      setShowCreate(false);
      setFTitle('');
      setFDesc('');
      setFPrizeCoins(0);
      setFRewardText('');
      notify(
        'ok',
        savedToSupabase ? '🏆 Turnier erstellt!' : '⚠️ Lokal gespeichert (Supabase offline).'
      );
    } finally {
      setCreating(false);
    }
  };

  const handleSubmitScore = async () => {
    if (!activeCup) return;
    if (!scoreInput.trim() || isNaN(Number(scoreInput))) {
      notify('err', 'Bitte eine gültige Zahl als Score eingeben.');
      return;
    }
    setSubmittingScore(true);
    try {
      const res = await submitTournamentScore(
        supabase,
        activeCup.id,
        userId || `guest_${userName || 'anon'}`,
        userName || 'Gast-Spieler',
        Number(scoreInput),
        proofInput.trim() || undefined
      );
      setItems(res.items);
      const updated = res.items.find((x) => x.id === activeCup.id) || null;
      setActiveCup(updated);
      setScoreInput('');
      setProofInput('');
      notify(
        'ok',
        res.isNewBest
          ? '🔥 Neuer persönlicher Bestwert eingetragen!'
          : 'Dein bisheriger Bestwert ist bereits höher.'
      );
    } finally {
      setSubmittingScore(false);
    }
  };

  const handleDelete = async (id: string) => {
    const next = await deleteTournament(supabase, id);
    setItems(next);
    setActiveCup(null);
    notify('ok', 'Turnier gelöscht.');
  };

  return (
    <div className="min-h-screen text-[#c7d5e0] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 border text-sm font-bold shadow-2xl ${
              toast.type === 'ok'
                ? 'bg-[#16202d] text-[#beee11] border-[#a4d007]'
                : 'bg-[#16202d] text-rose-300 border-rose-400'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Header */}
        <header className="bg-gradient-to-r from-[#16202d] via-[#1b2838] to-[#2a475e] border border-[#2a475e] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xl">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#66c0f4]">
              <Trophy className="w-4 h-4" />
              <span>mich.io Cups &amp; Highscore-Turniere</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white">
              Turniere, Cups &amp; Preispools
            </h1>
            <p className="text-sm text-[#c7d5e0]/85 max-w-2xl">
              Starte echte In-Game-Cups für XP, Cosmetics oder MichCoins-Preispools – mit direkter
              JavaScript-Anbindung für HTML5-Spiele (z. B. Mineblock Cups).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSdk((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold uppercase bg-[#101822] text-[#66c0f4] border border-[#2a475e] hover:border-[#66c0f4] cursor-pointer"
            >
              <Code2 className="w-4 h-4" />
              <span>JS-SDK</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#5c7e10] text-white text-xs font-black uppercase cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Turnier erstellen</span>
            </button>
          </div>
        </header>

        {/* SDK Panel */}
        {showSdk && (
          <section className="bg-[#16202d] border border-[#66c0f4]/50 p-5 space-y-3 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black uppercase text-[#66c0f4] flex items-center gap-2">
                  <Code2 className="w-4 h-4" />
                  <span>⚡ MichTournaments In-Game JavaScript SDK</span>
                </h2>
                <p className="text-xs text-[#8f98a0] mt-0.5">
                  Sende Cup-Scores direkt aus deinem Spiel (z. B. für XP- &amp; Cosmetic-Cups) in
                  das globale mich.io-Leaderboard!
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(TOURNAMENT_SDK_SNIPPET);
                  setCopiedSdk(true);
                  setTimeout(() => setCopiedSdk(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#5c7e10] text-white text-xs font-bold uppercase cursor-pointer"
              >
                {copiedSdk ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSdk ? 'Kopiert!' : 'Code kopieren'}</span>
              </button>
            </div>
            <pre className="bg-[#0f1722] border border-[#2a475e] p-3.5 text-[11px] font-mono text-[#c7d5e0] overflow-x-auto leading-relaxed">
              {TOURNAMENT_SDK_SNIPPET}
            </pre>
          </section>
        )}

        {/* Filter Bar */}
        <div className="bg-[#16202d] border border-[#2a475e] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Alle'],
                ['live', '🟢 Live'],
                ['upcoming', '🕒 Bald'],
                ['ended', '🏁 Beendet'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setStatusFilter(k)}
                className={`px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                  statusFilter === k
                    ? 'bg-[#2a475e] text-white border-[#66c0f4]'
                    : 'bg-[#101822] text-[#8f98a0] border-[#2a475e] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#8f98a0] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Turnier oder Spiel suchen..."
              className="w-full pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Empty / Grid */}
        {loading ? (
          <div className="text-center py-16 text-sm text-[#8f98a0]">Lade Turniere...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#16202d] border border-[#2a475e] p-12 text-center space-y-3">
            <Trophy className="w-10 h-10 text-[#66c0f4] mx-auto" />
            <div className="text-white font-bold">Aktuell keine Turniere eingetragen</div>
            <p className="text-xs text-[#8f98a0] max-w-md mx-auto">
              Erstelle jetzt das erste echte Turnier oder deinen ersten In-Game-Cup (z. B. für XP,
              Cosmetics oder MichCoins).
            </p>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5c7e10] text-white text-xs font-bold uppercase cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Erstes Turnier starten</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((t) => {
              const status = getTournamentStatus(t);
              const rMeta = REWARD_TYPE_META[t.rewardType] || REWARD_TYPE_META.mixed;
              return (
                <article
                  key={t.id}
                  className="bg-[#16202d] border border-[#2a475e] hover:border-[#66c0f4] p-5 flex flex-col gap-3 shadow-lg"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 uppercase border ${
                        status === 'live'
                          ? 'bg-[#5c7e10]/30 text-[#beee11] border-[#a4d007]'
                          : status === 'upcoming'
                          ? 'bg-[#66c0f4]/20 text-[#66c0f4] border-[#66c0f4]/50'
                          : 'bg-[#0f1722] text-[#8f98a0] border-[#2a475e]'
                      }`}
                    >
                      {status === 'live' ? '● LIVE' : status === 'upcoming' ? 'BALD' : 'BEENDET'}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 border ${rMeta.badgeClass}`}>
                      {rMeta.icon} {rMeta.label}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-base font-black text-white">{t.title}</h2>
                    <div className="text-xs text-[#8f98a0] flex items-center gap-2 mt-0.5">
                      <Link href={`/games/${t.gameSlug}`} className="text-[#66c0f4] hover:underline">
                        {t.gameTitle}
                      </Link>
                      <span>· von {t.creatorName}</span>
                    </div>
                  </div>

                  <p className="text-xs text-[#c7d5e0]/85 line-clamp-2 flex-1">{t.description}</p>

                  <div className="bg-[#0f1722] border border-[#2a475e] p-2.5 text-xs space-y-1">
                    <div className="text-[10px] font-bold uppercase text-[#8f98a0]">Belohnung</div>
                    <div className="font-bold text-[#beee11]">
                      {t.prizePoolCoins > 0 ? `🪙 ${t.prizePoolCoins.toLocaleString('de-DE')} · ` : ''}
                      {t.rewardText}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#8f98a0]">
                    <span>{t.entries.length} Teilnehmer</span>
                    <span>Bis {new Date(t.endsAt).toLocaleDateString('de-DE')}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveCup(t)}
                    className="w-full py-2 bg-[#2a475e] text-white text-xs font-black uppercase cursor-pointer"
                  >
                    Leaderboard &amp; Details
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* DETAIL MODAL */}
      {activeCup && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16202d] border border-[#66c0f4]/50 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0f1722] border-b border-[#2a475e]">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-[#66c0f4]">
                  {activeCup.gameTitle} · von {activeCup.creatorName}
                </div>
                <h2 className="text-lg font-black text-white truncate">{activeCup.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveCup(null)}
                className="text-[#8f98a0] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-[#dbe4ed] whitespace-pre-wrap">{activeCup.description}</p>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(activeCup.id);
                    notify('ok', `Cup-ID kopiert: ${activeCup.id}`);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0f1722] border border-[#2a475e] font-mono text-[#66c0f4] cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>ID: {activeCup.id}</span>
                </button>
                <Link
                  href={`/games/${activeCup.gameSlug}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2a475e] text-white font-bold"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Spiel starten</span>
                </Link>
                {userId && activeCup.creatorId === userId && (
                  <button
                    type="button"
                    onClick={() => handleDelete(activeCup.id)}
                    className="ml-auto p-1.5 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    title="Turnier löschen"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Submit Score */}
              <div className="bg-[#0f1722] border border-[#2a475e] p-3.5 space-y-2">
                <div className="text-[10px] font-bold uppercase text-[#66c0f4]">
                  Score einreichen (oder automatisch per JS-SDK im Spiel)
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="number"
                    value={scoreInput}
                    onChange={(e) => setScoreInput(e.target.value)}
                    placeholder="Score (z. B. 4200)"
                    className="w-full sm:w-40 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={proofInput}
                    onChange={(e) => setProofInput(e.target.value)}
                    placeholder="Beweis / Notiz (optional)"
                    className="flex-1 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={submittingScore}
                    onClick={handleSubmitScore}
                    className="px-4 py-1.5 bg-[#5c7e10] text-white text-xs font-black uppercase cursor-pointer disabled:opacity-50"
                  >
                    Eintragen
                  </button>
                </div>
              </div>

              {/* Leaderboard */}
              <div className="space-y-2">
                <div className="text-xs font-black uppercase text-white">
                  Leaderboard ({activeCup.entries.length})
                </div>
                {activeCup.entries.length === 0 ? (
                  <div className="text-xs text-[#8f98a0] py-4 text-center bg-[#0f1722] border border-[#2a475e]">
                    Noch keine Scores eingetragen – sei der Erste!
                  </div>
                ) : (
                  <div className="space-y-1">
                    {activeCup.entries.map((e, idx) => (
                      <div
                        key={e.userId + idx}
                        className="flex items-center justify-between gap-3 px-3 py-2 bg-[#0f1722] border border-[#2a475e] text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono font-black text-[#66c0f4] w-6">
                            #{idx + 1}
                          </span>
                          <span className="font-bold text-white truncate">{e.username}</span>
                        </div>
                        <span className="font-mono font-black text-[#beee11]">
                          {e.score.toLocaleString('de-DE')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE MODAL */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16202d] border border-[#66c0f4]/50 w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2a475e] pb-3">
              <h2 className="text-lg font-black text-white">🏆 Neues Turnier / Cup erstellen</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-[#8f98a0] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Cup- / Turnier-Titel
                </label>
                <input
                  type="text"
                  value={fTitle}
                  onChange={(e) => setFTitle(e.target.value)}
                  placeholder="z. B. Mineblock Winter Cup #1"
                  className="w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Spiel
                </label>
                <select
                  value={fGameSlug}
                  onChange={(e) => setFGameSlug(e.target.value)}
                  className="w-full px-3 py-2 text-sm"
                >
                  {gameOptions.map(([slug, title]) => (
                    <option key={slug} value={slug}>
                      {title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Belohnungs-Typ
                </label>
                <select
                  value={fRewardType}
                  onChange={(e) => setFRewardType(e.target.value as TournamentRewardType)}
                  className="w-full px-3 py-2 text-sm"
                >
                  <option value="mixed">🏆 Coins + XP + Cosmetic</option>
                  <option value="xp">⚡ XP-Cup</option>
                  <option value="cosmetic">🎭 Cosmetics</option>
                  <option value="coins">🪙 MichCoins</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Preispool (MichCoins, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={fPrizeCoins}
                  onChange={(e) => setFPrizeCoins(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  XP / Cosmetic Belohnung
                </label>
                <input
                  type="text"
                  value={fRewardText}
                  onChange={(e) => setFRewardText(e.target.value)}
                  placeholder="z. B. 5.000 XP + Cup-Skin"
                  className="w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Start
                </label>
                <input
                  type="datetime-local"
                  value={fStartsAt}
                  onChange={(e) => setFStartsAt(e.target.value)}
                  className="w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Ende
                </label>
                <input
                  type="datetime-local"
                  value={fEndsAt}
                  onChange={(e) => setFEndsAt(e.target.value)}
                  className="w-full px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Regeln &amp; Beschreibung
                </label>
                <textarea
                  rows={3}
                  value={fDesc}
                  onChange={(e) => setFDesc(e.target.value)}
                  placeholder="Wie gewinnt man? Was gibt es für Top-Platzierungen?"
                  className="w-full px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#2a475e]">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 bg-[#101822] border border-[#2a475e] text-xs font-bold text-[#c7d5e0] cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={handleCreate}
                className="px-5 py-2 bg-[#5c7e10] text-white text-xs font-black uppercase cursor-pointer disabled:opacity-50"
              >
                {creating ? 'Erstelle...' : 'Turnier starten'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
