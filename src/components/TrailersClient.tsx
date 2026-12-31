'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  GameTrailer,
  TRAILER_CATEGORIES,
  TrailerCategory,
  TvSubscribersMap,
  fetchAllTrailers,
  fetchTvSubscribers,
  getLikedTrailerIds,
  getYouTubeEmbedUrl,
  saveAllTrailers,
  toggleLocalTrailerLike,
  toggleTvSubscribe,
} from '@/lib/trailersStore';
import {
  fetchZipBufferSmart,
  isChunkedBuildUrl,
  uploadBuildFileSmart,
} from '@/lib/buildUrlHelper';
import { isOfficialMichTeam } from '@/lib/officialAccounts';
import { unlockAchievement } from '@/lib/achievementsStore';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  Eye,
  FolderOpen,
  Gamepad2,
  Heart,
  Loader2,
  MessageSquare,
  Play,
  Plus,
  Search,
  Share2,
  Trash2,
  Tv,
  UploadCloud,
  X,
} from 'lucide-react';

interface SimpleGame {
  id: string;
  slug: string;
  title: string;
  cover_url?: string | null;
}

const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB Direkt-Upload (schont Supabase Free Traffic; größere Videos per YouTube-Link!)

export default function TrailersClient() {
  const supabase = useMemo(() => createClient(), []);
  const [trailers, setTrailers] = useState<GameTrailer[]>([]);
  const [games, setGames] = useState<SimpleGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<TrailerCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<'new' | 'views' | 'likes'>('new');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeChannel, setActiveChannel] = useState<string | null>(null);
  const [subsMap, setSubsMap] = useState<TvSubscribersMap>({});
  const [togglingSub, setTogglingSub] = useState(false);
  const [resolvedVideoUrl, setResolvedVideoUrl] = useState<string | null>(null);
  const [loadingChunkedVideo, setLoadingChunkedVideo] = useState(false);
  const [chunkedMsg, setChunkedMsg] = useState('');
  const [commentText, setCommentText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uTitle, setUTitle] = useState('');
  const [uDesc, setUDesc] = useState('');
  const [uCat, setUCat] = useState<TrailerCategory>('trailer');
  const [uGameSlug, setUGameSlug] = useState('');
  const [uVideoFile, setUVideoFile] = useState<File | null>(null);
  const [uVideoUrl, setUVideoUrl] = useState('');
  const [uThumbUrl, setUThumbUrl] = useState('');
  const [uProgress, setUProgress] = useState('');
  const [uploading, setUploading] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    setLikedIds(getLikedTrailerIds());
    (async () => {
      try {
        const [{ data: auth }, { data: gamesData }, list, subs] = await Promise.all([
          supabase.auth.getUser(),
          supabase
            .from('games')
            .select('id, slug, title, cover_url')
            .eq('is_published', true)
            .order('created_at', { ascending: false }),
          fetchAllTrailers(supabase),
          fetchTvSubscribers(supabase),
        ]);
        if (auth?.user) {
          setUserId(auth.user.id);
          const { data: prof } = await supabase
            .from('profiles')
            .select('username')
            .eq('id', auth.user.id)
            .maybeSingle();
          setUsername(
            prof?.username ||
              auth.user.user_metadata?.username ||
              auth.user.email?.split('@')[0] ||
              'creator'
          );
        }
        setGames((gamesData || []) as SimpleGame[]);
        setTrailers(list);
        setSubsMap(subs);

        if (typeof window !== 'undefined') {
          const sp = new URLSearchParams(window.location.search);
          const v = sp.get('v');
          const ch = sp.get('channel');
          if (ch) setActiveChannel(ch.replace(/^@+/, '').toLowerCase());
          if (v && list.some((t) => t.id === v)) setActiveId(v);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [supabase]);

  const activeTrailer = trailers.find((t) => t.id === activeId) || null;

  // Assemble chunked video (>45 MB) into a playable Blob URL when selected
  useEffect(() => {
    let createdBlob: string | null = null;
    let cancelled = false;
    if (!activeTrailer || activeTrailer.videoSource === 'youtube') {
      setResolvedVideoUrl(null);
      setLoadingChunkedVideo(false);
      return;
    }
    if (!isChunkedBuildUrl(activeTrailer.videoUrl)) {
      setResolvedVideoUrl(activeTrailer.videoUrl);
      setLoadingChunkedVideo(false);
      return;
    }
    setLoadingChunkedVideo(true);
    setChunkedMsg('Lade HD-Video in Teilen...');
    fetchZipBufferSmart(activeTrailer.videoUrl, (msg) => {
      if (!cancelled) setChunkedMsg(msg);
    })
      .then(({ buffer }) => {
        if (cancelled) return;
        const mime = activeTrailer.videoUrl.toLowerCase().includes('.webm') ? 'video/webm' : 'video/mp4';
        createdBlob = URL.createObjectURL(new Blob([buffer], { type: mime }));
        setResolvedVideoUrl(createdBlob);
      })
      .catch(() => {
        if (!cancelled) notify('err', 'HD-Video konnte nicht geladen werden.');
      })
      .finally(() => {
        if (!cancelled) setLoadingChunkedVideo(false);
      });
    return () => {
      cancelled = true;
      if (createdBlob) {
        try {
          URL.revokeObjectURL(createdBlob);
        } catch {}
      }
    };
  }, [activeTrailer?.id, activeTrailer?.videoUrl, activeTrailer?.videoSource]);

  const handleToggleSub = async (channelName: string) => {
    if (!userId) {
      notify('err', 'Bitte melde dich an, um Kanäle zu abonnieren!');
      return;
    }
    setTogglingSub(true);
    const res = await toggleTvSubscribe(supabase, channelName, userId);
    setSubsMap(res.map);
    setTogglingSub(false);
    notify('ok', res.subscribed ? `🔔 @${channelName} abonniert!` : `Abo von @${channelName} beendet.`);
  };

  const getSubInfo = (chName: string) => {
    const key = chName.replace(/^@+/, '').trim().toLowerCase();
    const list = subsMap[key] || [];
    return { count: list.length, subscribed: Boolean(userId && list.includes(userId)) };
  };

  const openVideo = async (t: GameTrailer) => {
    setActiveId(t.id);
    try {
      const seenKey = `mich_tv_seen_${t.id}`;
      if (sessionStorage.getItem(seenKey) === '1') return;
      sessionStorage.setItem(seenKey, '1');
    } catch {}
    const next = trailers.map((x) =>
      x.id === t.id ? { ...x, views: (x.views || 0) + 1 } : x
    );
    setTrailers(next);
    await saveAllTrailers(supabase, next);
  };

  const handleThumbFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxW = 960;
            const scale = Math.min(1, maxW / img.width);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('canvas'));
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          };
          img.onerror = reject;
          img.src = String(reader.result);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setUThumbUrl(dataUrl);
    } catch {
      notify('err', 'Thumbnail konnte nicht geladen werden.');
    } finally {
      if (thumbInputRef.current) thumbInputRef.current.value = '';
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      notify('err', 'Bitte melde dich zuerst an, um einen Trailer hochzuladen.');
      return;
    }
    if (!uTitle.trim()) {
      notify('err', 'Bitte gib einen Titel ein.');
      return;
    }
    if (!uVideoFile && !uVideoUrl.trim()) {
      notify('err', 'Bitte wähle eine Videodatei aus oder gib eine Video-/YouTube-URL ein.');
      return;
    }

    setUploading(true);
    setUProgress('');
    try {
      let finalVideoUrl = uVideoUrl.trim();
      let videoSource: GameTrailer['videoSource'] = 'url';

      if (uVideoFile) {
        if (uVideoFile.size > MAX_VIDEO_BYTES) {
          throw new Error('Die Videodatei ist größer als 15 MB (Supabase Traffic-Schutz). Nutze für größere HD-Trailer bitte einen YouTube-Link oder eine externe MP4-URL!');
        }
        finalVideoUrl = await uploadBuildFileSmart(
          supabase,
          'game-builds',
          `trailers/${userId}`,
          uVideoFile,
          (msg) => setUProgress(msg)
        );
        videoSource = 'upload';
      } else if (getYouTubeEmbedUrl(finalVideoUrl)) {
        videoSource = 'youtube';
      }

      const linkedGame = games.find((g) => g.slug === uGameSlug) || null;
      const newTrailer: GameTrailer = {
        id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: uTitle.trim().slice(0, 100),
        description: uDesc.trim().slice(0, 600),
        category: uCat,
        videoUrl: finalVideoUrl,
        videoSource,
        thumbnailUrl: uThumbUrl || linkedGame?.cover_url || '',
        gameSlug: linkedGame?.slug || '',
        gameTitle: linkedGame?.title || '',
        creatorId: userId,
        creatorUsername: username || 'creator',
        views: 0,
        likes: 0,
        comments: [],
        createdAt: new Date().toISOString(),
      };

      const next = [newTrailer, ...trailers];
      setTrailers(next);
      await saveAllTrailers(supabase, next);

      unlockAchievement('tv_first_trailer', {
        title: 'Regisseur auf mich.io TV',
        description: 'Ersten Spiel-Trailer auf mich.io TV hochgeladen!',
        icon: '🎬',
        rarity: 'silver',
        xp: 150,
      });

      setUploadOpen(false);
      setUTitle('');
      setUDesc('');
      setUVideoFile(null);
      setUVideoUrl('');
      setUThumbUrl('');
      setUGameSlug('');
      setUProgress('');
      setActiveId(newTrailer.id);
      notify('ok', '🎬 Dein Trailer ist jetzt live auf mich.io TV!');
    } catch (err: any) {
      notify('err', err?.message || 'Upload fehlgeschlagen.');
    } finally {
      setUploading(false);
      setUProgress('');
    }
  };

  const handleToggleLike = async (id: string) => {
    const added = toggleLocalTrailerLike(id);
    setLikedIds(getLikedTrailerIds());
    const next = trailers.map((t) =>
      t.id === id ? { ...t, likes: Math.max(0, (t.likes || 0) + (added ? 1 : -1)) } : t
    );
    setTrailers(next);
    await saveAllTrailers(supabase, next);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrailer || !commentText.trim()) return;
    if (!userId) {
      notify('err', 'Bitte melde dich an, um zu kommentieren.');
      return;
    }
    const newComment = {
      id: `c_${Date.now()}`,
      author: username || 'user',
      text: commentText.trim().slice(0, 300),
      createdAt: new Date().toISOString(),
    };
    const next = trailers.map((t) =>
      t.id === activeTrailer.id
        ? { ...t, comments: [newComment, ...(t.comments || [])].slice(0, 50) }
        : t
    );
    setTrailers(next);
    setCommentText('');
    await saveAllTrailers(supabase, next);
  };

  const handleDeleteTrailer = async (t: GameTrailer) => {
    if (!confirm(`Trailer „${t.title}“ wirklich löschen?`)) return;
    const next = trailers.filter((x) => x.id !== t.id);
    setTrailers(next);
    if (activeId === t.id) setActiveId(null);
    await saveAllTrailers(supabase, next);
    notify('ok', 'Trailer gelöscht.');
  };

  const handleShare = async (id: string) => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?v=${encodeURIComponent(id)}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  };

  const filtered = trailers
    .filter((t) => (!activeChannel ? true : t.creatorUsername.toLowerCase() === activeChannel))
    .filter((t) => (catFilter === 'all' ? true : t.category === catFilter))
    .filter((t) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.gameTitle.toLowerCase().includes(q) ||
        t.creatorUsername.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'views') return (b.views || 0) - (a.views || 0);
      if (sortBy === 'likes') return (b.likes || 0) - (a.likes || 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="min-h-screen bg-[#0c1018] text-[#e2e8f0] py-8 px-4 sm:px-6 lg:px-8 pb-24">
      <div className="max-w-7xl mx-auto space-y-6">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-[150] px-4 py-3 border font-bold text-xs shadow-2xl ${
              toast.type === 'ok'
                ? 'bg-emerald-500 text-black border-emerald-200'
                : 'bg-rose-600 text-white border-rose-200'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* YOUTUBE-STYLE HEADER */}
        <header className="relative overflow-hidden bg-gradient-to-r from-[#1f0a12] via-[#121626] to-[#0c1e30] border border-rose-500/45 p-6 sm:p-8 shadow-[0_0_45px_rgba(244,63,94,0.16)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-rose-600 text-white text-[10px] font-black uppercase tracking-widest rounded">
                <Tv className="w-3.5 h-3.5" />
                <span>mich.io TV · Trailer-Kanal</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                Game-Trailer &amp; Gameplay
              </h1>
              <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                Lade deinen Trailer direkt per <strong className="text-white">Datei durchsuchen (.mp4 / .webm)</strong> oder YouTube-Link hoch und verlinke dein mich.io-Spiel direkt unter dem Video!
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!userId) {
                  notify('err', 'Bitte logge dich zuerst ein, um einen Trailer hochzuladen.');
                  return;
                }
                setUploadOpen(true);
              }}
              className="shrink-0 px-6 py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase tracking-wider rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Trailer hochladen</span>
            </button>
          </div>
        </header>

        {/* ACTIVE CHANNEL BANNER */}
        {activeChannel && (() => {
          const chTrailers = trailers.filter((t) => t.creatorUsername.toLowerCase() === activeChannel);
          const chViews = chTrailers.reduce((sum, t) => sum + (t.views || 0), 0);
          const sub = getSubInfo(activeChannel);
          const displayHandle = chTrailers[0]?.creatorUsername || activeChannel;
          return (
            <section className="bg-gradient-to-r from-[#1a0c24] via-[#11192a] to-[#0d2030] border-2 border-rose-400/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-2xl">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-rose-500 to-purple-600 border-2 border-white/40 flex items-center justify-center text-2xl font-black text-white shrink-0">
                  {displayHandle.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-black text-white truncate">@{displayHandle}</h2>
                    {isOfficialMichTeam(displayHandle) && (
                      <span className="px-2 py-0.5 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] text-[10px] font-black uppercase">
                        ✓ mich.io Team
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-[#cbd5e1] font-mono">
                    <span><strong className="text-white">{sub.count}</strong> Abonnent{sub.count === 1 ? '' : 'en'}</span>
                    <span>· <strong className="text-white">{chTrailers.length}</strong> Video{chTrailers.length === 1 ? '' : 's'}</span>
                    <span>· <strong className="text-white">{chViews.toLocaleString('de-DE')}</strong> Aufrufe</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={togglingSub}
                  onClick={() => handleToggleSub(displayHandle)}
                  className={`px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    sub.subscribed
                      ? 'bg-white/15 border border-white/30 text-white hover:bg-white/25'
                      : 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg'
                  }`}
                >
                  {sub.subscribed ? <BellRing className="w-4 h-4 text-amber-300" /> : <Bell className="w-4 h-4" />}
                  <span>{sub.subscribed ? 'Abonniert ✓' : 'Abonnieren'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveChannel(null)}
                  className="px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-bold text-[#cbd5e1] cursor-pointer"
                >
                  Alle Kanäle
                </button>
              </div>
            </section>
          );
        })()}

        {/* ACTIVE WATCH VIEW */}
        {activeTrailer && (
          <section className="bg-[#111722] border border-[#2a475e] overflow-hidden shadow-2xl">
            <div className="px-4 py-2.5 bg-[#0a0f18] border-b border-white/10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveId(null)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#66c0f4] hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Zurück zur Übersicht</span>
              </button>
              <span className="text-[11px] font-mono text-[#94a3b8]">
                {activeTrailer.views || 0} Aufrufe
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Video Player */}
              <div className="lg:col-span-8 bg-black">
                <div className="aspect-video w-full bg-black">
                  {activeTrailer.videoSource === 'youtube' && getYouTubeEmbedUrl(activeTrailer.videoUrl) ? (
                    <iframe
                      src={getYouTubeEmbedUrl(activeTrailer.videoUrl)!}
                      title={activeTrailer.title}
                      className="w-full h-full border-0"
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                    />
                  ) : loadingChunkedVideo ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs text-[#cbd5e1]">
                      <Loader2 className="w-8 h-8 animate-spin text-rose-400" />
                      <span>{chunkedMsg || 'Lade HD-Video...'}</span>
                    </div>
                  ) : (
                    <video
                      src={resolvedVideoUrl || activeTrailer.videoUrl}
                      poster={activeTrailer.thumbnailUrl || undefined}
                      controls
                      autoPlay
                      className="w-full h-full bg-black"
                    />
                  )}
                </div>

                {/* Video Meta */}
                <div className="p-5 bg-[#111722] space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h2 className="text-xl sm:text-2xl font-black text-white">
                        {activeTrailer.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#94a3b8]">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveChannel(activeTrailer.creatorUsername.toLowerCase());
                            setActiveId(null);
                          }}
                          className="font-bold text-white hover:text-rose-300 cursor-pointer"
                        >
                          @{activeTrailer.creatorUsername}
                        </button>
                        {isOfficialMichTeam(activeTrailer.creatorUsername) && (
                          <span className="px-1.5 py-0.5 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] text-[9px] font-black uppercase">
                            ✓ mich.io Team
                          </span>
                        )}
                        <span>· {getSubInfo(activeTrailer.creatorUsername).count} Abo(s)</span>
                        <button
                          type="button"
                          disabled={togglingSub}
                          onClick={() => handleToggleSub(activeTrailer.creatorUsername)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase cursor-pointer inline-flex items-center gap-1 ${
                            getSubInfo(activeTrailer.creatorUsername).subscribed
                              ? 'bg-white/15 text-white border border-white/25'
                              : 'bg-rose-600 hover:bg-rose-500 text-white'
                          }`}
                        >
                          {getSubInfo(activeTrailer.creatorUsername).subscribed ? 'Abonniert ✓' : '🔔 Abonnieren'}
                        </button>
                        <span>· {new Date(activeTrailer.createdAt).toLocaleDateString('de-DE')}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(activeTrailer.id)}
                        className={`px-3.5 py-2 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                          likedIds.includes(activeTrailer.id)
                            ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                            : 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${likedIds.includes(activeTrailer.id) ? 'fill-rose-400 text-rose-400' : ''}`} />
                        <span>{activeTrailer.likes || 0}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare(activeTrailer.id)}
                        className="px-3.5 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedId === activeTrailer.id ? <Check className="w-4 h-4 text-emerald-300" /> : <Share2 className="w-4 h-4" />}
                        <span>{copiedId === activeTrailer.id ? 'Kopiert!' : 'Teilen'}</span>
                      </button>
                      {userId === activeTrailer.creatorId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTrailer(activeTrailer)}
                          className="px-3 py-2 rounded-full bg-rose-950/60 hover:bg-rose-900 border border-rose-400/50 text-rose-200 text-xs cursor-pointer"
                          title="Trailer löschen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Linked Game Card */}
                  {activeTrailer.gameSlug && (
                    <div className="p-3.5 bg-gradient-to-r from-[#16283d] to-[#111c2c] border border-[#66c0f4]/50 rounded-xl flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Gamepad2 className="w-5 h-5 text-[#66c0f4] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#66c0f4]">
                            Verlinktes Spiel
                          </div>
                          <div className="text-sm font-black text-white truncate">
                            {activeTrailer.gameTitle || activeTrailer.gameSlug}
                          </div>
                        </div>
                      </div>
                      <Link
                        href={`/games/${activeTrailer.gameSlug}`}
                        className="px-4 py-2 bg-[#5c7e10] hover:bg-[#75a114] text-white text-xs font-black uppercase rounded-lg inline-flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Jetzt spielen</span>
                      </Link>
                    </div>
                  )}

                  {activeTrailer.description && (
                    <p className="text-xs sm:text-sm text-[#cbd5e1] whitespace-pre-line bg-black/35 border border-white/10 rounded-xl p-3.5 leading-relaxed">
                      {activeTrailer.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Comments Sidebar */}
              <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#0d131d] p-4 flex flex-col gap-3">
                <div className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-rose-400" />
                  <span>Kommentare ({activeTrailer.comments?.length || 0})</span>
                </div>
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Kommentar schreiben..."
                    className="flex-1 px-3 py-2 rounded-lg bg-[#070b12] border border-white/15 focus:border-[#66c0f4] text-xs text-white outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Post
                  </button>
                </form>
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {(activeTrailer.comments || []).length === 0 ? (
                    <div className="text-xs text-[#64748b] py-6 text-center">
                      Noch keine Kommentare — schreib den ersten!
                    </div>
                  ) : (
                    (activeTrailer.comments || []).map((c) => (
                      <div key={c.id} className="bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-[#94a3b8]">
                          <strong className="text-white">@{c.author}</strong>
                          <span>{new Date(c.createdAt).toLocaleDateString('de-DE')}</span>
                        </div>
                        <p className="text-[#cbd5e1]">{c.text}</p>
                      </div>
                    ))
                  )}
                </div>
              </aside>
            </div>
          </section>
        )}

        {/* FILTER & SEARCH BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCatFilter('all')}
              className={`px-3 py-1.5 text-xs font-bold rounded-full border cursor-pointer ${
                catFilter === 'all' ? 'bg-white text-black border-white' : 'bg-[#111722] text-[#cbd5e1] border-white/15'
              }`}
            >
              Alle ({trailers.length})
            </button>
            {TRAILER_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-full border cursor-pointer ${
                  catFilter === c.id ? 'bg-white text-black border-white' : 'bg-[#111722] text-[#cbd5e1] border-white/15'
                }`}
              >
                {c.icon} {c.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8f98a0] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Trailer oder Spiel suchen..."
                className="pl-8 pr-3 py-2 rounded-lg bg-[#111722] border border-white/15 text-xs text-white outline-none focus:border-rose-400"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 rounded-lg bg-[#111722] border border-white/15 text-xs text-white outline-none"
            >
              <option value="new">Neueste</option>
              <option value="views">Meiste Aufrufe</option>
              <option value="likes">Meiste Likes</option>
            </select>
          </div>
        </div>

        {/* YOUTUBE-STYLE VIDEO GRID */}
        {loading ? (
          <div className="py-16 text-center text-sm text-[#8f98a0]">Lade Trailer...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#111722] border border-white/10 rounded-2xl p-12 text-center space-y-3">
            <div className="text-4xl">🎬</div>
            <h2 className="text-lg font-black text-white">Noch keine Trailer hochgeladen</h2>
            <p className="text-xs text-[#94a3b8]">
              Lade den allerersten Spiel-Trailer auf mich.io TV hoch und verlinke direkt dein Game!
            </p>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase rounded-lg cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Ersten Trailer hochladen</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((t) => {
              const cat = TRAILER_CATEGORIES.find((c) => c.id === t.category);
              return (
                <article
                  key={t.id}
                  onClick={() => openVideo(t)}
                  className="group bg-[#111722] border border-white/10 hover:border-rose-400/70 rounded-2xl overflow-hidden cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col"
                >
                  <div className="relative aspect-video bg-[#06090f] overflow-hidden">
                    {t.thumbnailUrl ? (
                      <img
                        src={t.thumbnailUrl}
                        alt={t.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2a0c18] to-[#0b1322] text-4xl">
                        🎬
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 flex items-center justify-center transition-colors">
                      <div className="w-12 h-12 rounded-full bg-rose-600/90 flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-white text-white ml-0.5" />
                      </div>
                    </div>
                    <span className="absolute top-2 left-2 px-2 py-0.5 bg-black/75 border border-white/15 text-[10px] font-bold text-white rounded">
                      {cat?.icon} {cat?.label}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      <h3 className="text-sm font-black text-white line-clamp-2 group-hover:text-rose-300">
                        {t.title}
                      </h3>
                      <div className="text-[11px] text-[#94a3b8] mt-1 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveChannel(t.creatorUsername.toLowerCase());
                          }}
                          className="hover:text-rose-300 font-semibold cursor-pointer"
                        >
                          @{t.creatorUsername}
                        </button>
                        {t.gameTitle && (
                          <span className="text-[#66c0f4] font-semibold truncate">
                            · 🎮 {t.gameTitle}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#94a3b8] pt-2 border-t border-white/10">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> {t.views || 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5" /> {t.likes || 0}
                      </span>
                      <span>{new Date(t.createdAt).toLocaleDateString('de-DE')}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* UPLOAD MODAL */}
        {uploadOpen && (
          <div className="fixed inset-0 z-[140] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleUploadSubmit}
              className="w-full max-w-xl bg-[#0e1522] border border-rose-500/50 rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-3.5 bg-[#09111c] border-b border-white/10 flex items-center justify-between">
                <div className="font-black text-white text-base flex items-center gap-2">
                  <Tv className="w-4 h-4 text-rose-400" />
                  <span>Trailer auf mich.io TV hochladen</span>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">
                    Titel *
                  </label>
                  <input
                    type="text"
                    required
                    value={uTitle}
                    onChange={(e) => setUTitle(e.target.value)}
                    placeholder="z. B. MineBlock Season 10 — Offizieller Trailer"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b12] border border-white/15 text-xs text-white outline-none"
                  />
                </div>

                {/* VIDEO FILE PICKER */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold uppercase text-[#94a3b8]">
                    Videodatei durchsuchen (.mp4 / .webm · bis 15 MB, größer per YouTube-Link)
                  </label>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setUVideoFile(f);
                        setUVideoUrl('');
                      }
                    }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => videoInputRef.current?.click()}
                      className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>{uVideoFile ? uVideoFile.name : 'Video durchsuchen'}</span>
                    </button>
                    {uVideoFile && (
                      <button
                        type="button"
                        onClick={() => setUVideoFile(null)}
                        className="px-3 py-2 rounded-xl bg-white/10 text-xs text-white cursor-pointer"
                      >
                        Entfernen
                      </button>
                    )}
                  </div>
                  <input
                    type="url"
                    value={uVideoUrl}
                    disabled={Boolean(uVideoFile)}
                    onChange={(e) => setUVideoUrl(e.target.value)}
                    placeholder="Oder YouTube-Link / direkte MP4-URL einfügen..."
                    className="w-full px-3.5 py-2 rounded-xl bg-[#070b12] border border-white/15 text-xs text-white outline-none disabled:opacity-40"
                  />
                </div>

                {/* THUMBNAIL FILE PICKER */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold uppercase text-[#94a3b8]">
                    Thumbnail (optional — leer = Spiel-Cover)
                  </label>
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleThumbFile}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => thumbInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-[#66c0f4]" />
                      <span>Thumbnail durchsuchen</span>
                    </button>
                    {uThumbUrl && (
                      <span className="text-[11px] font-bold text-emerald-300">✓ Bild geladen</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">
                      Kategorie
                    </label>
                    <select
                      value={uCat}
                      onChange={(e) => setUCat(e.target.value as TrailerCategory)}
                      className="w-full px-3 py-2 rounded-xl bg-[#070b12] border border-white/15 text-xs text-white outline-none"
                    >
                      {TRAILER_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.icon} {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">
                      Spiel verlinken
                    </label>
                    <select
                      value={uGameSlug}
                      onChange={(e) => setUGameSlug(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#070b12] border border-white/15 text-xs text-white outline-none"
                    >
                      <option value="">— Kein Spiel verlinkt —</option>
                      {games.map((g) => (
                        <option key={g.id} value={g.slug}>
                          🎮 {g.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">
                    Beschreibung
                  </label>
                  <textarea
                    rows={3}
                    value={uDesc}
                    onChange={(e) => setUDesc(e.target.value)}
                    placeholder="Worum geht's im Trailer? Features, Release-Datum..."
                    className="w-full px-3.5 py-2 rounded-xl bg-[#070b12] border border-white/15 text-xs text-white outline-none"
                  />
                </div>

                {uProgress && (
                  <div className="text-xs font-bold text-[#66c0f4]">{uProgress}</div>
                )}
              </div>

              <div className="px-5 py-3.5 bg-[#09111c] border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="px-4 py-2 rounded-lg bg-white/10 text-white text-xs font-bold cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-black uppercase cursor-pointer"
                >
                  {uploading ? 'Lädt hoch...' : '🎬 Veröffentlichen'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
