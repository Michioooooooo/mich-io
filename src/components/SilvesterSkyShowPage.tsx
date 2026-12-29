'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AgeRatingBadge from '@/components/AgeRatingBadge';
import { addCoins, playCoinSound } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  Maximize2,
  Play,
  Sparkles,
  Trophy,
} from 'lucide-react';

const DAILY_BONUS_KEY = 'mich_silvester_sky_show_bonus_v1';
const DAILY_BONUS_COINS = 350;

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

const PATCH_NOTES = [
  {
    version: 'v1.0.0',
    date: '29.12.2026',
    badge: 'LAUNCH',
    badgeClass: 'bg-gradient-to-r from-amber-300 via-fuchsia-400 to-cyan-300 text-black border-white',
    title: '🎆 Offizieller Release von Silvester Sky-Show 2027',
    items: [
      '2D-Feuerwerks-Minigame über der mich.io Midnight-Skyline mit 2027-Neon-Schriftzug.',
      'Timing-Ring-Mechanik (PERFEKT +300), x5 Combo-Multiplikator & 2027 MEGA-SHOW Fever-Modus.',
      '60-Sekunden-Show-Runden, Rekord-Speicherung, Web-Audio-Sounds & 2 Trophäen (Silvester-Pyrotechniker & 2027 Legende).',
      '100 % Vollbild-Player & täglicher +350 🪙 Event-Bonus.',
    ],
  },
];

