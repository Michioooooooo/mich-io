'use client';

import { useState, useRef, useEffect } from 'react';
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
} from 'lucide-react';
import { unlockAchievement, recordGamePlayed } from '@/lib/achievementsStore';
import { recordGamePlayStart, recordGamePlaySeconds, isPremiumUser } from '@/lib/premiumStore';
import { hasCrtFilterUnlocked } from '@/lib/coinsStore';
import { createClient } from '@/lib/supabase/client';

interface WebGamePlayerProps {
  fileId: string;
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

export default function WebGamePlayer({
  fileId,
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
  const [crtUnlocked, setCrtUnlocked] = useState(false);
  const [crtEnabled, setCrtEnabled] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const syncCrt = () => setCrtUnlocked(hasCrtFilterUnlocked());
    syncCrt();
    window.addEventListener('mich-coins-updated', syncCrt);
    return () => window.removeEventListener('mich-coins-updated', syncCrt);
  }, []);

  const gameUrl = `/api/play/${fileId}/index.html`;

  // Live session timer while playing
  useEffect(() => {
    if (!isPlaying) {
      setElapsedSeconds(0);
      return;
    }
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next % 5 === 0) {
          recordGamePlaySeconds(gameSlug || gameTitle, 5);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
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
          },
        },
        '*'
      );
    } catch {}
  };

  const sendOwnershipToIframe = () => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'MICH_OWNERSHIP_STATUS',
          hasFullVersion: Boolean(hasFullVersion),
          isDemoMode: Boolean(isDemoMode && !hasFullVersion),
          gameSlug,
        },
        '*'
      );
    } catch {}
  };

  useEffect(() => {
    sendOwnershipToIframe();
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
      } else if (e.data && e.data.type === 'MICH_CHECK_OWNERSHIP') {
        sendOwnershipToIframe();
      } else if (
        e.data &&
        (e.data.type === 'MICH_OPEN_CHECKOUT' || e.data.type === 'MICH_UPGRADE_FULL_VERSION')
      ) {
        onRequestUpgrade?.();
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
    <div
      ref={containerRef}
      className={`game-card-theme bg-[#0c0c14]/90 border border-white/15 rounded-3xl overflow-hidden shadow-2xl flex flex-col transition-all duration-300 ${
        isTheater ? 'ring-2 ring-white/20 shadow-[0_0_80px_rgba(0,0,0,0.9)]' : ''
      }`}
    >
      {/* Arcade HUD Top Bar */}
      <div className="bg-[#10101a]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-xs text-zinc-300">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            style={{ backgroundColor: `${accentColor}20`, borderColor: `${accentColor}40` }}
            className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0"
          >
            <Gamepad2 className="w-4 h-4" style={{ color: accentColor }} />
          </div>
          <span className="font-bold text-white truncate max-w-[160px] sm:max-w-sm">
            {gameTitle}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-white/10 px-2 py-0.5 rounded-full text-zinc-300 border border-white/10">
            HTML5 Web
          </span>
          {version && (
            <span className="hidden md:inline-block text-[10px] font-mono bg-black/40 px-2 py-0.5 rounded text-zinc-400 border border-white/5">
              v{version}
            </span>
          )}
          {isPlaying && (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>LIVE</span>
              <span className="text-zinc-400 font-mono ml-0.5 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatPlaytime(elapsedSeconds)}
              </span>
            </span>
          )}
        </div>

        {/* HUD Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isDemoMode && !hasFullVersion && onRequestUpgrade && (
            <button
              type="button"
              onClick={onRequestUpgrade}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black rounded-lg text-[11px] shadow-md cursor-pointer transition-all"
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
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 hover:bg-white/15 rounded-lg text-zinc-300 hover:text-white transition-colors border border-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline font-semibold">Neustart</span>
              </button>

              {crtUnlocked && (
                <button
                  onClick={() => setCrtEnabled(!crtEnabled)}
                  title="Retro CRT-Filter umschalten"
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors border cursor-pointer ${
                    crtEnabled
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : 'bg-white/5 hover:bg-white/15 text-zinc-300 hover:text-white border-white/10'
                  }`}
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span className="hidden md:inline font-semibold">CRT</span>
                </button>
              )}

              <button
                onClick={() => setIsTheater(!isTheater)}
                title={isTheater ? 'Normale Ansicht' : 'Kino-Modus'}
                className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors border cursor-pointer ${
                  isTheater
                    ? 'bg-white/20 text-white border-white/30'
                    : 'bg-white/5 hover:bg-white/15 text-zinc-300 hover:text-white border-white/10'
                }`}
              >
                {isTheater ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Monitor className="w-3.5 h-3.5" />
                )}
                <span className="hidden md:inline font-semibold">
                  {isTheater ? 'Standard' : 'Kino-Modus'}
                </span>
              </button>

              <a
                href={gameUrl}
                target="_blank"
                rel="noreferrer"
                title="In neuem Tab öffnen"
                className="p-1.5 bg-white/5 hover:bg-white/15 rounded-lg text-zinc-300 hover:text-white transition-colors border border-white/10"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                onClick={handleFullscreen}
                title="Vollbildmodus"
                style={{ backgroundColor: `${accentColor}20`, borderColor: `${accentColor}50` }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-white font-bold border hover:brightness-125 transition-all cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Vollbild</span>
              </button>

              <button
                onClick={handleStopGame}
                title="Spiel beenden"
                className="p-1.5 bg-red-500/15 hover:bg-red-500/30 text-red-400 hover:text-red-300 rounded-lg border border-red-500/30 transition-colors cursor-pointer ml-1"
              >
                <Power className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <span className="text-[11px] text-zinc-400 font-medium hidden sm:inline">
              Bereit zum Starten im Browser
            </span>
          )}
        </div>
      </div>

      {/* Stage Area: Launchpad vs Active Game Frame */}
      <div
        className={`relative w-full bg-black flex items-center justify-center overflow-hidden transition-all duration-300 ${
          isTheater ? 'aspect-[16/9] min-h-[540px] max-h-[82vh]' : 'aspect-[16/10] sm:aspect-[16/9]'
        }`}
      >
        {!isPlaying ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 sm:p-10 text-center overflow-hidden">
            {/* Cinematic Blurred Cover Backdrop */}
            {coverUrl ? (
              <>
                <img
                  src={coverUrl}
                  alt={gameTitle}
                  className="absolute inset-0 w-full h-full object-cover scale-105 opacity-45 blur-[3px] transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090f] via-[#09090f]/70 to-[#09090f]/45" />
              </>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#161624] via-[#0f0f1a] to-[#08080e]" />
            )}

            {/* Launchpad Foreground Content */}
            <div className="relative z-10 flex flex-col items-center max-w-xl mx-auto">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-[11px] font-bold text-zinc-200 mb-4 shadow-lg">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Sofort im Browser spielbar • Kein Download nötig</span>
              </div>

              <h2 className="text-3xl sm:text-5xl font-black text-white drop-shadow-xl game-title-custom tracking-tight mb-2">
                {gameTitle}
              </h2>

              {tagline && (
                <p className="text-xs sm:text-sm text-zinc-300 max-w-md mb-6 drop-shadow line-clamp-2">
                  {tagline}
                </p>
              )}

              {/* Big Glowing Run Game CTA */}
              <button
                onClick={handleStartGame}
                style={{
                  backgroundColor: accentColor,
                  boxShadow: `0 0 35px ${accentColor}60`,
                }}
                className="group relative px-9 py-4 rounded-2xl text-white font-black text-base flex items-center gap-3 shadow-2xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer border border-white/25"
              >
                <span className="w-8 h-8 rounded-xl bg-black/25 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                </span>
                <span className="tracking-wide">Run Game / Jetzt spielen</span>
              </button>

              {/* Feature Pills */}
              <div className="flex flex-wrap items-center justify-center gap-3 mt-7 text-[11px] text-zinc-300">
                <span className="flex items-center gap-1.5 bg-black/45 backdrop-blur-sm border border-white/10 px-3 py-1.5 rounded-xl">
                  <Keyboard className="w-3.5 h-3.5 text-sky-400" />
                  Tastatur & Maus
                </span>
                <span className="flex items-center gap-1.5 bg-black/45 backdrop-blur-sm border border-white/10 px-3 py-1.5 rounded-xl">
                  <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                  Vollbildfähig
                </span>
                <span className="flex items-center gap-1.5 bg-black/45 backdrop-blur-sm border border-white/10 px-3 py-1.5 rounded-xl">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  Trophäen aktiv
                </span>
              </div>
            </div>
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
              sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups"
            />
            {crtEnabled && (
              <div className="crt-scanlines absolute inset-0 z-20 pointer-events-none" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
