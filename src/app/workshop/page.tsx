'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game } from '@/types/database';
import {
  WORKSHOP_CATEGORY_META,
  WORKSHOP_SDK_SNIPPET,
  WorkshopCategory,
  WorkshopItem,
  deleteWorkshopItem,
  fetchWorkshopItems,
  getSubscribedWorkshopIds,
  getUpvotedWorkshopIds,
  publishWorkshopItem,
  toggleSubscribeWorkshop,
  toggleUpvoteWorkshop,
} from '@/lib/workshopStore';
import {
  Check,
  Code2,
  Copy,
  Download,
  Gamepad2,
  Plus,
  Search,
  ThumbsUp,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';

export default function WorkshopPage() {
  const supabase = createClient();
  const [items, setItems] = useState<WorkshopItem[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [subIds, setSubIds] = useState<string[]>([]);
  const [voteIds, setVoteIds] = useState<string[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);

  // Filters
  const [tab, setTab] = useState<'browse' | 'subs'>('browse');
  const [category, setCategory] = useState<'all' | WorkshopCategory>('all');
  const [gameFilter, setGameFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Modals & Toast
  const [activeItem, setActiveItem] = useState<WorkshopItem | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showSdk, setShowSdk] = useState(false);
  const [copiedSdk, setCopiedSdk] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Upload form
  const [fTitle, setFTitle] = useState('');
  const [fCategory, setFCategory] = useState<WorkshopCategory>('mod');
  const [fGameSlug, setFGameSlug] = useState('mineblock');
  const [fVersion, setFVersion] = useState('v1.0.0');
  const [fPreview, setFPreview] = useState('');
  const [fDownload, setFDownload] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [uploading, setUploading] = useState(false);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const syncLocal = () => {
      setSubIds(getSubscribedWorkshopIds());
      setVoteIds(getUpvotedWorkshopIds());
    };
    syncLocal();
    window.addEventListener('mich-workshop-updated', syncLocal);

    async function load() {
      setLoading(true);
      try {
        const [{ data: authData }, { data: gamesData }, list] = await Promise.all([
          supabase.auth.getUser(),
          supabase.from('games').select('*').eq('is_published', true).order('title'),
          fetchWorkshopItems(supabase),
        ]);
        setItems(list);
        if (Array.isArray(gamesData)) setGames(gamesData as Game[]);
        if (authData?.user) {
          setUserId(authData.user.id);
          setUserName(
            authData.user.user_metadata?.display_name ||
              authData.user.email?.split('@')[0] ||
              'Creator'
          );
        }
      } finally {
        setLoading(false);
      }
    }
    load();

    return () => {
      window.removeEventListener('mich-workshop-updated', syncLocal);
    };
  }, []);

  const gameOptions = useMemo(() => {
    const map = new Map<string, string>();
    map.set('mineblock', 'Mineblock');
    games.forEach((g) => map.set(g.slug, g.title));
    items.forEach((i) => {
      if (!map.has(i.gameSlug)) map.set(i.gameSlug, i.gameTitle || i.gameSlug);
    });
    return Array.from(map.entries());
  }, [games, items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (tab === 'subs' && !subIds.includes(it.id)) return false;
      if (category !== 'all' && it.category !== category) return false;
      if (gameFilter !== 'all' && it.gameSlug !== gameFilter) return false;
      if (!q) return true;
      return (
        it.title.toLowerCase().includes(q) ||
        it.author.toLowerCase().includes(q) ||
        it.gameTitle.toLowerCase().includes(q) ||
        it.description.toLowerCase().includes(q)
      );
    });
  }, [items, tab, subIds, category, gameFilter, search]);

  const handleSubscribe = (item: WorkshopItem) => {
    const res = toggleSubscribeWorkshop(item.id);
    setSubIds(res.ids);
    notify(
      'ok',
      res.subscribed
        ? `✓ „${item.title}“ abonniert!`
        : `Abo für „${item.title}“ entfernt.`
    );
  };

  const handleUpvote = (item: WorkshopItem) => {
    const res = toggleUpvoteWorkshop(item.id);
    setVoteIds(res.ids);
  };

  const handlePublish = async () => {
    if (!fTitle.trim() || !fDesc.trim()) {
      notify('err', 'Bitte Titel und Beschreibung angeben.');
      return;
    }
    setUploading(true);
    try {
      const matchedGame = gameOptions.find(([slug]) => slug === fGameSlug);
      const { item, savedToSupabase } = await publishWorkshopItem(supabase, {
        title: fTitle.trim(),
        author: userName || 'Community Creator',
        authorId: userId || undefined,
        category: fCategory,
        gameSlug: fGameSlug.trim() || 'mineblock',
        gameTitle: matchedGame?.[1] || fGameSlug,
        description: fDesc.trim(),
        previewUrl: fPreview.trim() || undefined,
        downloadUrl: fDownload.trim() || undefined,
        version: fVersion.trim() || 'v1.0.0',
      });
      setItems((prev) => [item, ...prev]);
      setShowUpload(false);
      setFTitle('');
      setFDesc('');
      setFPreview('');
      setFDownload('');
      setFVersion('v1.0.0');
      notify(
        'ok',
        savedToSupabase
          ? '🔧 Workshop-Objekt veröffentlicht!'
          : '⚠️ Lokal gespeichert (Supabase nicht erreichbar).'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const next = await deleteWorkshopItem(supabase, id);
    setItems(next);
    if (activeItem?.id === id) setActiveItem(null);
    notify('ok', 'Eintrag gelöscht.');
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

        {/* Steam Workshop Banner */}
        <header className="bg-gradient-to-r from-[#16202d] via-[#1b2838] to-[#2a475e] border border-[#2a475e] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xl">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#66c0f4]">
              <Wrench className="w-4 h-4" />
              <span>mich.io Community Workshop</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white">
              Mods, Maps, Skins &amp; Texture Packs
            </h1>
            <p className="text-sm text-[#c7d5e0]/85 max-w-2xl">
              Entdecke Community-Erweiterungen für Spiele auf mich.io, abonniere sie mit einem
              Klick oder lade deine eigenen Kreationen hoch.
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
              onClick={() => setTab(tab === 'subs' ? 'browse' : 'subs')}
              className={`px-4 py-2.5 text-xs font-bold uppercase border cursor-pointer ${
                tab === 'subs'
                  ? 'bg-[#2a475e] text-white border-[#66c0f4]'
                  : 'bg-[#101822] text-[#c7d5e0] border-[#2a475e] hover:border-[#66c0f4]'
              }`}
            >
              Meine Abos ({subIds.length})
            </button>
            <button
              type="button"
              onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#5c7e10] hover:bg-[#75a114] text-white text-xs font-black uppercase cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Objekt hochladen</span>
            </button>
          </div>
        </header>

        {/* Filter Bar */}
        {showSdk && (
          <section className="bg-[#16202d] border border-[#66c0f4]/50 p-5 space-y-3 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black uppercase text-[#66c0f4] flex items-center gap-2">
                  <Code2 className="w-4 h-4" />
                  <span>⚡ MichWorkshop In-Game JavaScript SDK</span>
                </h2>
                <p className="text-xs text-[#8f98a0] mt-0.5">
                  Füge diesen Code in die <code className="text-white">index.html</code> deines
                  HTML5-Spiels ein – alle abonnierten Mods, Maps &amp; Skins werden automatisch live
                  ins Spiel geschickt!
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(WORKSHOP_SDK_SNIPPET);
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
              {WORKSHOP_SDK_SNIPPET}
            </pre>
          </section>
        )}

        <div className="bg-[#16202d] border border-[#2a475e] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Alle'],
                ['mod', '🔧 Mods'],
                ['map', '🗺️ Maps'],
                ['skin', '🎭 Skins'],
                ['texturepack', '🎨 Textures'],
                ['script', '⚡ Scripts'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={`px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                  category === key
                    ? 'bg-[#2a475e] text-white border-[#66c0f4]'
                    : 'bg-[#101822] text-[#8f98a0] border-[#2a475e] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-[#101822] border border-[#2a475e] text-white"
            >
              <option value="all">Alle Spiele</option>
              {gameOptions.map(([slug, title]) => (
                <option key={slug} value={slug}>
                  {title}
                </option>
              ))}
            </select>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#8f98a0] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Workshop durchsuchen..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#101822] border border-[#2a475e] text-white"
              />
            </div>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="text-center py-16 text-sm text-[#8f98a0]">Lade Workshop...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#16202d] border border-[#2a475e] p-12 text-center space-y-2">
            <Wrench className="w-10 h-10 text-[#66c0f4] mx-auto" />
            <div className="text-white font-bold">
              {tab === 'subs'
                ? 'Du hast noch keine Workshop-Objekte abonniert.'
                : 'Keine Treffer gefunden.'}
            </div>
            <p className="text-xs text-[#8f98a0]">
              Passe den Filter an oder lade selbst eine neue Mod, Map oder einen Skin hoch!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((it) => {
              const meta = WORKSHOP_CATEGORY_META[it.category] || WORKSHOP_CATEGORY_META.mod;
              const isSub = subIds.includes(it.id);
              const isVoted = voteIds.includes(it.id);
              return (
                <article
                  key={it.id}
                  className="bg-[#16202d] border border-[#2a475e] hover:border-[#66c0f4] transition-colors flex flex-col overflow-hidden shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => setActiveItem(it)}
                    className="relative h-40 bg-[#0f1722] w-full flex items-center justify-center overflow-hidden cursor-pointer text-left"
                  >
                    {it.previewUrl ? (
                      <img
                        src={it.previewUrl}
                        alt={it.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-5xl opacity-90">{meta.icon}</div>
                    )}
                    <span
                      className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 border ${meta.badgeClass}`}
                    >
                      {meta.icon} {meta.label}
                    </span>
                    <span className="absolute bottom-2 right-2 bg-black/75 text-[#66c0f4] text-[10px] font-mono px-1.5 py-0.5">
                      {it.version}
                    </span>
                  </button>

                  <div className="p-3.5 flex-1 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveItem(it)}
                      className="text-left text-sm font-bold text-white hover:text-[#66c0f4] line-clamp-1 cursor-pointer"
                    >
                      {it.title}
                    </button>
                    <div className="text-[11px] text-[#8f98a0] flex items-center justify-between gap-2">
                      <span className="truncate">von {it.author}</span>
                      <Link
                        href={`/games/${it.gameSlug}`}
                        className="text-[#66c0f4] hover:underline shrink-0"
                      >
                        {it.gameTitle}
                      </Link>
                    </div>
                    <p className="text-xs text-[#c7d5e0]/80 line-clamp-2 flex-1">
                      {it.description}
                    </p>

                    <div className="flex items-center gap-1.5 pt-2.5 border-t border-[#2a475e]">
                      <button
                        type="button"
                        onClick={() => handleSubscribe(it)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-bold uppercase cursor-pointer ${
                          isSub
                            ? 'bg-[#2a475e] text-[#beee11] border border-[#a4d007]/60'
                            : 'bg-[#5c7e10] hover:bg-[#75a114] text-white'
                        }`}
                      >
                        {isSub ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Abonniert</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Abonnieren</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpvote(it)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold border cursor-pointer ${
                          isVoted
                            ? 'bg-[#2a475e] text-[#66c0f4] border-[#66c0f4]'
                            : 'bg-[#101822] text-[#8f98a0] border-[#2a475e] hover:text-white'
                        }`}
                        title="Daumen hoch"
                      >
                        <ThumbsUp className="w-3 h-3" />
                        <span>{it.upvotes + (isVoted ? 1 : 0)}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ITEM DETAIL MODAL */}
      {activeItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16202d] border border-[#66c0f4]/50 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0f1722] border-b border-[#2a475e]">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-[#66c0f4]">
                  {WORKSHOP_CATEGORY_META[activeItem.category].icon}{' '}
                  {WORKSHOP_CATEGORY_META[activeItem.category].label} · {activeItem.gameTitle}
                </div>
                <h2 className="text-lg font-black text-white truncate">{activeItem.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                className="text-[#8f98a0] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {activeItem.previewUrl && (
                <img
                  src={activeItem.previewUrl}
                  alt={activeItem.title}
                  className="w-full max-h-72 object-cover border border-[#2a475e]"
                />
              )}
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#8f98a0]">
                <span>
                  Autor: <strong className="text-white">{activeItem.author}</strong>
                </span>
                <span>
                  Version: <strong className="text-[#66c0f4]">{activeItem.version}</strong>
                </span>
                <span>
                  Abos:{' '}
                  <strong className="text-white">
                    {activeItem.subscribers + (subIds.includes(activeItem.id) ? 1 : 0)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(activeItem.id);
                    notify('ok', `ID kopiert: ${activeItem.id}`);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0f1722] border border-[#2a475e] text-[10px] font-mono text-[#66c0f4] cursor-pointer"
                  title="Workshop-ID für MichWorkshop.has('...')"
                >
                  <Copy className="w-3 h-3" />
                  <span>ID: {activeItem.id}</span>
                </button>
              </div>
              <p className="text-sm text-[#dbe4ed] whitespace-pre-wrap leading-relaxed">
                {activeItem.description}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#2a475e]">
                <button
                  type="button"
                  onClick={() => handleSubscribe(activeItem)}
                  className={`inline-flex items-center gap-2 px-5 py-2 text-xs font-black uppercase cursor-pointer ${
                    subIds.includes(activeItem.id)
                      ? 'bg-[#2a475e] text-[#beee11] border border-[#a4d007]'
                      : 'bg-[#5c7e10] text-white'
                  }`}
                >
                  {subIds.includes(activeItem.id) ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Abonniert</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>+ Abonnieren</span>
                    </>
                  )}
                </button>
                {activeItem.downloadUrl && (
                  <a
                    href={activeItem.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2a475e] text-white text-xs font-bold border border-[#4f7ea3]"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download</span>
                  </a>
                )}
                <Link
                  href={`/games/${activeItem.gameSlug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#101822] text-[#66c0f4] text-xs font-bold border border-[#2a475e]"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Zum Spiel</span>
                </Link>
                {userId &&
                  activeItem.authorId === userId &&
                  !activeItem.id.startsWith('ws-seed-') && (
                    <button
                      type="button"
                      onClick={() => handleDelete(activeItem.id)}
                      className="ml-auto p-2 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      title="Löschen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD MODAL */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16202d] border border-[#66c0f4]/50 w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2a475e] pb-3">
              <h2 className="text-lg font-black text-white">
                🔧 In den mich.io Workshop hochladen
              </h2>
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="text-[#8f98a0] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Titel
                </label>
                <input
                  type="text"
                  value={fTitle}
                  onChange={(e) => setFTitle(e.target.value)}
                  placeholder="z. B. Mega Sky Arena Map"
                  className="w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Typ
                </label>
                <select
                  value={fCategory}
                  onChange={(e) => setFCategory(e.target.value as WorkshopCategory)}
                  className="w-full px-3 py-2 text-sm"
                >
                  <option value="mod">🔧 Mod</option>
                  <option value="map">🗺️ Map / Level</option>
                  <option value="skin">🎭 Skin</option>
                  <option value="texturepack">🎨 Texture Pack</option>
                  <option value="script">⚡ Script / Plugin</option>
                </select>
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
                  Version
                </label>
                <input
                  type="text"
                  value={fVersion}
                  onChange={(e) => setFVersion(e.target.value)}
                  placeholder="v1.0.0"
                  className="w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Vorschaubild URL (optional)
                </label>
                <input
                  type="text"
                  value={fPreview}
                  onChange={(e) => setFPreview(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Download-Link (optional, ZIP / MediaFire / GitHub)
                </label>
                <input
                  type="text"
                  value={fDownload}
                  onChange={(e) => setFDownload(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Beschreibung
                </label>
                <textarea
                  rows={3}
                  value={fDesc}
                  onChange={(e) => setFDesc(e.target.value)}
                  placeholder="Was macht deine Mod, Map oder dein Skin?"
                  className="w-full px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#2a475e]">
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="px-4 py-2 bg-[#101822] border border-[#2a475e] text-xs font-bold text-[#c7d5e0] cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={handlePublish}
                className="px-5 py-2 bg-[#5c7e10] text-white text-xs font-black uppercase cursor-pointer disabled:opacity-50"
              >
                {uploading ? 'Veröffentliche...' : 'Im Workshop veröffentlichen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
