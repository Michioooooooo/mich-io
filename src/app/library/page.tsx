'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game } from '@/types/database';
import { getPurchasedGameIds } from '@/lib/gamePurchasesStore';
import { getCoinsBalance } from '@/lib/coinsStore';
import {
  DLC_TYPE_LABELS,
  DLC_STATUS_LABELS,
  GameDlc,
  fetchGameDlcs,
  getOwnedDlcIds,
  buyDlcWithCoins,
} from '@/lib/dlcStore';
import { isPremiumUser } from '@/lib/premiumStore';
import {
  LibraryState,
  addGameToLibrary,
  createCollection,
  deleteCollection,
  formatPlaytime,
  getLibraryState,
  recordLibraryPlay,
  removeGameFromLibrary,
  toggleDlcEnabledInLibrary,
  toggleFavoriteGame,
  toggleGameInCollection,
} from '@/lib/libraryStore';
import {
  PatchNote,
  fetchAllPatchNotesMap,
  getSeenPatchTimestamps,
  hasUnseenPatchUpdate,
} from '@/lib/patchNotesStore';
import ScrambleText from '@/components/ScrambleText';
import {
  Play,
  Star,
  FolderPlus,
  Search,
  Download,
  Trash2,
  Plus,
  Check,
  Clock,
  Gamepad2,
  Sparkles,
  PackagePlus,
  Coins,
} from 'lucide-react';

type FilterMode = 'all' | 'favorites' | 'dlcs' | 'catalog';

