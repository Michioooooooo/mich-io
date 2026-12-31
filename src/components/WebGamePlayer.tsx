'use client';

import { useState, useRef, useEffect } from 'react';
import JSZip from 'jszip';
import {
  Play,
  Maximize2,
  Minimize2,
  RotateCcw,
  ExternalLink,
  Gamepad2,
  Power,
  Clock,
  Monitor,
  Trophy,
  Sparkles,
  Keyboard,
  Tv,
  CreditCard,
  Loader2,
  AlertTriangle,
  ShieldCheck,
  Zap,
  Cpu,
  Moon,
} from 'lucide-react';
import { unlockAchievement, recordGamePlayed } from '@/lib/achievementsStore';
import { recordGamePlayStart, recordGamePlaySeconds, isPremiumUser, isStudioVipUser } from '@/lib/premiumStore';
import { pushPublicGameAnalytics, updatePublicLivePlayers } from '@/lib/publicAnalyticsStore';
import { hasCrtFilterUnlocked, getCoinsBalance } from '@/lib/coinsStore';
import { getOwnedDlcIds } from '@/lib/dlcStore';
import { getSubscribedWorkshopItemsForGame } from '@/lib/workshopStore';
import {
  getLocalTournamentsForGame,
  submitTournamentScore,
} from '@/lib/tournamentsStore';
import { getLibraryState } from '@/lib/libraryStore';
import {
  getPendingCurrencyOrders,
  markCurrencyOrderDelivered,
} from '@/lib/inGameCurrencyStore';
import { createClient } from '@/lib/supabase/client';
import {
  detectExternalFileHoster,
  fetchZipBufferSmart,
  getItchIoInfo,
  isChunkedBuildUrl,
  triggerSmartBuildDownload,
} from '@/lib/buildUrlHelper';
import { updateMyPlayingPresence } from '@/lib/friendsStore';
import {
  DEFAULT_LOADER_CONFIG,
  GameLoaderConfig,
  fetchGameLoaderConfig,
  getLocalLoaderConfig,
} from '@/lib/loaderConfigStore';

interface WebGamePlayerProps {
  gameId?: string;
  fileId: string;
  fileUrl?: string;
  gameTitle: string;
  gameSlug?: string;
  accentColor?: string;
  coverUrl?: string | null;
  tagline?: string | null;
  version?: string | null;
  isDemoMode?: boolean;
  hasFullVersion?: boolean;
  priceLabel?: string;
  onRequestUpgrade?: () => void;
}

const MIME_MAP: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  htm: 'text/html; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  mjs: 'application/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  wasm: 'application/wasm',
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
};