export default function SilvesterSkyShowPage() {
  const [playing, setPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [claimedToday, setClaimedToday] = useState(false);
  const [justClaimed, setJustClaimed] = useState(false);
  const playerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      setClaimedToday(localStorage.getItem(DAILY_BONUS_KEY) === todayKey());
    } catch {}
    const onFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement === playerRef.current));
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const handleFullscreen = () => {
    const el = playerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const handleClaimBonus = () => {
    if (claimedToday) return;
    try {
      localStorage.setItem(DAILY_BONUS_KEY, todayKey());
    } catch {}
    addCoins(DAILY_BONUS_COINS);
    playCoinSound();
    syncStateToSupabaseAccount().catch(() => {});
    setClaimedToday(true);
    setJustClaimed(true);
    setTimeout(() => setJustClaimed(false), 3000);
  };

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  const gameUrl = `${basePath}/silvester-sky-show-game.html`;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_0%,#2a104a_0%,#0c0a21_48%,#05040d_100%)] text-[#e2e8f0] py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Zurück zum Store</span>
          </Link>
          <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 bg-gradient-to-r from-amber-300 via-fuchsia-400 to-cyan-300 text-[#090614]">
            ★ SILVESTER 2027 · ORIGINALS-SEITE
          </span>
        </div>

        {/* HERO */}
        <header className="relative overflow-hidden bg-gradient-to-br from-[#190a36] via-[#0b132b] to-[#2e1e06] border-2 border-amber-300/80 p-6 sm:p-10 shadow-[0_0_60px_rgba(232,121,249,0.22),0_0_40px_rgba(251,191,36,0.2)]">
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/creator/michiooffizial"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] text-[10px] font-black uppercase tracking-wider"
                >
                  ✓ mich.io Team
                </Link>
                <span className="px-2.5 py-1 bg-fuchsia-500/25 border border-fuchsia-300/60 text-fuchsia-200 text-[10px] font-black uppercase">
                  🎆 Event-Minigame
                </span>
                <span className="px-2.5 py-1 bg-[#5c7e10]/30 border border-[#a4d007]/60 text-[#beee11] text-[10px] font-black uppercase">
                  100 % Gratis
                </span>
                <AgeRatingBadge rating="usk0" size="sm" />
              </div>

              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-gradient-to-br from-amber-300 via-fuchsia-400 to-cyan-300 text-[#090614] flex items-center justify-center text-3xl shadow-xl shrink-0">
                  🎆
                </div>
                <div>
                  <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                    Silvester Sky-Show 2027
                  </h1>
                  <p className="text-xs sm:text-sm text-amber-200 font-semibold">
                    Starte die größte Feuerwerks-Show über der mich.io-Skyline!
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#dbe4ed]/90 max-w-2xl leading-relaxed">
                Klicke aufsteigende Raketen exakt im goldenen Ring für{' '}
                <strong className="text-amber-300">PERFEKT (+300)</strong>, baue deine{' '}
                <strong className="text-fuchsia-300">x5 Combo</strong> auf und entfache die{' '}
                <strong className="text-cyan-300">2027 MEGA-SHOW</strong>!
              </p>
            </div>

            <div className="lg:col-span-4 bg-[#070514]/85 border border-amber-300/50 p-5 space-y-3 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setPlaying(true);
                  document.getElementById('sky-player')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full py-3.5 bg-gradient-to-r from-amber-400 via-fuchsia-500 to-cyan-400 text-[#060412] font-black text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:brightness-110"
              >
                <Play className="w-5 h-5 fill-[#060412]" />
                <span>Show jetzt starten</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/shop"
                  className="py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] font-bold uppercase text-center"
                >
                  2027 Shop
                </Link>
                <Link
                  href="/bank"
                  className="py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-[#beee11] text-[11px] font-bold uppercase text-center"
                >
                  +2.027 % Bank
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* EMBEDDED LIVE PLAYER */}
        <section
          id="sky-player"
          ref={playerRef}
          style={
            isFullscreen
              ? { width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', border: 0 }
              : undefined
          }
          className="bg-[#060412] border border-amber-300/60 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0c0a21] border-b border-fuchsia-500/40 text-xs shrink-0">
            <span className="font-bold text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Silvester Sky-Show 2027 · Live-Player</span>
            </span>
            <div className="flex items-center gap-2">
              {playing && (
                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-[#5c7e10] text-white font-bold text-[11px] cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{isFullscreen ? 'Vollbild beenden' : 'Vollbild'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (document.fullscreenElement) {
                    document.exitFullscreen().catch(() => {});
                  }
                  setPlaying((p) => !p);
                }}
                className="px-3 py-1 bg-violet-700 text-white font-bold text-[11px] cursor-pointer"
              >
                {playing ? 'Player schließen' : 'Spiel starten'}
              </button>
            </div>
          </div>

          {playing ? (
            <iframe
              src={gameUrl}
              title="Silvester Sky-Show 2027"
              style={
                isFullscreen
                  ? { width: '100%', flex: '1 1 auto', minHeight: 0, display: 'block', border: 0, backgroundColor: '#060412' }
                  : { width: '100%', height: '640px', display: 'block', border: 0, backgroundColor: '#060412' }
              }
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          ) : (
            <div className="py-16 px-6 text-center bg-[radial-gradient(circle_at_50%_50%,#210e42_0%,#060412_80%)] space-y-4">
              <div className="text-6xl">🎆</div>
              <div className="text-xl font-black text-white">Bereit für das 2027-Feuerwerk?</div>
              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-amber-400 via-fuchsia-500 to-cyan-400 text-[#060412] font-black uppercase text-sm cursor-pointer shadow-xl"
              >
                <Play className="w-5 h-5 fill-[#060412]" />
                <span>Sky-Show starten</span>
              </button>
            </div>
          )}
        </section>

        {/* DAILY EVENT BONUS */}
        <section className="bg-gradient-to-r from-[#1e0a3c] via-[#101933] to-[#2e1e06] border border-amber-300/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              🎁 Täglicher Event-Bonus (1× pro Tag)
            </div>
            <h2 className="text-lg font-black text-white">
              Silvester Sky-Show Spieler-Belohnung
            </h2>
            <p className="text-xs text-[#cbd5e1]">
              Hole dir jeden Tag gratis <strong className="text-[#beee11]">+{DAILY_BONUS_COINS} 🪙 MichCoins</strong> direkt für den Event-Shop &amp; die Bank!
            </p>
          </div>
          <button
            type="button"
            onClick={handleClaimBonus}
            disabled={claimedToday}
            className={`shrink-0 px-6 py-3 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer ${
              claimedToday
                ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 cursor-default'
                : 'bg-gradient-to-r from-amber-400 to-emerald-400 text-black'
            }`}
          >
            {claimedToday ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>{justClaimed ? `+${DAILY_BONUS_COINS} 🪙 erhalten!` : 'Heute abgeholt'}</span>
              </>
            ) : (
              <>
                <Gift className="w-4 h-4" />
                <span>+{DAILY_BONUS_COINS} 🪙 abholen</span>
              </>
            )}
          </button>
        </section>

        {/* HOW TO PLAY + TROPHIES */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="bg-[#0c0a21] border border-fuchsia-500/40 p-5 space-y-3">
            <h2 className="text-base font-black uppercase text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-fuchsia-300" />
              <span>So funktioniert&apos;s</span>
            </h2>
            <ul className="space-y-1.5 text-xs text-[#cbd5e1]">
              <li>🎯 <strong>Timing-Ring:</strong> Triff Raketen, wenn der Ring gold leuchtet → <strong>PERFEKT (+300)</strong>!</li>
              <li>🔥 <strong>Combo-Boost:</strong> Jeder Treffer erhöht deine Combo bis <strong>x5</strong>!</li>
              <li>💥 <strong>2027 MEGA-SHOW:</strong> Bei 100 % Leiste starten 8 Sek. <strong>x2 Extra-Multiplikator</strong>!</li>
              <li>✨ <strong>Gold-Raketen:</strong> Geben direkt <strong>doppelte Punkte</strong>!</li>
            </ul>
          </section>

          <section className="bg-[#0c0a21] border border-amber-300/40 p-5 space-y-3">
            <h2 className="text-base font-black uppercase text-amber-300 flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              <span>Freischaltbare Trophäen</span>
            </h2>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 bg-black/45 border border-amber-300/40 flex items-center justify-between">
                <span>🎆 <strong>Silvester-Pyrotechniker</strong> (1.500+ Pkt.)</span>
                <span className="font-mono text-amber-300 font-bold">+180 XP</span>
              </div>
              <div className="p-2.5 bg-black/45 border border-purple-400/50 flex items-center justify-between">
                <span>👑 <strong>2027 Feuerwerks-Legende</strong> (5.000+ Pkt.)</span>
                <span className="font-mono text-purple-300 font-bold">+350 XP</span>
              </div>
            </div>
          </section>
        </div>

        {/* OFFICIAL PATCH NOTES */}
        <section className="bg-[#0c0a21] border border-[#2a475e] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                Offizielles Update-Log
              </div>
              <h2 className="text-xl font-black text-white">
                📜 Patch-Notes — Silvester Sky-Show 2027
              </h2>
            </div>
            <span className="px-2.5 py-1 bg-amber-300/20 border border-amber-300/60 text-amber-200 text-[10px] font-mono font-black">
              AKTUELL: {PATCH_NOTES[0].version}
            </span>
          </div>

          {PATCH_NOTES.map((note) => (
            <div key={note.version} className="bg-black/45 border border-white/10 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-black px-2 py-0.5 bg-white/10 text-cyan-300">
                    {note.version}
                  </span>
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 border ${note.badgeClass}`}>
                    {note.badge}
                  </span>
                  <span className="text-sm font-black text-white">{note.title}</span>
                </div>
                <span className="text-[11px] font-mono text-[#8f98a0]">{note.date}</span>
              </div>
              <ul className="space-y-1 text-xs text-[#cbd5e1] pl-4 list-disc">
                {note.items.map((it, idx) => (
                  <li key={idx}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