export default function LibraryPage() {
  const supabase = createClient();
  const [allGames, setAllGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasedIds, setPurchasedIds] = useState<string[]>([]);
  const [ownedDlcIds, setOwnedDlcIds] = useState<string[]>([]);
  const [coins, setCoins] = useState(0);
  const [lib, setLib] = useState<LibraryState>(() => getLibraryState());
  const [dlcsByGame, setDlcsByGame] = useState<Record<string, GameDlc[]>>({});
  const [patchNotesByGame, setPatchNotesByGame] = useState<Record<string, PatchNote[]>>({});
  const [seenPatches, setSeenPatches] = useState<Record<string, string>>({});

  // UI state
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [newColName, setNewColName] = useState('');
  const [showNewColInput, setShowNewColInput] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const syncLocal = () => {
    setLib(getLibraryState());
    setPurchasedIds(getPurchasedGameIds());
    setOwnedDlcIds(getOwnedDlcIds());
    setCoins(getCoinsBalance());
    setSeenPatches(getSeenPatchTimestamps());
  };

  useEffect(() => {
    syncLocal();
    const onLib = () => setLib(getLibraryState());
    const onCoins = () => setCoins(getCoinsBalance());
    const onPurchase = () => setPurchasedIds(getPurchasedGameIds());
    const onDlc = () => setOwnedDlcIds(getOwnedDlcIds());
    const onPatchSeen = () => setSeenPatches(getSeenPatchTimestamps());
    window.addEventListener('mich-library-updated', onLib);
    window.addEventListener('mich-coins-updated', onCoins);
    window.addEventListener('mich-game-purchased', onPurchase);
    window.addEventListener('mich-dlc-updated', onDlc);
    window.addEventListener('mich-patch-notes-seen', onPatchSeen);

    async function load() {
      setLoading(true);
      try {
        const { data } = await supabase
          .from('games')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false });
        const list = (data as Game[]) || [];
        setAllGames(list);

        // Fetch DLCs for all games in parallel
        const entries = await Promise.all(
          list.map(async (g) => {
            try {
              const dlcs = await fetchGameDlcs(supabase, g.id);
              return [g.id, dlcs] as const;
            } catch {
              return [g.id, []] as const;
            }
          })
        );
        const map: Record<string, GameDlc[]> = {};
        entries.forEach(([id, dlcs]) => {
          map[id] = dlcs;
        });
        setDlcsByGame(map);

        const pMap = await fetchAllPatchNotesMap(supabase);
        setPatchNotesByGame(pMap);

        if (list.length > 0 && !selectedGameId) {
          setSelectedGameId(list[0].id);
        }
      } finally {
        setLoading(false);
      }
    }
    load();

    return () => {
      window.removeEventListener('mich-library-updated', onLib);
      window.removeEventListener('mich-coins-updated', onCoins);
      window.removeEventListener('mich-game-purchased', onPurchase);
      window.removeEventListener('mich-dlc-updated', onDlc);
      window.removeEventListener('mich-patch-notes-seen', onPatchSeen);
    };
  }, []);

  // Games in the user's library = purchased OR manually added OR played
  const libraryGameIds = useMemo(() => {
    const set = new Set<string>([
      ...purchasedIds,
      ...lib.addedGameIds,
      ...Object.keys(lib.playtimeSeconds),
    ]);
    return set;
  }, [purchasedIds, lib.addedGameIds, lib.playtimeSeconds]);

  const libraryGames = useMemo(
    () => allGames.filter((g) => libraryGameIds.has(g.id)),
    [allGames, libraryGameIds]
  );

  // If user has no library games yet, smoothly show catalog games so the page never looks empty
  const sourceList = useMemo(() => {
    if (filterMode === 'catalog') return allGames;
    let base = libraryGames.length > 0 ? libraryGames : allGames;
    if (activeCollectionId) {
      const col = lib.collections.find((c) => c.id === activeCollectionId);
      base = col ? allGames.filter((g) => col.gameIds.includes(g.id)) : [];
    } else if (filterMode === 'favorites') {
      base = base.filter((g) => lib.favoriteGameIds.includes(g.id));
    } else if (filterMode === 'dlcs') {
      base = base.filter((g) => (dlcsByGame[g.id] || []).length > 0);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          (g.genre || '').toLowerCase().includes(q)
      );
    }
    return base;
  }, [allGames, libraryGames, filterMode, activeCollectionId, lib, dlcsByGame, search]);

  const selectedGame =
    allGames.find((g) => g.id === selectedGameId) || sourceList[0] || allGames[0] || null;
  const selectedDlcs = selectedGame ? dlcsByGame[selectedGame.id] || [] : [];
  const isInLibrary = selectedGame ? libraryGameIds.has(selectedGame.id) : false;
  const isFav = selectedGame ? lib.favoriteGameIds.includes(selectedGame.id) : false;

  const handleCreateCol = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    setLib(createCollection(newColName));
    setNewColName('');
    setShowNewColInput(false);
    showToast('success', `📁 Ordner "${newColName.trim()}" erstellt!`);
  };

  const handleBuyDlc = (dlc: GameDlc) => {
    const res = buyDlcWithCoins(dlc, isPremiumUser());
    if (res.success) {
      setOwnedDlcIds(getOwnedDlcIds());
      setCoins(getCoinsBalance());
      showToast('success', `${dlc.icon} "${dlc.title}" freigeschaltet & aktiviert!`);
    } else {
      showToast('error', res.error || 'Nicht genug MichCoins!');
    }
  };

  return (
    <div className="min-h-screen bg-[#0c1018] bg-[radial-gradient(rgba(56,189,248,0.08)_1px,transparent_1px)] [background-size:24px_24px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 space-y-5">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-5 py-3 border-2 font-black text-xs sm:text-sm shadow-[5px_5px_0_0_#000] ${
              toast.type === 'success'
                ? 'bg-emerald-400 text-black border-black'
                : 'bg-red-600 text-white border-white'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Top Steam-Style Arcade Header */}
        <div className="bg-[#111827] border-[3px] border-white shadow-[8px_8px_0_0_#38bdf8] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-sky-400">
              // MICH.IO STEAM-STYLE LIBRARY
            </div>
            <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white">
              <ScrambleText text="BIBLIOTHEK" /> <span className="text-[#38bdf8]">&amp; DLCs</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <div className="px-3.5 py-2 bg-black border-2 border-sky-400/50 text-sky-200 font-black">
              📚 {libraryGames.length} IN BIBLIOTHEK
            </div>
            <div className="px-3.5 py-2 bg-black border-2 border-amber-400/60 text-amber-300 font-black">
              🪙 {coins.toLocaleString('de-DE')}
            </div>
            <Link
              href="/shop"
              className="px-3.5 py-2 bg-[#facc15] hover:bg-amber-300 text-black font-black uppercase border-2 border-black"
            >
              Shop →
            </Link>
          </div>
        </div>

        {/* Main Split-View: Left Games Sidebar + Right Detail Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] gap-5 items-start">
          {/* LEFT SIDEBAR */}
          <aside className="bg-[#111827] border-[3px] border-white/25 shadow-[6px_6px_0_0_#000] p-4 space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Spiele suchen..."
                className="w-full pl-9 pr-3 py-2 bg-black/60 border-2 border-white/15 focus:border-sky-400 outline-none text-xs font-bold text-white"
              />
            </div>

            {/* Filter Pills */}
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px] font-black uppercase">
              {[
                { id: 'all' as const, label: libraryGames.length > 0 ? 'Meine Liste' : 'Alle Spiele' },
                { id: 'favorites' as const, label: `★ Favoriten (${lib.favoriteGameIds.length})` },
                { id: 'dlcs' as const, label: 'Mit DLCs' },
                { id: 'catalog' as const, label: '+ Katalog' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveCollectionId(null);
                    setFilterMode(tab.id);
                  }}
                  className={`py-2 px-2 border-2 cursor-pointer transition-all ${
                    !activeCollectionId && filterMode === tab.id
                      ? 'bg-[#38bdf8] text-black border-black'
                      : 'bg-black/40 text-zinc-300 border-white/15 hover:border-white/40'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Collections / Folders */}
            <div className="space-y-1.5 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-zinc-400">
                <span>Ordner / Kollektionen</span>
                <button
                  type="button"
                  onClick={() => setShowNewColInput((v) => !v)}
                  className="text-sky-300 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Neu</span>
                </button>
              </div>

              {showNewColInput && (
                <form onSubmit={handleCreateCol} className="flex gap-1.5">
                  <input
                    type="text"
                    value={newColName}
                    onChange={(e) => setNewColName(e.target.value)}
                    placeholder="Ordnername..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 bg-black border border-white/25 text-xs text-white outline-none"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 bg-sky-400 text-black text-xs font-black border border-black cursor-pointer"
                  >
                    +
                  </button>
                </form>
              )}

              <div className="space-y-1">
                {lib.collections.map((c) => (
                  <div key={c.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveCollectionId(activeCollectionId === c.id ? null : c.id)}
                      className={`flex-1 text-left px-2.5 py-1.5 text-xs font-bold border flex items-center justify-between cursor-pointer ${
                        activeCollectionId === c.id
                          ? 'bg-sky-400/20 text-sky-200 border-sky-400/60'
                          : 'bg-black/30 text-zinc-300 border-white/10 hover:border-white/30'
                      }`}
                    >
                      <span className="truncate">📁 {c.name}</span>
                      <span className="font-mono text-[10px] text-zinc-400">{c.gameIds.length}</span>
                    </button>
                    {c.id !== 'col-later' && (
                      <button
                        type="button"
                        onClick={() => {
                          setLib(deleteCollection(c.id));
                          if (activeCollectionId === c.id) setActiveCollectionId(null);
                        }}
                        className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                        title="Ordner löschen"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Game List */}
            <div className="space-y-1.5 pt-2 border-t border-white/10 max-h-[500px] overflow-y-auto pr-1">
              {loading ? (
                <div className="text-xs text-zinc-400 py-4 text-center">Lade Spiele...</div>
              ) : sourceList.length === 0 ? (
                <div className="text-xs text-zinc-400 py-4 text-center">
                  Keine Spiele in dieser Ansicht.
                </div>
              ) : (
                sourceList.map((g) => {
                  const active = selectedGame?.id === g.id;
                  const starred = lib.favoriteGameIds.includes(g.id);
                  const dlcCount = (dlcsByGame[g.id] || []).length;
                  const hasUpdatePing = hasUnseenPatchUpdate(g.id, patchNotesByGame[g.id], seenPatches);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGameId(g.id)}
                      className={`w-full text-left flex items-center gap-2.5 p-2 border-2 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1e293b] border-[#38bdf8] shadow-[3px_3px_0_0_#38bdf8]'
                          : 'bg-black/30 border-transparent hover:bg-white/[0.06] hover:border-white/15'
                      }`}
                    >
                      <div className="w-9 h-9 bg-zinc-900 border border-white/15 overflow-hidden shrink-0">
                        {g.cover_url ? (
                          <img src={g.cover_url} alt={g.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-sm">🎮</div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-white truncate flex items-center gap-1">
                          {starred && <span className="text-[#facc15]">★</span>}
                          <span className="truncate">{g.title}</span>
                        </div>
                        <div className="text-[10px] text-zinc-400 flex items-center gap-2">
                          <span>{g.genre || 'Indie'}</span>
                          {dlcCount > 0 && (
                            <span className="text-sky-300 font-bold">{dlcCount} DLC</span>
                          )}
                          {hasUpdatePing && (
                            <span className="bg-[#a4d007] text-black text-[9px] font-black px-1 py-0.2 animate-pulse">
                              UPDATE
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT DETAIL STAGE */}
          <main className="space-y-5 min-w-0">
            {!selectedGame ? (
              <div className="bg-[#111827] border-[3px] border-white/20 p-12 text-center space-y-3">
                <Gamepad2 className="w-12 h-12 text-sky-400 mx-auto" />
                <h2 className="text-xl font-black text-white">Wähle ein Spiel aus</h2>
                <p className="text-xs text-zinc-400">
                  Klicke links auf ein Spiel, um es zu starten, zu sortieren oder seine DLCs zu verwalten.
                </p>
              </div>
            ) : (
              <>
                {/* Hero Banner */}
                <div className="relative overflow-hidden bg-[#111827] border-[3px] border-white shadow-[8px_8px_0_0_#000]">
                  {selectedGame.cover_url && (
                    <img
                      src={selectedGame.cover_url}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover opacity-25 blur-sm scale-105"
                    />
                  )}
                  <div className="relative bg-gradient-to-t from-[#0b101b] via-[#0b101b]/75 to-transparent p-6 sm:p-8 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-20 h-20 sm:w-24 sm:h-24 bg-zinc-900 border-2 border-white shadow-[4px_4px_0_0_#38bdf8] overflow-hidden shrink-0">
                          {selectedGame.cover_url ? (
                            <img
                              src={selectedGame.cover_url}
                              alt={selectedGame.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-3xl">🎮</div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-black uppercase tracking-widest text-sky-300 mb-1 flex flex-wrap items-center gap-2">
                            <span>{selectedGame.genre || 'INDIE GAME'} · {isInLibrary ? 'IN DEINER BIBLIOTHEK' : 'KATALOG'}</span>
                            {hasUnseenPatchUpdate(selectedGame.id, patchNotesByGame[selectedGame.id], seenPatches) && (
                              <span className="bg-[#a4d007] text-black text-[9px] font-black px-1.5 py-0.5 animate-pulse">
                                NEUES UPDATE {patchNotesByGame[selectedGame.id]?.[0]?.version}
                              </span>
                            )}
                          </div>
                          <h2 className="text-2xl sm:text-4xl font-black text-white leading-tight truncate">
                            {selectedGame.title}
                          </h2>
                          <p className="text-xs sm:text-sm text-zinc-300 mt-1 line-clamp-2 max-w-2xl">
                            {selectedGame.tagline || selectedGame.description || 'Bereit zum Spielen auf mich.io.'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setLib(toggleFavoriteGame(selectedGame.id))}
                          className={`p-2.5 border-2 cursor-pointer transition-all ${
                            isFav
                              ? 'bg-[#facc15] text-black border-black'
                              : 'bg-black/60 text-zinc-300 border-white/25 hover:border-white'
                          }`}
                          title="Favorit umschalten"
                        >
                          <Star className={`w-5 h-5 ${isFav ? 'fill-black' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Link
                        href={`/games/${selectedGame.slug}`}
                        onClick={() => setLib(recordLibraryPlay(selectedGame.id, 60))}
                        className="inline-flex items-center gap-2 px-7 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-wider text-sm border-2 border-black shadow-[4px_4px_0_0_#fff] transition-all"
                      >
                        <Play className="w-4 h-4 fill-black" />
                        <span>SPIELEN</span>
                      </Link>

                      <Link
                        href={`/games/${selectedGame.slug}`}
                        className="inline-flex items-center gap-2 px-4 py-3.5 bg-white/10 hover:bg-white/20 text-white font-black uppercase tracking-wider text-xs border-2 border-white/25"
                      >
                        <Download className="w-4 h-4" />
                        <span>Spieleseite / ZIP</span>
                      </Link>

                      {!isInLibrary ? (
                        <button
                          type="button"
                          onClick={() => {
                            setLib(addGameToLibrary(selectedGame.id));
                            showToast('success', `📚 "${selectedGame.title}" zur Bibliothek hinzugefügt!`);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-3.5 bg-[#38bdf8] hover:bg-sky-300 text-black font-black uppercase text-xs border-2 border-black cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Zur Bibliothek</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setLib(removeGameFromLibrary(selectedGame.id));
                            showToast('success', `Aus der Bibliothek entfernt.`);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-3.5 bg-red-500/15 hover:bg-red-500/25 text-red-300 font-black uppercase text-xs border-2 border-red-400/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Entfernen</span>
                        </button>
                      )}
                    </div>

                    {/* Steam Stats Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t-2 border-white/15">
                      <div className="bg-black/50 border border-white/10 p-3">
                        <div className="text-[10px] font-black uppercase text-zinc-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Spielzeit</span>
                        </div>
                        <div className="text-sm font-black text-white mt-0.5">
                          {formatPlaytime(lib.playtimeSeconds[selectedGame.id] || 0)}
                        </div>
                      </div>
                      <div className="bg-black/50 border border-white/10 p-3">
                        <div className="text-[10px] font-black uppercase text-zinc-400">
                          Zuletzt gespielt
                        </div>
                        <div className="text-sm font-black text-white mt-0.5">
                          {lib.lastPlayedAt[selectedGame.id]
                            ? new Date(lib.lastPlayedAt[selectedGame.id]).toLocaleDateString('de-DE')
                            : '—'}
                        </div>
                      </div>
                      <div className="bg-black/50 border border-white/10 p-3">
                        <div className="text-[10px] font-black uppercase text-zinc-400">
                          DLCs verfügbar
                        </div>
                        <div className="text-sm font-black text-sky-300 mt-0.5">
                          {selectedDlcs.filter((d) => ownedDlcIds.includes(d.id)).length} / {selectedDlcs.length} im Besitz
                        </div>
                      </div>
                      <div className="bg-black/50 border border-white/10 p-3">
                        <div className="text-[10px] font-black uppercase text-zinc-400">
                          Status
                        </div>
                        <div className="text-sm font-black text-emerald-300 mt-0.5">
                          {purchasedIds.includes(selectedGame.id) ? 'Gekauft ✓' : 'Gratis / Katalog'}
                        </div>
                      </div>
                    </div>

                    {/* Assign to Folder / Collection */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <span className="text-[10px] font-black uppercase text-zinc-400 mr-1">
                        Ordner:
                      </span>
                      {lib.collections.map((c) => {
                        const inCol = c.gameIds.includes(selectedGame.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setLib(toggleGameInCollection(c.id, selectedGame.id))}
                            className={`px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                              inCol
                                ? 'bg-sky-400 text-black border-black'
                                : 'bg-black/50 text-zinc-300 border-white/20 hover:border-white'
                            }`}
                          >
                            {inCol ? '✓ ' : '+ '}📁 {c.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* STEAM-STYLE DLC MANAGER */}
                <section className="bg-[#111827] border-[3px] border-white shadow-[8px_8px_0_0_#facc15] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/10 pb-3">
                    <div>
                      <h3 className="text-lg sm:text-xl font-black uppercase text-white flex items-center gap-2">
                        <PackagePlus className="w-5 h-5 text-[#facc15]" />
                        <span>DLCs &amp; Zusatzinhalte verwalten</span>
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Aktiviere oder deaktiviere deine gekauften DLCs, Season-Pässe &amp; Soundtracks genau wie bei Steam.
                      </p>
                    </div>
                    <span className="font-mono text-xs font-black px-3 py-1 bg-black border border-white/20 text-sky-300">
                      {selectedDlcs.length} DLC{selectedDlcs.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  {selectedDlcs.length === 0 ? (
                    <div className="bg-black/40 border-2 border-dashed border-white/15 p-6 text-center space-y-2">
                      <Sparkles className="w-6 h-6 text-zinc-500 mx-auto" />
                      <p className="text-xs font-bold text-zinc-400">
                        Für <strong className="text-white">{selectedGame.title}</strong> wurden noch keine DLCs veröffentlicht.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedDlcs.map((dlc) => {
                        const owned = ownedDlcIds.includes(dlc.id);
                        const enabled = !lib.disabledDlcIds.includes(dlc.id);
                        const meta = DLC_TYPE_LABELS[dlc.type];
                        const statusMeta = DLC_STATUS_LABELS[dlc.status || 'live'];
                        const isComingSoon = dlc.status === 'coming_soon';
                        const canAfford = coins >= dlc.price_coins;

                        return (
                          <div
                            key={dlc.id}
                            className={`flex flex-wrap items-center justify-between gap-4 p-4 border-2 ${
                              owned && enabled
                                ? 'bg-emerald-950/25 border-emerald-400/50'
                                : 'bg-black/45 border-white/15'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {owned && (
                                <button
                                  type="button"
                                  onClick={() => setLib(toggleDlcEnabledInLibrary(dlc.id))}
                                  title="DLC aktivieren / deaktivieren"
                                  className={`w-6 h-6 border-2 flex items-center justify-center shrink-0 cursor-pointer ${
                                    enabled
                                      ? 'bg-emerald-400 border-black text-black'
                                      : 'bg-black border-white/30 text-transparent'
                                  }`}
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                              )}
                              {dlc.banner_url ? (
                                <img
                                  src={dlc.banner_url}
                                  alt={dlc.title}
                                  className="w-16 h-11 object-cover border border-white/20 shrink-0"
                                />
                              ) : (
                                <span className="text-2xl shrink-0">{dlc.icon}</span>
                              )}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-black text-sm text-white truncate">
                                    {dlc.title}
                                  </span>
                                  <span
                                    className={`text-[10px] font-black uppercase px-2 py-0.5 border ${statusMeta.colorClass}`}
                                  >
                                    {statusMeta.label}
                                  </span>
                                  <span
                                    className={`text-[10px] font-black uppercase px-2 py-0.5 border ${meta.colorClass}`}
                                  >
                                    {meta.label}
                                  </span>
                                </div>
                                <p className="text-xs text-zinc-400 mt-0.5 truncate">
                                  {dlc.release_date ? `📅 ${dlc.release_date} · ` : ''}{dlc.description}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {owned ? (
                                <>
                                  <span
                                    className={`text-[10px] font-black uppercase px-2.5 py-1 border ${
                                      enabled
                                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                                        : 'bg-zinc-800 text-zinc-400 border-white/15'
                                    }`}
                                  >
                                    {enabled ? 'Aktiviert' : 'Aus'}
                                  </span>
                                  {dlc.download_url && (
                                    <a
                                      href={dlc.download_url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-sky-400 hover:bg-sky-300 text-black font-black text-xs border-2 border-black"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      <span>Download</span>
                                    </a>
                                  )}
                                </>
                              ) : isComingSoon ? (
                                <span className="px-3 py-1.5 bg-amber-400/15 border border-amber-400/40 text-amber-200 font-black uppercase text-[10px]">
                                  ⏳ Bald verfügbar
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={!canAfford}
                                  onClick={() => handleBuyDlc(dlc)}
                                  className={`inline-flex items-center gap-1.5 px-4 py-2 font-black uppercase text-xs border-2 cursor-pointer ${
                                    canAfford
                                      ? 'bg-[#facc15] hover:bg-amber-300 text-black border-black'
                                      : 'bg-white/5 text-zinc-500 border-white/15 cursor-not-allowed'
                                  }`}
                                >
                                  <Coins className="w-3.5 h-3.5" />
                                  <span>{dlc.price_coins} 🪙 kaufen</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
