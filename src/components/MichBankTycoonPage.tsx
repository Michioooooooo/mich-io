'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Game } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import MichBankExclusiveWidget from '@/components/MichBankExclusiveWidget';
import GamePatchNotesTimeline from '@/components/GamePatchNotesTimeline';
import AgeRatingBadge from '@/components/AgeRatingBadge';
import {
  BANK_VIP_TIERS,
  PublicBankCardRecord,
  fetchAllPublicBankCards,
} from '@/lib/bankStore';
import {
  getCoinsBalance,
  playCoinSound,
  spendCoins,
} from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import {
  ArrowLeft,
  Download,
  Landmark,
  Maximize2,
  Play,
  ShieldAlert,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';

const UPGRADE_SHOWCASE = [
  { icon: '🖱️', name: 'Zählmaschine', desc: 'Höherer Klick-Ertrag im Tresor' },
  { icon: '🏧', name: 'Geldautomat', desc: 'Passives Einkommen pro Sekunde' },
  { icon: '🧑‍💼', name: 'Bank-Angestellter', desc: 'Beschleunigt deine Filiale' },
  { icon: '🛡️', name: 'Security & Tresortür', desc: 'Blockt Bankräuber automatisch' },
  { icon: '🧈', name: 'Goldbarren-Lager', desc: 'Massive passive Zins-Gewinne' },
  { icon: '🖥️', name: 'Trading-Serverraum', desc: 'Hohe CPS + Extra Klick-Bonus' },
  { icon: '🏙️', name: 'Bank-Wolkenkratzer', desc: 'Gigantisches Imperium-Upgrade' },
  { icon: '🌍', name: 'Welt-Zentralbank', desc: 'Das ultimative End-Game-Upgrade' },
];

const OFFICIAL_PATCH_NOTES = [
  {
    version: 'v2.0.0',
    date: '29.12.2026',
    badge: 'MAJOR',
    badgeClass: 'bg-gradient-to-r from-cyan-400 to-amber-300 border-white text-black',
    title: '🏦 Komplettes 2D-Rebuild & 🤖 KI-Trading DLC (60-Min.-Rabatt!)',
    items: [
      'Komplett neue 2D-Bank-Welt per Canvas: animierte Tresortür mit drehendem Sperrrad, Partikel-Explosionen, ATMs, Goldbarren, Security, Server-Racks & Räuber-Figur — 100 % alter Speicherstand bleibt erhalten!',
      'Neuer „1× | 10× | MAX“ Kauf-Toggle direkt im Upgrade-Shop.',
      'Neues DLC #2: „🤖 KI-Trading & Auto-Tycoon“ Pack (5×/s Auto-Klicker-Bot, +50 % Boost, 48h Offline-Limit, Quanten-KI-Händler +95k/s) — regulär 1.500 🪙, für 60 Min. nur 500 🪙 (-67 %)!',
    ],
  },
  {
    version: 'v1.5.1',
    date: '29.12.2026',
    badge: 'FIX',
    badgeClass: 'bg-sky-500/20 border-sky-400 text-sky-200',
    title: '🖥️ Vollbild-Modus füllt jetzt 100 % des Bildschirms',
    items: [
      'Der dunkle Balken unten im Vollbild-Modus wurde entfernt — das Spielfenster nutzt jetzt die komplette Bildschirmhöhe.',
      'Vollbild-Button wechselt live zwischen „Vollbild“ und „Vollbild beenden“.',
    ],
  },
  {
    version: 'v1.5.0',
    date: '29.12.2026',
    badge: 'NEU',
    badgeClass: 'bg-[#5c7e10]/30 border-[#a4d007] text-[#beee11]',
    title: '💤 Offline-Verdienst & Offizielle Patch-Notes',
    items: [
      'Während du weg bist, erwirtschaften deine Filialen automatisch Coins weiter (ab 30 Sek., bis max. 12 Std.).',
      'Beim Zurückkommen erscheint ein neues „Während du weg warst…“-Popup mit Sound & Einsammeln-Button.',
      'Offizielle Patch-Notes-Timeline direkt hier auf /games/michbank-tycoon/ hinzugefügt.',
    ],
  },
  {
    version: 'v1.4.1',
    date: '28.12.2026',
    badge: 'FIX',
    badgeClass: 'bg-sky-500/20 border-sky-400 text-sky-200',
    title: '🐛 Start-Bug behoben & USK 6 Einstufung',
    items: [
      'Doppelte Variablen-Deklaration in render() behoben — der Upgrade-Shop lädt wieder sofort.',
      'Offizielles USK 6 Badge auf Spielkarte & Spieleseite ergänzt.',
    ],
  },
  {
    version: 'v1.4.0',
    date: '28.12.2026',
    badge: 'MAJOR',
    badgeClass: 'bg-purple-500/25 border-purple-400 text-purple-200',
    title: '🔁 Roblox-Style Wiedergeburts-System (Rebirth)',
    items: [
      'Wiedergeburten mit steigendem Preis (100k → 250k → 600k → ×2,1) & dauerhaftem Multiplikator (x1.5 → x2.0 → +0.75).',
      '5 neue Tresor-Skins & Ränge: Start-Tresor → Silber-Direktor → Gold-Tycoon → Platin-Imperator → Obsidian-Gott.',
      '3-Ton-Fanfare beim Rebirth + neues Platin-Achievement „Wiedergeborener Banker“.',
    ],
  },
  {
    version: 'v1.3.0',
    date: '28.12.2026',
    badge: 'DLC',
    badgeClass: 'bg-amber-500/20 border-amber-300 text-amber-200',
    title: '👑 Black-Vault & Krypto-Expansion DLC',
    items: [
      'Optionales DLC für 1.800 🪙 mit dauerhaftem x2 Boost & +10.000 🪙 Startkapital.',
      '2 exklusive Endgame-Upgrades: Quanten-Tresor (+18k/s) & Galaktische Zentralbank (+85k/s).',
    ],
  },
  {
    version: 'v1.2.0',
    date: '28.12.2026',
    badge: 'EVENT',
    badgeClass: 'bg-rose-500/20 border-rose-400 text-rose-200',
    title: '🚨 Bankräuber-Alarm Minigame',
    items: [
      'Zufällige Einbrecher-Alarme mit Fang-Prämie, Web-Audio-Sirene & Security-Auto-Block.',
      'Neues Gold-Achievement „Alarm-Profi“ freischaltbar.',
    ],
  },
  {
    version: 'v1.0.0',
    date: '28.12.2026',
    badge: 'LAUNCH',
    badgeClass: 'bg-white/10 border-white/25 text-white',
    title: '🚀 Offizieller Release von MichBank Tycoon',
    items: [
      '8 ausbaubare Filial-Upgrades, 6 VIP-Stufen, Live-Bank-Cockpit & +250 / +500 🪙 Tages-Bonus.',
      'Vollbild-Browser-Player & automatisches Speichern im Browser.',
    ],
  },
];

export default function MichBankTycoonPage({
  game,
  isOwner,
}: {
  game: Game;
  isOwner: boolean;
}) {
  const supabase = createClient();
  const [playing, setPlaying] = useState(false);
  const [richest, setRichest] = useState<PublicBankCardRecord[]>([]);
  const [dlcOwned, setDlcOwned] = useState(false);
  const [aiDlcOwned, setAiDlcOwned] = useState(false);
  const [dlcMsg, setDlcMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [aiDlcMsg, setAiDlcMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [aiSaleLeftSec, setAiSaleLeftSec] = useState(0);
  const [wallet, setWallet] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const AI_DLC_KEY = 'mich_dlc_michbank_ai_v1';
  const AI_SALE_END_MS = new Date('2026-12-29T08:23:00+01:00').getTime();
  const AI_SALE_ACTIVE = aiSaleLeftSec > 0;
  const AI_PRICE = AI_SALE_ACTIVE ? 500 : 1500;

  useEffect(() => {
    const tick = () => {
      setAiSaleLeftSec(Math.max(0, Math.floor((AI_SALE_END_MS - Date.now()) / 1000)));
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, []);

  const fmtSaleCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  useEffect(() => {
    const onFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement === playerContainerRef.current));
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const DLC_KEY = 'mich_dlc_michbank_vip_v1';
  const DLC_PRICE = 1800;

  useEffect(() => {
    const syncWallet = () => {
      setWallet(getCoinsBalance());
      try {
        setDlcOwned(localStorage.getItem(DLC_KEY) === '1');
        setAiDlcOwned(localStorage.getItem(AI_DLC_KEY) === '1');
      } catch {}
    };
    syncWallet();
    window.addEventListener('mich-coins-updated', syncWallet);
    return () => window.removeEventListener('mich-coins-updated', syncWallet);
  }, []);

  const handleBuyDlc = () => {
    if (dlcOwned) return;
    const res = spendCoins(DLC_PRICE);
    if (!res.success) {
      setDlcMsg({
        type: 'err',
        text: `Nicht genug MichCoins! Du brauchst ${DLC_PRICE.toLocaleString('de-DE')} 🪙 (Kontostand: ${res.balance.toLocaleString('de-DE')} 🪙).`,
      });
      return;
    }
    playCoinSound();
    try {
      localStorage.setItem(DLC_KEY, '1');
    } catch {}
    setDlcOwned(true);
    setWallet(getCoinsBalance());
    syncStateToSupabaseAccount().catch(() => {});
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'MICH_BANK_DLC_STATUS', owned: true, aiOwned: aiDlcOwned },
      '*'
    );
    setDlcMsg({
      type: 'ok',
      text: '👑 Black-Vault DLC freigeschaltet! x2 Einkommen, 2 neue Upgrades & +10.000 🪙 Startkapital sind sofort aktiv!',
    });
  };

  const handleBuyAiDlc = () => {
    if (aiDlcOwned) return;
    const res = spendCoins(AI_PRICE);
    if (!res.success) {
      setAiDlcMsg({
        type: 'err',
        text: `Nicht genug MichCoins! Du brauchst ${AI_PRICE.toLocaleString('de-DE')} 🪙 (Kontostand: ${res.balance.toLocaleString('de-DE')} 🪙).`,
      });
      return;
    }
    playCoinSound();
    try {
      localStorage.setItem(AI_DLC_KEY, '1');
    } catch {}
    setAiDlcOwned(true);
    setWallet(getCoinsBalance());
    syncStateToSupabaseAccount().catch(() => {});
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'MICH_BANK_DLC_STATUS', owned: dlcOwned, aiOwned: true },
      '*'
    );
    setAiDlcMsg({
      type: 'ok',
      text: '🤖 KI-Trading & Auto-Tycoon DLC aktiv! 5×/s Auto-Bot, +50 % Boost, 48h Offline-Limit & Quanten-KI-Händler!',
    });
  };

  const handleFullscreen = () => {
    const el = playerContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  const dlcTags = [dlcOwned ? 'vip' : '', aiDlcOwned ? 'ai' : ''].filter(Boolean).join(',');
  const latestGameUrl = `${basePath}/michbank-tycoon-game.html${dlcTags ? `?dlc=${dlcTags}` : ''}`;
  const zipFile = game.files?.[0];

  useEffect(() => {
    fetchAllPublicBankCards(supabase).then((list) => setRichest(list.slice(0, 5)));
  }, [supabase]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_50%_0%,#1c334a_0%,#111924_48%,#0a0e14_100%)] text-[#dbe4ed] py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#66c0f4] hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Zurück zum Store</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 bg-gradient-to-r from-[#66c0f4] to-amber-300 text-[#0e141b]">
              ★ EXKLUSIVE ORIGINALS-SEITE
            </span>
            {isOwner && (
              <Link
                href={`/dashboard/edit/${game.id}`}
                className="text-[10px] font-bold uppercase px-2.5 py-1 bg-[#2a475e] border border-[#66c0f4]/50 text-white"
              >
                Studio bearbeiten
              </Link>
            )}
          </div>
        </div>

        {/* LUXURY HERO VAULT CARD */}
        <header className="relative overflow-hidden bg-gradient-to-br from-[#071522] via-[#102436] to-[#261c06] border border-amber-300/80 p-6 sm:p-10 shadow-[0_0_60px_rgba(251,191,36,0.18),0_0_40px_rgba(102,192,244,0.16)]">
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#66c0f4]/15 blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/creator/michiooffizial"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] text-[10px] font-black uppercase tracking-wider hover:bg-[#66c0f4]/30"
                >
                  <span>✓ mich.io Team</span>
                </Link>
                <span className="px-2.5 py-1 bg-[#5c7e10]/30 border border-[#a4d007]/60 text-[#beee11] text-[10px] font-black uppercase">
                  100 % Gratis
                </span>
                <span className="px-2.5 py-1 bg-rose-500/20 border border-rose-400/60 text-rose-200 text-[10px] font-black uppercase">
                  🚨 Neu: Bankräuber-Alarm
                </span>
                <AgeRatingBadge rating="usk6" size="sm" />
              </div>

              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-gradient-to-br from-amber-300 to-amber-600 text-[#0e141b] flex items-center justify-center text-3xl shadow-xl shrink-0">
                  🏦
                </div>
                <div>
                  <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                    MichBank Tycoon
                  </h1>
                  <p className="text-xs sm:text-sm text-amber-200/90 font-semibold">
                    Die offizielle mich.io Zentralbank-Edition — nur auf dieser Seite!
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#dbe4ed]/90 max-w-2xl leading-relaxed">
                Klicke auf den Tresor, baue Geldautomaten, Goldbarren-Lager &amp; Trading-Server,
                stoppe <strong className="text-rose-300">Bankräuber</strong> per Alarm-Minigame
                und werde zum <strong className="text-amber-300">Zentralbank-Boss</strong>!
              </p>
            </div>

            <div className="lg:col-span-4 bg-[#0a121b]/85 border border-amber-300/40 p-5 space-y-3 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setPlaying(true);
                  document.getElementById('tycoon-player')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full py-3.5 bg-gradient-to-r from-[#75b022] to-[#588a1b] border border-[#a4d007] text-white font-black text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:brightness-110"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>Jetzt im Browser spielen</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={latestGameUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 bg-[#2a475e] border border-[#66c0f4]/50 text-white text-[11px] font-bold uppercase text-center hover:brightness-110"
                >
                  Vollbild ↗
                </a>
                {zipFile ? (
                  <a
                    href={zipFile.file_url}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="py-2 bg-[#16202d] border border-[#2a475e] text-[#c7d5e0] text-[11px] font-bold uppercase inline-flex items-center justify-center gap-1 hover:border-[#66c0f4]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ZIP</span>
                  </a>
                ) : (
                  <Link
                    href="/bank"
                    className="py-2 bg-[#16202d] border border-[#2a475e] text-[#beee11] text-[11px] font-bold uppercase text-center"
                  >
                    Echte Bank
                  </Link>
                )}
              </div>

              <div className="text-[10px] text-[#8f98a0] flex items-center justify-between pt-2 border-t border-[#2a475e]">
                <span>Auto-Save aktiv</span>
                <span className="text-[#beee11] font-bold">v2.0 · Alarm-Update</span>
              </div>
            </div>
          </div>
        </header>

        {/* EMBEDDED LIVE GAME PLAYER */}
        <section
          id="tycoon-player"
          ref={playerContainerRef}
          style={
            isFullscreen
              ? { width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', border: 0 }
              : undefined
          }
          className="bg-[#0b131c] border border-amber-300/60 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0f1722] border-b border-[#2a475e] text-xs shrink-0">
            <span className="font-bold text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>MichBank Tycoon Live-Player (inkl. 🚨 Bankräuber-Alarm)</span>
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
                className="px-3 py-1 bg-[#2a475e] text-white font-bold text-[11px] cursor-pointer"
              >
                {playing ? 'Player schließen' : 'Spiel starten'}
              </button>
            </div>
          </div>
          {playing ? (
            <iframe
              ref={iframeRef}
              src={latestGameUrl}
              title="MichBank Tycoon"
              style={
                isFullscreen
                  ? { width: '100%', flex: '1 1 auto', minHeight: 0, display: 'block', border: 0, backgroundColor: '#171a21' }
                  : { width: '100%', height: '720px', display: 'block', border: 0, backgroundColor: '#171a21' }
              }
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          ) : (
            <div className="py-16 px-6 text-center bg-[radial-gradient(circle_at_50%_50%,#1b2838_0%,#0a0e14_80%)] space-y-4">
              <div className="text-6xl">🏦</div>
              <div className="text-xl font-black text-white">Bereit für dein Bank-Imperium?</div>
              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-[#75b022] to-[#588a1b] border border-[#a4d007] text-white font-black uppercase text-sm cursor-pointer shadow-xl"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>MichBank Tycoon starten</span>
              </button>
            </div>
          )}
        </section>

        {/* EXCLUSIVE LIVE BANK STATS + DAILY BONUS */}
        <MichBankExclusiveWidget supabase={supabase} />

        {/* EXCLUSIVE 1.800 MICHCOINS DLC */}
        <section className="bg-gradient-to-r from-[#170926] via-[#131e2c] to-[#2e1f05] border border-amber-300/80 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-[0_0_40px_rgba(251,191,36,0.2)]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-amber-300 text-black text-[10px] font-black uppercase px-2 py-0.5">
                🧩 OFFIZIELLES DLC
              </span>
              {dlcOwned && (
                <span className="bg-[#5c7e10] text-[#beee11] text-[10px] font-black uppercase px-2 py-0.5">
                  ✓ FREIGESCHALTET
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              👑 Black-Vault &amp; Krypto-Expansion
            </h2>
            <p className="text-xs sm:text-sm text-[#dbe4ed]/90 max-w-2xl">
              Das erste offizielle Add-on für <strong className="text-amber-300">MichBank Tycoon</strong>:
              verdoppelt alle deine Einnahmen im Spiel dauerhaft und schaltet sofort zwei extrem starke Endgame-Upgrades frei!
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-bold">
              <span className="px-2.5 py-1 bg-[#0f1722] border border-amber-300/40 text-[#beee11]">
                ⚡ x2 Dauer-Einkommen &amp; Klick
              </span>
              <span className="px-2.5 py-1 bg-[#0f1722] border border-[#66c0f4]/40 text-[#66c0f4]">
                🌌 Quanten-Tresor (+18k/s)
              </span>
              <span className="px-2.5 py-1 bg-[#0f1722] border border-purple-400/40 text-purple-300">
                👑 Galaktische Zentralbank (+85k/s)
              </span>
              <span className="px-2.5 py-1 bg-[#0f1722] border border-amber-300/40 text-amber-300">
                💰 +10.000 Startkapital
              </span>
            </div>
            {dlcMsg && (
              <div
                className={`text-xs font-bold px-3 py-2 border mt-2 ${
                  dlcMsg.type === 'ok'
                    ? 'bg-[#4c6b22]/40 border-[#a4d007] text-[#beee11]'
                    : 'bg-rose-500/20 border-rose-400 text-rose-200'
                }`}
              >
                {dlcMsg.text}
              </div>
            )}
          </div>

            <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-2">
            {dlcOwned ? (
              <div className="px-6 py-3 bg-[#4c6b22]/40 border border-[#a4d007] text-[#beee11] text-sm font-black uppercase text-center">
                Im Besitz &amp; Aktiv ✓
              </div>
            ) : (
              <>
                <div className="text-xs text-[#8f98a0] font-mono text-right">
                  Dein Wallet: <strong className="text-white">{wallet.toLocaleString('de-DE')} 🪙</strong>
                </div>
                <button
                  type="button"
                  onClick={handleBuyDlc}
                  className="px-6 py-3 bg-gradient-to-r from-[#75b022] to-[#588a1b] border border-[#a4d007] text-white text-sm font-black uppercase tracking-wider cursor-pointer shadow-lg hover:brightness-110"
                >
                  DLC kaufen · 1.800 🪙
                </button>
              </>
            )}
          </div>
        </section>

        {/* NEW DLC #2: KI-TRADING & AUTO-TYCOON PACK (60-MIN 500 COIN SALE!) */}
        <section className="relative overflow-hidden bg-gradient-to-r from-[#071e30] via-[#101c38] to-[#1e0b38] border-2 border-cyan-300/80 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-[0_0_44px_rgba(56,189,248,0.25)]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-cyan-300 text-[#05101e] text-[10px] font-black uppercase px-2 py-0.5">
                🤖 NEUES DLC #2
              </span>
              {AI_SALE_ACTIVE && !aiDlcOwned && (
                <span className="bg-gradient-to-r from-rose-500 to-amber-400 text-black text-[10px] font-black uppercase px-2.5 py-0.5 animate-pulse">
                  🔥 -67 % RABATT · {fmtSaleCountdown(aiSaleLeftSec)}
                </span>
              )}
              {aiDlcOwned && (
                <span className="bg-[#5c7e10] text-[#beee11] text-[10px] font-black uppercase px-2 py-0.5">
                  ✓ FREIGESCHALTET
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              🤖 KI-Trading &amp; Auto-Tycoon Pack
            </h2>
            <p className="text-xs sm:text-sm text-[#dbe4ed]/90 max-w-2xl">
              Dein eigener schwebender <strong className="text-cyan-300">2D Auto-Klicker-Roboter</strong> klickt
              automatisch <strong>5× pro Sekunde</strong> auf den Tresor! Dazu +50 % Einkommen, 48 Std. Offline-Limit
              und der exklusive <strong className="text-purple-300">Quanten-KI-Händler</strong>.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-bold">
              <span className="px-2.5 py-1 bg-[#081322] border border-cyan-400/50 text-cyan-200">
                🤖 Auto-Klicker-Bot (5×/s)
              </span>
              <span className="px-2.5 py-1 bg-[#081322] border border-emerald-400/50 text-emerald-300">
                ⚡ +50 % Einkommen (stapelbar!)
              </span>
              <span className="px-2.5 py-1 bg-[#081322] border border-amber-300/50 text-amber-200">
                💤 48 Std. Offline-Verdienst
              </span>
              <span className="px-2.5 py-1 bg-[#081322] border border-purple-400/50 text-purple-200">
                🧠 Quanten-KI-Händler (+95k/s)
              </span>
            </div>
            {aiDlcMsg && (
              <div
                className={`text-xs font-bold px-3 py-2 border mt-2 ${
                  aiDlcMsg.type === 'ok'
                    ? 'bg-[#4c6b22]/40 border-[#a4d007] text-[#beee11]'
                    : 'bg-rose-500/20 border-rose-400 text-rose-200'
                }`}
              >
                {aiDlcMsg.text}
              </div>
            )}
          </div>

          <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-2">
            {aiDlcOwned ? (
              <div className="px-6 py-3 bg-[#4c6b22]/40 border border-[#a4d007] text-[#beee11] text-sm font-black uppercase text-center">
                Im Besitz &amp; Aktiv ✓
              </div>
            ) : (
              <>
                <div className="text-xs text-[#94a3b8] font-mono text-right flex items-center justify-end gap-2">
                  {AI_SALE_ACTIVE && (
                    <span className="line-through text-rose-300">1.500 🪙</span>
                  )}
                  <strong className="text-white text-sm">
                    {AI_PRICE.toLocaleString('de-DE')} 🪙
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={handleBuyAiDlc}
                  className="px-6 py-3 bg-gradient-to-r from-cyan-400 to-purple-500 text-[#05101e] border border-white/60 text-sm font-black uppercase tracking-wider cursor-pointer shadow-lg hover:brightness-110"
                >
                  {AI_SALE_ACTIVE ? 'Jetzt für 500 🪙 (-67 %)' : 'DLC kaufen · 1.500 🪙'}
                </button>
              </>
            )}
          </div>
        </section>

        {/* 2-COLUMN EXCLUSIVE BODY: UPGRADES + RICHEST BANKERS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Upgrades & Minigames */}
          <section className="lg:col-span-7 bg-[#101c28] border border-[#2a475e] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2a475e]">
              <h2 className="text-base font-black uppercase text-white flex items-center gap-2">
                <Landmark className="w-4 h-4 text-amber-300" />
                <span>Alle 8 Filial-Upgrades &amp; Action-Events</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {UPGRADE_SHOWCASE.map((u) => (
                <div
                  key={u.name}
                  className="bg-[#0a121b] border border-[#2a475e] p-3 flex items-center gap-3"
                >
                  <span className="text-2xl">{u.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate">{u.name}</div>
                    <div className="text-[11px] text-[#8f98a0] truncate">{u.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div className="bg-rose-950/35 border border-rose-500/50 p-3 flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-black text-rose-200">🚨 Bankräuber-Alarm</div>
                  <div className="text-[11px] text-[#c7d5e0]/80">
                    10-Sekunden-Reaktionstest mit Fang-Prämie &amp; Achievement!
                  </div>
                </div>
              </div>
              <div className="bg-[#24330c]/50 border border-[#a4d007]/50 p-3 flex items-start gap-2.5">
                <Zap className="w-5 h-5 text-[#beee11] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-black text-[#beee11]">⚡ ZINS-BOOM x3</div>
                  <div className="text-[11px] text-[#c7d5e0]/80">
                    Zufälliges Flash-Event verdreifacht alle Einnahmen!
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Top 5 Richest Bankers from Real /bank */}
          <aside className="lg:col-span-5 bg-[#101c28] border border-amber-300/50 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2a475e]">
              <h2 className="text-base font-black uppercase text-amber-300 flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                <span>Top 5 Reichste Bankiers</span>
              </h2>
              <Link href="/bank" className="text-[11px] font-bold text-[#66c0f4] hover:underline">
                Alle →
              </Link>
            </div>

            {richest.length === 0 ? (
              <div className="text-xs text-[#8f98a0] py-8 text-center bg-[#0a121b] border border-[#2a475e]">
                Noch keine Tresore eingetragen — besuche /bank!
              </div>
            ) : (
              <div className="space-y-2">
                {richest.map((r, i) => {
                  const tier =
                    BANK_VIP_TIERS.find((t) => t.id === r.tierId) || BANK_VIP_TIERS[0];
                  return (
                    <Link
                      key={r.profileId}
                      href={`/creator/${encodeURIComponent(r.username.toLowerCase())}`}
                      className={`p-3 border ${tier.borderClass} flex items-center justify-between gap-2 hover:brightness-110 transition-all`}
                      style={{ background: tier.cardGradient }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          #{i + 1} @{r.username}
                        </div>
                        <div
                          className="text-[10px] font-bold uppercase"
                          style={{ color: tier.accentColor }}
                        >
                          {tier.name}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-black text-white shrink-0">
                        {r.vaultBalance.toLocaleString('de-DE')} 🪙
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </aside>
        </div>

        {/* Official Built-In Patch Notes */}
        <section className="bg-[#0e1a27] border border-[#2a475e] p-6 space-y-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2a475e]">
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-[#66c0f4]">
                Offizielles Update-Log
              </div>
              <h2 className="text-xl font-black text-white">
                📜 Patch-Notes — MichBank Tycoon
              </h2>
            </div>
            <span className="px-2.5 py-1 bg-[#5c7e10]/25 border border-[#a4d007]/60 text-[#beee11] text-[10px] font-mono font-black">
              AKTUELL: {OFFICIAL_PATCH_NOTES[0].version}
            </span>
          </div>

          <div className="space-y-3">
            {OFFICIAL_PATCH_NOTES.map((note) => (
              <div
                key={note.version}
                className="bg-[#08111a] border border-[#2a475e]/80 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black px-2 py-0.5 bg-[#16202d] border border-[#66c0f4]/50 text-[#66c0f4]">
                      {note.version}
                    </span>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 border ${note.badgeClass}`}>
                      {note.badge}
                    </span>
                    <span className="text-sm font-black text-white">{note.title}</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#8f98a0]">{note.date}</span>
                </div>
                <ul className="space-y-1 text-xs text-[#c7d5e0] pl-4 list-disc">
                  {note.items.map((it, idx) => (
                    <li key={idx}>{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Patch Notes Timeline (if any exist) */}
        <GamePatchNotesTimeline supabase={supabase} gameId={game.id} />
      </div>
    </div>
  );
}