export default function WebGamePlayer({
  gameId,
  fileId,
  fileUrl,
  gameTitle,
  gameSlug = '',
  accentColor = '#fa5c5c',
  coverUrl = null,
  tagline = null,
  version = null,
  isDemoMode = false,
  hasFullVersion = true,
  priceLabel = '',
  onRequestUpgrade,
}: WebGamePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTheater, setIsTheater] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [crtUnlocked, setCrtUnlocked] = useState(false);
  const [crtEnabled, setCrtEnabled] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [loadingGame, setLoadingGame] = useState(false);
  const [loadingProgressMsg, setLoadingProgressMsg] = useState('Entpacke Game-Archiv & initialisiere HTML5-Runtime');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaderCfg, setLoaderCfg] = useState<GameLoaderConfig>(DEFAULT_LOADER_CONFIG);
  const [tipIndex, setTipIndex] = useState(0);
  const blobUrlsRef = useRef<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const keyId = gameId || fileId.replace(/-dev$|-public$/, '');
    if (!keyId) return;
    setLoaderCfg(getLocalLoaderConfig(keyId));
    try {
      const sb = createClient();
      fetchGameLoaderConfig(sb, keyId).then((cfg) => setLoaderCfg(cfg));
    } catch {}
    const onCfg = () => setLoaderCfg(getLocalLoaderConfig(keyId));
    window.addEventListener('mich-loader-config-updated', onCfg);
    return () => window.removeEventListener('mich-loader-config-updated', onCfg);
  }, [gameId, fileId]);

  useEffect(() => {
    if (!loadingGame || !loaderCfg.enabled || loaderCfg.tips.length <= 1) return;
    const t = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % loaderCfg.tips.length);
    }, 3200);
    return () => window.clearInterval(t);
  }, [loadingGame, loaderCfg.enabled, loaderCfg.tips.length]);

  useEffect(() => {
    const syncCrt = () => setCrtUnlocked(hasCrtFilterUnlocked());
    syncCrt();
    window.addEventListener('mich-coins-updated', syncCrt);
    return () => window.removeEventListener('mich-coins-updated', syncCrt);
  }, []);

  const itchInfo = getItchIoInfo(fileUrl);
  const gameUrl = resolvedUrl || (itchInfo.isItch ? itchInfo.url : fileUrl) || `/api/play/${fileId}/index.html`;

  useEffect(() => {
    const cleanupBlobs = () => {
      for (const u of blobUrlsRef.current) {
        try {
          URL.revokeObjectURL(u);
        } catch {}
      }
      blobUrlsRef.current = [];
    };

    if (!isPlaying) {
      cleanupBlobs();
      setResolvedUrl(null);
      setLoadError(null);
      return;
    }

    if (!fileUrl) {
      setResolvedUrl(`/api/play/${fileId}/index.html`);
      return;
    }

    if (itchInfo.isItch) {
      setLoadingGame(false);
      setLoadError(null);
      if (itchInfo.canEmbed) {
        setResolvedUrl(itchInfo.url);
      } else {
        setResolvedUrl(null);
      }
      return;
    }

    const cleanLower = fileUrl.split('?')[0].toLowerCase();
    if (cleanLower.endsWith('.html') || cleanLower.endsWith('.htm')) {
      setResolvedUrl(fileUrl);
      return;
    }

    const hoster = detectExternalFileHoster(fileUrl);
    if (hoster) {
      setLoadingGame(false);
      setLoadError(
        `${hoster}-Links sind Download-Seiten ohne Browser-CORS-Freigabe und können nicht direkt im Browser entpackt werden. Bitte lade die ZIP unten herunter oder lade die .zip im Entwickler-Studio direkt hoch (max. 50 MB).`
      );
      return;
    }

    let cancelled = false;
    setLoadingGame(true);
    setLoadError(null);

    (async () => {
      try {
        const { buffer: buf } = await fetchZipBufferSmart(fileUrl, (msg) => {
          if (!cancelled) setLoadingProgressMsg(msg);
        });
        if (!cancelled) setLoadingProgressMsg('Entpacke Game-Archiv & initialisiere HTML5-Runtime');
        const zip = await JSZip.loadAsync(buf);

        const entries = Object.values(zip.files).filter((f) => !f.dir);
        const indexEntry =
          entries.find((e) => e.name.toLowerCase() === 'index.html') ||
          entries.find((e) => e.name.toLowerCase().endsWith('/index.html'));

        if (!indexEntry) {
          throw new Error('Keine index.html im HTML5-ZIP-Paket gefunden.');
        }

        const rootPrefix = indexEntry.name.includes('/')
          ? indexEntry.name.slice(0, indexEntry.name.lastIndexOf('/') + 1)
          : '';

        const assetMap = new Map<string, string>();
        for (const entry of entries) {
          if (entry === indexEntry) continue;
          const relPath =
            rootPrefix && entry.name.startsWith(rootPrefix)
              ? entry.name.slice(rootPrefix.length)
              : entry.name;
          const ext = relPath.split('.').pop()?.toLowerCase() || '';
          const mime = MIME_MAP[ext] || 'application/octet-stream';
          const data = await entry.async('uint8array');
          const blobUrl = URL.createObjectURL(new Blob([data], { type: mime }));
          blobUrlsRef.current.push(blobUrl);
          assetMap.set(relPath.replace(/^\.\//, ''), blobUrl);
        }

        let html = await indexEntry.async('string');
        for (const [relPath, blobUrl] of assetMap.entries()) {
          const escaped = relPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          html = html.replace(
            new RegExp(`(["'(])(?:\\.\\/)?${escaped}(["')])`, 'g'),
            `$1${blobUrl}$2`
          );
        }

        const htmlBlobUrl = URL.createObjectURL(
          new Blob([html], { type: 'text/html; charset=utf-8' })
        );
        blobUrlsRef.current.push(htmlBlobUrl);

        if (!cancelled) {
          setResolvedUrl(htmlBlobUrl);
        }
      } catch (err: any) {
        if (!cancelled) {
          const rawMsg = String(err?.message || '');
          let friendlyMsg = rawMsg || 'Das Browser-Spiel konnte nicht geladen oder entpackt werden.';
          if (/failed to fetch|networkerror|cors/i.test(rawMsg)) {
            friendlyMsg =
              'Der externe Link blockiert den direkten Browser-Zugriff (CORS). Lade das Spiel stattdessen über den Download-Button herunter oder lade die .zip direkt im Entwickler-Studio hoch.';
          } else if (/central directory|corrupted zip|not a zip/i.test(rawMsg)) {
            friendlyMsg =
              'Die verlinkte Datei ist kein gültiges ZIP-Archiv (z. B. eine MediaFire-/Download-HTML-Seite). Nutze den Download-Link oder lade die .zip direkt hoch.';
          }
          setLoadError(friendlyMsg);
        }
      } finally {
        if (!cancelled) {
          setLoadingGame(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      cleanupBlobs();
    };
  }, [isPlaying, fileId, fileUrl]);

  // Live session timer while playing
  useEffect(() => {
    if (!isPlaying) {
      setElapsedSeconds(0);
      return;
    }

    let presenceUid: string | null = null;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      presenceUid = data?.user?.id || null;
      if (presenceUid) {
        updateMyPlayingPresence(supabase, presenceUid, {
          title: gameTitle,
          slug: gameSlug || '',
        });
      }
    });

    const interval = setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next % 5 === 0) {
          recordGamePlaySeconds(gameSlug || gameTitle, 5);
        }
        if (next % 15 === 0) {
          pushPublicGameAnalytics(gameSlug || gameTitle, 0, 15);
        }
        if (next % 45 === 0 && presenceUid) {
          updateMyPlayingPresence(supabase, presenceUid, {
            title: gameTitle,
            slug: gameSlug || '',
          });
        }
        return next;
      });
    }, 1000);
    return () => {
      clearInterval(interval);
      if (presenceUid) {
        updateMyPlayingPresence(supabase, presenceUid, null);
      }
    };
  }, [isPlaying, gameSlug, gameTitle]);

  // Listen for in-game achievement unlock & auth user requests via postMessage
  const sendAuthToIframe = async () => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      const supabase = createClient();
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      if (!user) {
        iframeRef.current.contentWindow.postMessage({ type: 'MICH_AUTH_USER', user: null }, '*');
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('username, display_name, avatar_url')
        .eq('id', user.id)
        .single();

      iframeRef.current.contentWindow.postMessage(
        {
          type: 'MICH_AUTH_USER',
          user: {
            id: user.id,
            email: user.email,
            username: profile?.username || user.email?.split('@')[0] || 'player',
            displayName: profile?.display_name || profile?.username || 'Player',
            avatarUrl: profile?.avatar_url || null,
            isPro: isPremiumUser(),
            isStudioVip: isStudioVipUser(),
            coins: getCoinsBalance(),
            ownedDlcIds: getOwnedDlcIds(),
            disabledDlcIds: getLibraryState().disabledDlcIds,
            enabledDlcIds: getOwnedDlcIds().filter(
              (id) => !getLibraryState().disabledDlcIds.includes(id)
            ),
          },
        },
        '*'
      );
    } catch {}
  };

  const sendOwnershipToIframe = () => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      const ownedDlcIds = getOwnedDlcIds();
      const disabledDlcIds = getLibraryState().disabledDlcIds;
      const enabledDlcIds = ownedDlcIds.filter((id) => !disabledDlcIds.includes(id));
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'MICH_OWNERSHIP_STATUS',
          hasFullVersion: Boolean(hasFullVersion),
          isDemoMode: Boolean(isDemoMode && !hasFullVersion),
          isPro: isPremiumUser(),
          isStudioVip: isStudioVipUser(),
          coins: getCoinsBalance(),
          ownedDlcIds,
          enabledDlcIds,
          disabledDlcIds,
          gameSlug,
        },
        '*'
      );
    } catch {}
  };

  const sendWorkshopToIframe = () => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      const items = getSubscribedWorkshopItemsForGame(gameSlug || '');
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'MICH_WORKSHOP_STATUS',
          gameSlug,
          subscribedIds: items.map((i) => i.id),
          items: items.map((i) => ({
            id: i.id,
            title: i.title,
            category: i.category,
            version: i.version,
            author: i.author,
            previewUrl: i.previewUrl || null,
            downloadUrl: i.downloadUrl || null,
          })),
        },
        '*'
      );
    } catch {}
  };

  const sendTournamentsToIframe = () => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      const list = getLocalTournamentsForGame(gameSlug || '');
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'MICH_TOURNAMENTS_STATUS',
          gameSlug,
          tournaments: list.map((t) => ({
            id: t.id,
            title: t.title,
            rewardType: t.rewardType,
            prizePoolCoins: t.prizePoolCoins,
            rewardText: t.rewardText,
            startsAt: t.startsAt,
            endsAt: t.endsAt,
          })),
        },
        '*'
      );
    } catch {}
  };

  useEffect(() => {
    sendOwnershipToIframe();
    sendWorkshopToIframe();
    sendTournamentsToIframe();
    const syncDlc = () => sendOwnershipToIframe();
    const syncWorkshop = () => sendWorkshopToIframe();
    const syncCups = () => sendTournamentsToIframe();
    window.addEventListener('mich-dlc-updated', syncDlc);
    window.addEventListener('mich-library-updated', syncDlc);
    window.addEventListener('mich-workshop-updated', syncWorkshop);
    window.addEventListener('mich-tournaments-updated', syncCups);
    return () => {
      window.removeEventListener('mich-dlc-updated', syncDlc);
      window.removeEventListener('mich-library-updated', syncDlc);
      window.removeEventListener('mich-workshop-updated', syncWorkshop);
      window.removeEventListener('mich-tournaments-updated', syncCups);
    };
  }, [hasFullVersion, isDemoMode, gameSlug]);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'UNLOCK_ACHIEVEMENT' && e.data.achievementId) {
        const fallback = e.data.details || {
          title: e.data.title,
          description: e.data.description,
          icon: e.data.icon,
          rarity: e.data.rarity,
          xp: e.data.xp,
          gameSlug,
          gameTitle,
        };
        unlockAchievement(e.data.achievementId, fallback);
      } else if (e.data && e.data.type === 'GET_AUTH_USER') {
        sendAuthToIframe();
        sendOwnershipToIframe();
        sendWorkshopToIframe();
      } else if (e.data && e.data.type === 'MICH_CHECK_WORKSHOP') {
        sendWorkshopToIframe();
      } else if (e.data && e.data.type === 'MICH_CHECK_TOURNAMENTS') {
        sendTournamentsToIframe();
      } else if (
        e.data &&
        e.data.type === 'MICH_SUBMIT_TOURNAMENT_SCORE' &&
        e.data.tournamentId
      ) {
        const sb = createClient();
        sb.auth.getUser().then(({ data }) => {
          const u = data?.user;
          const uid = u?.id || 'guest-ingame';
          const uname =
            u?.user_metadata?.display_name || u?.email?.split('@')[0] || 'Spieler';
          submitTournamentScore(
            sb,
            String(e.data.tournamentId),
            uid,
            uname,
            Number(e.data.score)
          ).then((res) => {
            iframeRef.current?.contentWindow?.postMessage(
              {
                type: 'MICH_TOURNAMENT_SCORE_SAVED',
                tournamentId: String(e.data.tournamentId),
                score: Number(e.data.score),
                ok: res.ok,
                isNewBest: res.isNewBest,
              },
              '*'
            );
          });
        });
      } else if (e.data && (e.data.type === 'MICH_CHECK_OWNERSHIP' || e.data.type === 'MICH_CHECK_DLCS')) {
        sendOwnershipToIframe();
        sendWorkshopToIframe();
      } else if (e.data && e.data.type === 'MICH_CHECK_CURRENCY') {
        const pending = getPendingCurrencyOrders();
        pending.forEach((order) => {
          iframeRef.current?.contentWindow?.postMessage(
            {
              type: 'MICH_CURRENCY_GRANT',
              orderId: order.id,
              packId: order.pack_id,
              currencyName: order.currency_name,
              currencyIcon: order.currency_icon,
              amount: order.amount,
            },
            '*'
          );
        });
      } else if (e.data && e.data.type === 'MICH_CURRENCY_ACK' && e.data.orderId) {
        markCurrencyOrderDelivered(String(e.data.orderId));
      } else if (
        e.data &&
        (e.data.type === 'MICH_OPEN_CHECKOUT' || e.data.type === 'MICH_UPGRADE_FULL_VERSION')
      ) {
        onRequestUpgrade?.();
      } else if (e.data && e.data.type === 'MICH_SET_LIVE_PLAYERS') {
        const count = Number(e.data.players ?? e.data.count ?? 0);
        const bots = Number(e.data.bots ?? 0);
        updatePublicLivePlayers(gameSlug || gameTitle, count, bots);
      } else if (e.data && e.data.type === 'MICH_ADD_PLAYS') {
        const addCount = Math.max(1, Math.min(100, Math.round(Number(e.data.count || 1))));
        pushPublicGameAnalytics(gameSlug || gameTitle, addCount, 0);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [gameSlug, gameTitle, hasFullVersion, isDemoMode, onRequestUpgrade]);

  const formatPlaytime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleStartGame = () => {
    setIsPlaying(true);
    recordGamePlayStart(gameSlug || gameTitle);
    pushPublicGameAnalytics(gameSlug || gameTitle, 1, 0);

    // 1. Unlock first game achievement
    unlockAchievement('play-first-game');

    // 2. Record game slug for multi-game achievement
    if (gameSlug) {
      recordGamePlayed(gameSlug);
    }

    // 3. Unlock game-specific starter achievement
    const lowerTitle = gameTitle.toLowerCase();
    const lowerSlug = gameSlug.toLowerCase();

    if (lowerTitle.includes('mineblock') || lowerSlug.includes('mineblock')) {
      unlockAchievement('mineblock-run');
    } else if (lowerTitle.includes('figurenstars') || lowerSlug.includes('figurenstars')) {
      unlockAchievement('figurenstars-run');
    } else if (lowerTitle.includes('cookie') || lowerSlug.includes('cookie')) {
      unlockAchievement('cookie-first');
    }

    // 4. Night-owl achievement check (between 22:00 and 05:00)
    const currentHour = new Date().getHours();
    if (currentHour >= 22 || currentHour < 5) {
      unlockAchievement('night-owl');
    }
  };

  const handleStopGame = () => {
    setIsPlaying(false);
    setIsTheater(false);
    setIsFocusMode(false);
  };

  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      containerRef.current.requestFullscreen();
      unlockAchievement('fullscreen-master');
    }
  };

  const handleReload = () => {
    if (iframeRef.current) {
      iframeRef.current.src = gameUrl;
      setElapsedSeconds(0);
    }
  };

  return (
    <>
      {isFocusMode && (
        <div
          onClick={() => setIsFocusMode(false)}
          className="fixed inset-0 z-40 bg-black/85 backdrop-blur-sm transition-opacity"
        />
      )}

      <div
        ref={containerRef}
        style={{
          boxShadow: isPlaying
            ? `0 24px 80px rgba(0,0,0,0.85), 0 0 40px ${accentColor}22`
            : `0 24px 70px rgba(0,0,0,0.75)`,
        }}
        className={`relative game-card-theme bg-[#080811]/95 border border-white/15 rounded-3xl overflow-hidden flex flex-col transition-all duration-300 ${
          isFocusMode ? 'z-50 ring-2 ring-white/25' : ''
        } ${isTheater ? 'ring-2 ring-white/20' : ''}`}
      >
        {/* Next-Gen Cockpit HUD Bar */}
        <div className="bg-gradient-to-r from-[#0e0e19] via-[#121222] to-[#0e0e19] backdrop-blur-xl border-b border-white/10 px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-xs text-zinc-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              style={{
                backgroundColor: `${accentColor}22`,
                borderColor: `${accentColor}55`,
                boxShadow: isPlaying ? `0 0 14px ${accentColor}45` : undefined,
              }}
              className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-all"
            >
              <Gamepad2 className="w-4 h-4" style={{ color: accentColor }} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black text-white truncate max-w-[150px] sm:max-w-xs">
                  {gameTitle}
                </span>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                    itchInfo.isItch
                      ? 'bg-[#fa5c5c]/20 text-[#ff9b9b] border-[#fa5c5c]/40'
                      : 'bg-white/[0.08] text-zinc-200 border-white/10'
                  }`}
                >
                  <Cpu className={`w-3 h-3 ${itchInfo.isItch ? 'text-[#fa5c5c]' : 'text-sky-400'}`} />
                  <span>
                    {itchInfo.canEmbed
                      ? 'itch.io Embed'
                      : itchInfo.isItch
                      ? 'itch.io Link'
                      : 'Cloud HTML5'}
                  </span>
                </span>
                {version && (
                  <span className="hidden md:inline-block text-[10px] font-mono bg-black/50 px-2 py-0.5 rounded-lg text-zinc-400 border border-white/10">
                    {version}
                  </span>
                )}
              </div>
            </div>

            {isPlaying && (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-1 rounded-full shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>LIVE</span>
                <span className="text-zinc-200 font-mono ml-0.5 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-emerald-300" />
                  {formatPlaytime(elapsedSeconds)}
                </span>
              </span>
            )}
          </div>

          {/* Cockpit Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isDemoMode && !hasFullVersion && onRequestUpgrade && (
              <button
                type="button"
                onClick={onRequestUpgrade}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-black font-black rounded-xl text-[11px] shadow-md cursor-pointer transition-all"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Vollversion{priceLabel ? ` (${priceLabel})` : ''}</span>
              </button>
            )}

            {isPlaying ? (
              <>
                <button
                  onClick={handleReload}
                  title="Spiel neu starten"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/[0.06] hover:bg-white/15 rounded-xl text-zinc-200 hover:text-white transition-colors border border-white/10 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline font-bold">Neustart</span>
                </button>

                {crtUnlocked && (
                  <button
                    onClick={() => setCrtEnabled(!crtEnabled)}
                    title="Retro CRT-Filter umschalten"
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-colors border cursor-pointer ${
                      crtEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-white/[0.06] hover:bg-white/15 text-zinc-300 hover:text-white border-white/10'
                    }`}
                  >
                    <Tv className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline font-bold">CRT</span>
                  </button>
                )}

                <button
                  onClick={() => setIsFocusMode(!isFocusMode)}
                  title="Fokus-Modus (Hintergrund abdunkeln)"
                  className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-colors border cursor-pointer ${
                    isFocusMode
                      ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/40'
                      : 'bg-white/[0.06] hover:bg-white/15 text-zinc-300 hover:text-white border-white/10'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline font-bold">Fokus</span>
                </button>

                <button
                  onClick={() => setIsTheater(!isTheater)}
                  title={isTheater ? 'Standard-Größe' : 'Kino-Modus'}
                  className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-colors border cursor-pointer ${
                    isTheater
                      ? 'bg-white/20 text-white border-white/30'
                      : 'bg-white/[0.06] hover:bg-white/15 text-zinc-300 hover:text-white border-white/10'
                  }`}
                >
                  {isTheater ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Monitor className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden xl:inline font-bold">
                    {isTheater ? 'Standard' : 'Kino'}
                  </span>
                </button>

                <a
                  href={gameUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="In neuem Tab öffnen"
                  className="p-2 bg-white/[0.06] hover:bg-white/15 rounded-xl text-zinc-300 hover:text-white transition-colors border border-white/10"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  onClick={handleFullscreen}
                  title="Vollbildmodus"
                  style={{ backgroundColor: `${accentColor}25`, borderColor: `${accentColor}55` }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white font-black border hover:brightness-125 transition-all cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Vollbild</span>
                </button>

                <button
                  onClick={handleStopGame}
                  title="Spiel beenden"
                  className="p-2 bg-red-500/15 hover:bg-red-500/30 text-red-400 hover:text-red-300 rounded-xl border border-red-500/30 transition-colors cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300/90 font-bold bg-emerald-500/10 border border-emerald-400/25 px-2.5 py-1 rounded-full">
                <Zap className="w-3 h-3" />
                <span className="hidden sm:inline">Instant-Launch bereit</span>
              </span>
            )}
          </div>
        </div>

        {/* Stage Area: Cinematic Launchpad vs Active Game Frame */}
        <div
          className={`relative w-full bg-[#05050a] flex items-center justify-center overflow-hidden transition-all duration-300 ${
            isTheater ? 'aspect-[16/9] min-h-[560px] max-h-[84vh]' : 'aspect-[16/10] sm:aspect-[16/9]'
          }`}
        >
          {!isPlaying ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 sm:p-10 text-center overflow-hidden">
              {/* Backdrop */}
              {coverUrl ? (
                <>
                  <img
                    src={coverUrl}
                    alt={gameTitle}
                    className="absolute inset-0 w-full h-full object-cover scale-105 opacity-40 blur-[4px]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#06060c] via-[#07070f]/75 to-[#06060c]/50" />
                </>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#16162b] via-[#0b0b16] to-[#06060b]" />
              )}

              {/* Subtle Cyber Scan Grid */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />

              {/* Launchpad Card */}
              <div className="relative z-10 flex flex-col items-center max-w-2xl mx-auto space-y-5">
                {coverUrl && (
                  <div className="hidden sm:block w-24 h-16 rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl">
                    <img src={coverUrl} alt={gameTitle} className="w-full h-full object-cover" />
                  </div>
                )}

                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] font-black uppercase tracking-wider text-zinc-200 shadow-lg">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {itchInfo.canEmbed
                      ? 'itch.io Live-Embed • Direkt im Browser spielbar'
                      : itchInfo.isItch
                      ? 'Offizieller itch.io Release • Direkt starten'
                      : 'Zero-Install Cloud Player • Sofort spielbar'}
                  </span>
                </div>

                <div className="space-y-2">
                  <h2 className="text-3xl sm:text-5xl font-black text-white drop-shadow-2xl game-title-custom tracking-tight">
                    {gameTitle}
                  </h2>
                  {tagline && (
                    <p className="text-xs sm:text-sm text-zinc-300 max-w-lg mx-auto drop-shadow line-clamp-2">
                      {tagline}
                    </p>
                  )}
                </div>

                {/* Massive 3D Glowing Run CTA */}
                {itchInfo.isItch && !itchInfo.canEmbed ? (
                  <div className="flex flex-col items-center gap-3">
                    <a
                      href={itchInfo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        recordGamePlayStart(gameSlug || gameTitle);
                        pushPublicGameAnalytics(gameSlug || gameTitle, 1, 0);
                        unlockAchievement('play-first-game');
                        if (gameSlug) recordGamePlayed(gameSlug);
                      }}
                      style={{
                        backgroundColor: '#fa5c5c',
                        boxShadow: '0 0 50px rgba(250,92,92,0.55), 0 12px 30px rgba(0,0,0,0.5)',
                      }}
                      className="group relative px-10 py-4 rounded-2xl text-white font-black text-base sm:text-lg flex items-center gap-3.5 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer border border-white/30"
                    >
                      <span className="w-9 h-9 rounded-xl bg-black/25 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <ExternalLink className="w-5 h-5" />
                      </span>
                      <span className="tracking-wide">AUF ITCH.IO SPIELEN ↗</span>
                    </a>
                    <span className="text-[11px] text-zinc-400 max-w-md bg-black/45 px-3 py-1.5 rounded-xl border border-white/10">
                      💡 Direkt im mich.io-Player einbetten? Im Dev Studio den itch.io Embed-Link (
                      <code className="text-zinc-200">itch.io/embed-upload/...</code>) einfügen.
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={handleStartGame}
                    style={{
                      backgroundColor: accentColor,
                      boxShadow: `0 0 50px ${accentColor}75, 0 12px 30px rgba(0,0,0,0.5)`,
                    }}
                    className="group relative px-10 py-4 rounded-2xl text-white font-black text-base sm:text-lg flex items-center gap-3.5 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer border border-white/30"
                  >
                    <span className="w-9 h-9 rounded-xl bg-black/25 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Play className="w-5 h-5 fill-white ml-0.5" />
                    </span>
                    <span className="tracking-wide">RUN GAME</span>
                  </button>
                )}

                {/* Quick Specs Strip */}
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 text-[11px] text-zinc-200 font-semibold">
                  <span className="inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-xl">
                    <Keyboard className="w-3.5 h-3.5 text-sky-400" />
                    Tastatur &amp; Maus
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-xl">
                    <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                    Kino &amp; Vollbild
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-xl">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    Trophäen &amp; XP
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-xl">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                    Sichere Sandbox
                  </span>
                </div>
              </div>
            </div>
          ) : loadingGame ? (
            (() => {
              const effAccent = loaderCfg.enabled && loaderCfg.accentColor ? loaderCfg.accentColor : accentColor;
              const effBg = loaderCfg.enabled && loaderCfg.bgImageUrl ? loaderCfg.bgImageUrl : coverUrl;
              const effGrid = loaderCfg.enabled ? loaderCfg.showCyberGrid : true;
              const effSub =
                loaderCfg.enabled && loaderCfg.subtitle
                  ? loaderCfg.subtitle
                  : loadingProgressMsg || 'Initialisiere Cloud-Sandbox...';
              const activeTip =
                loaderCfg.enabled && loaderCfg.tips.length > 0
                  ? loaderCfg.tips[tipIndex % loaderCfg.tips.length]
                  : null;
              return (
                <div className="relative w-full h-full min-h-[420px] flex items-center justify-center overflow-hidden bg-[#060a12] p-6">
                  {/* Blurred Cover Backdrop */}
                  {effBg && (
                    <img
                      src={effBg}
                      alt=""
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-30"
                    />
                  )}
                  {/* Dark Vignette + Subtle Cyber Grid */}
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(15,23,42,0.35)_0%,rgba(5,9,18,0.92)_75%)]" />
                  {effGrid && (
                    <div
                      className="pointer-events-none absolute inset-0 opacity-20"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
                        backgroundSize: '32px 32px',
                      }}
                    />
                  )}
                  {/* Pulsing Accent Aura */}
                  <div
                    className="pointer-events-none absolute w-[420px] h-[420px] rounded-full blur-[110px] opacity-25 animate-pulse"
                    style={{ backgroundColor: effAccent }}
                  />

                  {/* Floating Glass Launch Card */}
                  <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#0b1220]/85 backdrop-blur-xl border border-white/15 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.75)] flex flex-col items-center text-center gap-5">
                    {/* Dual-Ring Loader + Game Thumbnail */}
                    <div className="relative w-24 h-24 flex items-center justify-center">
                      <div
                        className="absolute inset-0 rounded-full border-2 border-transparent animate-spin"
                        style={{
                          borderTopColor: effAccent,
                          borderRightColor: `${effAccent}66`,
                          animationDuration: '1.15s',
                        }}
                      />
                      <div
                        className="absolute inset-2 rounded-full border-2 border-transparent animate-spin"
                        style={{
                          borderBottomColor: '#ffffffcc',
                          borderLeftColor: 'rgba(255,255,255,0.2)',
                          animationDirection: 'reverse',
                          animationDuration: '1.8s',
                        }}
                      />
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#121c2e] border border-white/20 flex items-center justify-center shadow-lg">
                        {coverUrl ? (
                          <img src={coverUrl} alt={gameTitle} className="w-full h-full object-cover" />
                        ) : (
                          <Gamepad2 className="w-7 h-7" style={{ color: effAccent }} />
                        )}
                      </div>
                    </div>

                    {/* Title & Status */}
                    <div className="space-y-1.5 w-full">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/15 text-[10px] font-black uppercase tracking-[0.16em] text-zinc-200">
                        <span
                          className="w-1.5 h-1.5 rounded-full animate-pulse"
                          style={{ backgroundColor: effAccent }}
                        />
                        <span>Cloud HTML5</span>
                        {version && <span className="text-zinc-400 font-mono">· {version}</span>}
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight truncate">
                        {gameTitle}
                      </h3>
                      <p className="text-xs font-medium text-zinc-300 min-h-[18px]">
                        {effSub}
                      </p>
                    </div>

                    {/* Animated Progress Bar */}
                    <div className="w-full space-y-2">
                      <div className="relative w-full h-2.5 rounded-full bg-black/60 border border-white/10 overflow-hidden">
                        <div
                          className="h-full w-3/4 rounded-full animate-pulse"
                          style={{
                            background: `linear-gradient(90deg, ${effAccent}99 0%, ${effAccent} 60%, #ffffff 100%)`,
                            boxShadow: `0 0 18px ${effAccent}aa`,
                          }}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                        <span className="inline-flex items-center justify-center gap-1 text-emerald-300">
                          <Zap className="w-3 h-3" /> Archiv
                        </span>
                        <span className="inline-flex items-center justify-center gap-1 text-white animate-pulse">
                          <Cpu className="w-3 h-3" style={{ color: effAccent }} /> Sandbox
                        </span>
                        <span className="inline-flex items-center justify-center gap-1">
                          <Sparkles className="w-3 h-3" /> Launch
                        </span>
                      </div>
                    </div>

                    {/* Optional Custom Dev Tip */}
                    {activeTip && (
                      <div className="w-full px-3 py-2 rounded-xl bg-amber-400/10 border border-amber-300/35 text-[11px] font-semibold text-amber-200">
                        💡 Tipp: {activeTip}
                      </div>
                    )}

                    {/* Mini Badges */}
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[10px] font-semibold text-zinc-300">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/45 border border-white/10">
                        <ShieldCheck className="w-3 h-3 text-purple-300" />
                        Sichere Sandbox
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/45 border border-white/10">
                        <Trophy className="w-3 h-3 text-amber-300" />
                        Trophäen &amp; XP
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : loadError ? (
            <div className="flex flex-col items-center justify-center gap-3 text-center p-8 max-w-md">
              <AlertTriangle className="w-9 h-9 text-amber-400" />
              <div className="text-sm font-black text-white">
                Spiel konnte nicht im Browser gestartet werden
              </div>
              <p className="text-xs text-zinc-400">{loadError}</p>
              {fileUrl && (
                isChunkedBuildUrl(fileUrl) ? (
                  <button
                    type="button"
                    onClick={() => triggerSmartBuildDownload(fileUrl, `${gameTitle || 'game'}.zip`)}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
                  >
                    ZIP stattdessen herunterladen
                  </button>
                ) : (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                  >
                    ZIP stattdessen herunterladen
                  </a>
                )
              )}
            </div>
          ) : (
            <div className="relative w-full h-full">
              <iframe
                ref={iframeRef}
                src={gameUrl}
                title={gameTitle}
                onLoad={() => {
                  sendAuthToIframe();
                  sendOwnershipToIframe();
                }}
                className="w-full h-full border-0 bg-black"
                allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope; clipboard-write"
                sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups allow-popups-to-escape-sandbox"
              />
              {crtEnabled && (
                <div className="crt-scanlines absolute inset-0 z-20 pointer-events-none" />
              )}
            </div>
          )}
        </div>

        {/* Bottom Telemetry Strip when active */}
        {isPlaying && !loadingGame && !loadError && (
          <div className="bg-[#0b0b14] border-t border-white/10 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
            <span>🎮 Klicke ins Spielfeld für Tastatur- &amp; Maus-Steuerung</span>
            <span className="flex items-center gap-3">
              <span className="text-emerald-300/90 font-semibold">● Sandbox aktiv</span>
              <span className="hidden sm:inline">⏱️ Spielzeit &amp; Trophäen werden erfasst</span>
            </span>
          </div>
        )}
      </div>
    </>
  );
}
