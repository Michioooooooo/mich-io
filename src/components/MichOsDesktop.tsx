'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import OsWallpaperCanvas, {
  OS_WALLPAPERS,
  OsWallpaperId,
} from '@/components/OsWallpaperCanvas';
import OsTerminalApp, { OsSimpleGame } from '@/components/OsTerminalApp';
import { getCoinsBalance } from '@/lib/coinsStore';
import { getBankState, getBankVipTier } from '@/lib/bankStore';
import { getUserAchievementStats } from '@/lib/achievementsStore';
import { isOfficialMichTeam } from '@/lib/officialAccounts';
import {
  Cpu,
  ExternalLink,
  Gamepad2,
  LogOut,
  Maximize2,
  Minimize2,
  Minus,
  Play,
  Power,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
const OS_PREFS_KEY = 'mich_os_prefs_v1';
const OS_NOTES_KEY = 'mich_os_notes_v1';

const ACCENT_PRESETS = [
  { name: 'Cyber Cyan', color: '#38bdf8' },
  { name: '24K Gold', color: '#fbbf24' },
  { name: 'Nullpunkt Violett', color: '#a855f7' },
  { name: 'Emerald Neon', color: '#4ade80' },
  { name: 'Crimson Arcade', color: '#f43f5e' },
  { name: 'Sunset Orange', color: '#fb923c' },
];

interface OsAppDef {
  id: string;
  title: string;
  icon: string;
  desc: string;
  desktop?: boolean;
  defaultW: number;
  defaultH: number;
  nativeKind?: 'terminal' | 'notes' | 'settings' | 'launcher';
  routePath?: string;
}

const OS_APPS: OsAppDef[] = [
  { id: 'store', title: 'mich.io Store', icon: '🛍️', desc: 'Kompletter Indie-Game-Store', desktop: true, defaultW: 1020, defaultH: 650, routePath: '/store/' },
  { id: 'launcher', title: 'Spiele-Launcher', icon: '🎮', desc: 'Alle mich.io Games direkt starten', desktop: true, defaultW: 780, defaultH: 540, nativeKind: 'launcher' },
  { id: 'tycoon', title: 'MichBank Tycoon 2D', icon: '🏦', desc: 'Original 2D Bank-Tycoon zocken', desktop: true, defaultW: 940, defaultH: 620, routePath: '/michbank-tycoon-game.html' },
  { id: 'sky', title: 'Silvester Sky-Show', icon: '🎆', desc: '2027 Feuerwerks-Minigame', desktop: true, defaultW: 860, defaultH: 580, routePath: '/silvester-sky-show-game.html' },
  { id: 'tv', title: 'mich.io TV', icon: '🎬', desc: 'Trailer & Gameplay schauen', desktop: true, defaultW: 940, defaultH: 610, routePath: '/tv/' },
  { id: 'bank', title: 'MichCoins-Bank', icon: '💳', desc: 'Tresor, VIP-Karten & Glücksrad', desktop: true, defaultW: 940, defaultH: 610, routePath: '/bank/' },
  { id: 'shop', title: 'Punkte-Shop', icon: '🛒', desc: 'Cosmetics, Themes & Deals', desktop: true, defaultW: 960, defaultH: 610, routePath: '/shop/' },
  { id: 'locker', title: 'Mein Spind', icon: '🎒', desc: 'Cosmetics & Rahmen ausrüsten', desktop: true, defaultW: 900, defaultH: 580, routePath: '/locker/' },
  { id: 'sites', title: 'mich.io Sites', icon: '🌐', desc: 'Eigenes Webhosting-Portal', desktop: true, defaultW: 940, defaultH: 610, routePath: '/sites/' },
  { id: 'dashboard', title: 'Dev-Studio', icon: '🛠️', desc: 'Spiele verwalten & hochladen', desktop: true, defaultW: 980, defaultH: 640, routePath: '/dashboard/' },
  { id: 'terminal', title: 'MichTerminal', icon: '💻', desc: 'Echte Hacker- & System-Konsole', desktop: true, defaultW: 680, defaultH: 430, nativeKind: 'terminal' },
  { id: 'settings', title: 'OS-Einstellungen', icon: '⚙️', desc: 'Live-Wallpaper, Farben & Widgets', desktop: true, defaultW: 660, defaultH: 500, nativeKind: 'settings' },
  { id: 'library', title: 'Bibliothek', icon: '📚', desc: 'Deine Spiele, Ordner & Spielzeit', defaultW: 940, defaultH: 610, routePath: '/library/' },
  { id: 'pass', title: 'Season Pass', icon: '🎫', desc: '30 Stufen, Quests & XP', defaultW: 960, defaultH: 620, routePath: '/pass/' },
  { id: 'news', title: 'News & Events', icon: '📰', desc: 'Updates, Events & Reaktionen', defaultW: 920, defaultH: 600, routePath: '/news/' },
  { id: 'tournaments', title: 'Turniere & Cups', icon: '🏆', desc: 'Highscores & Preispools', defaultW: 920, defaultH: 600, routePath: '/tournaments/' },
  { id: 'workshop', title: 'Workshop', icon: '🔧', desc: 'Mods, Maps & Skins', defaultW: 920, defaultH: 600, routePath: '/workshop/' },
  { id: 'friends', title: 'Freunde & Gifts', icon: '🤝', desc: 'Freundesliste & Geschenke', defaultW: 900, defaultH: 580, routePath: '/friends/' },
  { id: 'upload', title: 'Spiel hochladen', icon: '📤', desc: 'Neues Game veröffentlichen', defaultW: 920, defaultH: 620, routePath: '/dashboard/upload/' },
  { id: 'auth', title: 'Konto / Login', icon: '🔑', desc: 'Anmelden oder Registrieren', defaultW: 540, defaultH: 600, routePath: '/auth/' },
  { id: 'notes', title: 'Notizblock', icon: '📝', desc: 'Schnelle Notizen (Auto-Save)', defaultW: 520, defaultH: 400, nativeKind: 'notes' },
];

interface OsWindow {
  id: string;
  appId: string;
  title: string;
  icon: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
  nativeKind?: 'terminal' | 'notes' | 'settings' | 'launcher';
  iframeSrc?: string;
}

export default function MichOsDesktop() {
  const supabase = useMemo(() => createClient(), []);
  const [booting, setBooting] = useState(true);
  const [bootPct, setBootPct] = useState(12);
  const [wallpaper, setWallpaper] = useState<OsWallpaperId>('cyber');
  const [accentColor, setAccentColor] = useState('#38bdf8');
  const [soundOn, setSoundOn] = useState(true);
  const [showWidget, setShowWidget] = useState(true);
  const [windows, setWindows] = useState<OsWindow[]>([]);
  const [activeWinId, setActiveWinId] = useState<string | null>(null);
  const [interacting, setInteracting] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [startSearch, setStartSearch] = useState('');
  const [isFs, setIsFs] = useState(false);
  const [clock, setClock] = useState({ time: '', date: '' });

  // Live mich.io account & catalog data
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [coins, setCoins] = useState(0);
  const [vaultCoins, setVaultCoins] = useState(0);
  const [vipName, setVipName] = useState('Bronze Card');
  const [level, setLevel] = useState(1);
  const [games, setGames] = useState<OsSimpleGame[]>([]);
  const [notes, setNotes] = useState('');

  const zCounter = useRef(20);
  const dragState = useRef<{
    type: 'move' | 'resize';
    winId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const playOsChime = (freq = 540, dur = 0.08) => {
    if (!soundOn) return;
    try {
      const ac = new (window.AudioContext || (window as any).webkitAudioContext)();
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      g.gain.value = 0.05;
      o.connect(g);
      g.connect(ac.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      o.stop(ac.currentTime + dur);
    } catch {}
  };

  // Load saved OS preferences & notes
  useEffect(() => {
    try {
      const raw = localStorage.getItem(OS_PREFS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p.wallpaper) setWallpaper(p.wallpaper);
        if (p.accentColor) setAccentColor(p.accentColor);
        if (typeof p.soundOn === 'boolean') setSoundOn(p.soundOn);
        if (typeof p.showWidget === 'boolean') setShowWidget(p.showWidget);
      }
      setNotes(localStorage.getItem(OS_NOTES_KEY) || 'Willkommen in mich.io OS!\n\n• Du kannst mehrere Fenster gleichzeitig öffnen & verschieben.\n• Probier im MichTerminal mal "neofetch", "matrix" oder "bonus" aus!');
    } catch {}
  }, []);

  // Persist OS preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        OS_PREFS_KEY,
        JSON.stringify({ wallpaper, accentColor, soundOn, showWidget })
      );
    } catch {}
  }, [wallpaper, accentColor, soundOn, showWidget]);

  // Fast cyber boot animation
  useEffect(() => {
    try {
      if (sessionStorage.getItem('mich_os_booted') === '1') {
        setBooting(false);
        return;
      }
    } catch {}
    const t1 = setTimeout(() => setBootPct(48), 220);
    const t2 = setTimeout(() => setBootPct(84), 600);
    const t3 = setTimeout(() => setBootPct(100), 950);
    const t4 = setTimeout(() => {
      setBooting(false);
      try {
        sessionStorage.setItem('mich_os_booted', '1');
      } catch {}
    }, 1250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, []);

  // Clock + Fullscreen listener
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClock({
        time: d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
        date: d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }),
      });
    };
    tick();
    const id = window.setInterval(tick, 5000);
    const onFs = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  // Sync mich.io live stats + Supabase games
  useEffect(() => {
    const syncLocal = () => {
      setCoins(getCoinsBalance());
      const bank = getBankState();
      setVaultCoins(bank.vaultBalance);
      setVipName(getBankVipTier(bank.vaultBalance).current.name);
      setLevel(getUserAchievementStats().level);
    };
    syncLocal();
    window.addEventListener('mich-coins-updated', syncLocal);
    window.addEventListener('mich-bank-updated', syncLocal);

    (async () => {
      try {
        const [{ data: auth }, { data: gData }] = await Promise.all([
          supabase.auth.getUser(),
          supabase
            .from('games')
            .select('id, slug, title, genre, cover_url')
            .eq('is_published', true)
            .order('created_at', { ascending: false }),
        ]);
        if (auth?.user) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('username, avatar_url')
            .eq('id', auth.user.id)
            .maybeSingle();
          setUsername(
            prof?.username ||
              auth.user.user_metadata?.username ||
              auth.user.email?.split('@')[0] ||
              'Spieler'
          );
          setAvatarUrl(prof?.avatar_url || null);
        }
        setGames((gData || []) as OsSimpleGame[]);
      } catch {}
    })();

    return () => {
      window.removeEventListener('mich-coins-updated', syncLocal);
      window.removeEventListener('mich-bank-updated', syncLocal);
    };
  }, [supabase]);

  // Global pointer drag & resize handler
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragState.current;
      if (!d) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== d.winId) return w;
          if (d.type === 'move') {
            const maxX = Math.max(0, window.innerWidth - 140);
            const maxY = Math.max(0, window.innerHeight - 96);
            return {
              ...w,
              x: Math.max(-w.w + 140, Math.min(maxX, d.origX + dx)),
              y: Math.max(0, Math.min(maxY, d.origY + dy)),
            };
          }
          return {
            ...w,
            w: Math.max(360, Math.min(window.innerWidth - 20, d.origW + dx)),
            h: Math.max(260, Math.min(window.innerHeight - 64, d.origH + dy)),
          };
        })
      );
    };
    const onUp = () => {
      if (dragState.current) {
        dragState.current = null;
        setInteracting(false);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const focusWindow = (id: string) => {
    zCounter.current += 1;
    const nextZ = zCounter.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, z: nextZ, minimized: false } : w))
    );
    setActiveWinId(id);
  };

  const buildIframeUrl = (app: OsAppDef): string | undefined => {
    if (!app.routePath) return undefined;
    if (app.id === 'tycoon') {
      let tags: string[] = [];
      try {
        if (localStorage.getItem('mich_dlc_michbank_vip_v1') === '1') tags.push('vip');
        if (localStorage.getItem('mich_dlc_michbank_ai_v1') === '1') tags.push('ai');
      } catch {}
      return `${BASE_PATH}${app.routePath}${tags.length ? `?dlc=${tags.join(',')}` : ''}`;
    }
    return `${BASE_PATH}${app.routePath}`;
  };

  const openApp = (appId: string) => {
    const def = OS_APPS.find((a) => a.id === appId);
    if (!def) return;
    setStartOpen(false);
    playOsChime(620, 0.07);

    // If single-instance app already open, focus it
    const existing = windows.find((w) => w.appId === appId);
    if (existing) {
      focusWindow(existing.id);
      return;
    }

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
    const w = Math.min(def.defaultW, vw - 28);
    const h = Math.min(def.defaultH, vh - 86);
    const offset = (windows.length % 6) * 26;
    const x = Math.max(14, Math.min(vw - w - 14, Math.round((vw - w) / 2) + offset - 40));
    const y = Math.max(14, Math.min(vh - h - 64, 34 + offset));
    zCounter.current += 1;

    const newWin: OsWindow = {
      id: `win_${appId}_${Date.now()}`,
      appId,
      title: def.title,
      icon: def.icon,
      x,
      y,
      w,
      h,
      z: zCounter.current,
      minimized: false,
      maximized: vw < 720,
      nativeKind: def.nativeKind,
      iframeSrc: buildIframeUrl(def),
    };
    setWindows((prev) => [...prev, newWin]);
    setActiveWinId(newWin.id);
  };

  const openGameWindow = (g: OsSimpleGame) => {
    if (g.slug === 'michbank-tycoon') {
      openApp('tycoon');
      return;
    }
    if (g.slug === 'silvester-sky-show' || g.slug === 'silvester-sky-show-2027') {
      openApp('sky');
      return;
    }
    setStartOpen(false);
    playOsChime(680, 0.08);
    const key = `game_${g.slug}`;
    const existing = windows.find((w) => w.appId === key);
    if (existing) {
      focusWindow(existing.id);
      return;
    }
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
    const w = Math.min(980, vw - 28);
    const h = Math.min(640, vh - 86);
    zCounter.current += 1;
    const newWin: OsWindow = {
      id: `win_${key}_${Date.now()}`,
      appId: key,
      title: g.title,
      icon: '🎮',
      x: Math.max(14, Math.round((vw - w) / 2)),
      y: 26,
      w,
      h,
      z: zCounter.current,
      minimized: false,
      maximized: vw < 720,
      iframeSrc: `${BASE_PATH}/games/${g.slug}/`,
    };
    setWindows((prev) => [...prev, newWin]);
    setActiveWinId(newWin.id);
  };

  const closeWindow = (id: string) => {
    playOsChime(320, 0.06);
    setWindows((prev) => prev.filter((w) => w.id !== id));
    if (activeWinId === id) setActiveWinId(null);
  };

  const toggleMinimize = (id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: !w.minimized } : w))
    );
  };

  const toggleMaximize = (id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w))
    );
  };

  const cycleWallpaper = () => {
    const idx = OS_WALLPAPERS.findIndex((wp) => wp.id === wallpaper);
    const next = OS_WALLPAPERS[(idx + 1) % OS_WALLPAPERS.length];
    setWallpaper(next.id);
    playOsChime(740, 0.06);
  };

  const toggleOsFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  const filteredApps = OS_APPS.filter((a) => {
    const q = startSearch.trim().toLowerCase();
    if (!q) return true;
    return a.title.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q);
  });

  const filteredGames = games.filter((g) => {
    const q = startSearch.trim().toLowerCase();
    if (!q) return false;
    return g.title.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q);
  });

  // BOOT SCREEN
  if (booting) {
    return (
      <div
        onClick={() => setBooting(false)}
        className="fixed inset-0 z-[95] bg-[#040710] flex flex-col items-center justify-center p-6 text-center select-none cursor-pointer"
      >
        <div
          className="w-20 h-20 rounded-2xl border-2 flex items-center justify-center mb-5 animate-pulse shadow-2xl"
          style={{
            borderColor: accentColor,
            backgroundColor: `${accentColor}1a`,
            boxShadow: `0 0 44px ${accentColor}55`,
          }}
        >
          <Cpu className="w-10 h-10" style={{ color: accentColor }} />
        </div>
        <div className="font-mono text-[11px] font-bold uppercase tracking-[0.3em] text-[#94a3b8]">
          GAMING KERNEL v3.0
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mt-1">
          mich.io <span style={{ color: accentColor }}>OS</span>
        </h1>
        <div className="w-64 h-2 rounded-full bg-white/10 overflow-hidden mt-6">
          <div
            className="h-full transition-all duration-300 rounded-full"
            style={{ width: `${bootPct}%`, backgroundColor: accentColor }}
          />
        </div>
        <div className="font-mono text-[10px] text-[#64748b] mt-3">
          Lade Desktop, Multi-Window-Manager &amp; Spiele-Katalog… (Klick zum Überspringen)
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] overflow-hidden select-none text-[#e2e8f0] bg-[#050914]">
      {/* LIVE ANIMATED WALLPAPER */}
      <OsWallpaperCanvas wallpaper={wallpaper} accentColor={accentColor} />

      {/* DESKTOP CLICK AREA */}
      <div
        className="relative z-10 w-full h-[calc(100vh-52px)] overflow-hidden"
        onMouseDown={() => setStartOpen(false)}
      >
        {/* LEFT DESKTOP ICONS */}
        <div className="p-4 grid grid-flow-col grid-rows-6 auto-cols-[92px] gap-2 w-fit max-h-full">
          {OS_APPS.filter((a) => a.desktop).map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => openApp(app.id)}
              className="group w-[88px] p-2 rounded-xl hover:bg-white/12 border border-transparent hover:border-white/20 flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer"
            >
              <div
                className="w-12 h-12 rounded-2xl bg-[#0b1322]/80 backdrop-blur-md border border-white/15 flex items-center justify-center text-2xl shadow-lg group-hover:scale-105 transition-transform"
                style={{ boxShadow: `0 6px 20px rgba(0,0,0,0.45)` }}
              >
                {app.icon}
              </div>
              <span className="text-[11px] font-bold text-white leading-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] line-clamp-2">
                {app.title}
              </span>
            </button>
          ))}
        </div>

        {/* TOP-RIGHT FLOATING GAMING HUD WIDGET */}
        {showWidget && (
          <aside className="hidden md:flex flex-col gap-3 fixed top-4 right-4 z-[15] w-64 rounded-2xl bg-[#09111f]/75 backdrop-blur-xl border border-white/15 p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
              <div>
                <div className="font-mono text-3xl font-black text-white leading-none tabular-nums">
                  {clock.time || '--:--'}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8] mt-1">
                  {clock.date}
                </div>
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase border"
                style={{
                  color: accentColor,
                  borderColor: `${accentColor}66`,
                  backgroundColor: `${accentColor}1a`,
                }}
              >
                OS v3.0
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                <div className="text-[9px] uppercase font-bold text-[#94a3b8]">Wallet</div>
                <div className="font-mono font-black text-amber-300 truncate">
                  {coins.toLocaleString('de-DE')} 🪙
                </div>
              </div>
              <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                <div className="text-[9px] uppercase font-bold text-[#94a3b8]">Tresor</div>
                <div className="font-mono font-black text-[#beee11] truncate">
                  {vaultCoins.toLocaleString('de-DE')} 🪙
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] bg-black/35 border border-white/10 rounded-xl px-3 py-2">
              <span className="text-[#94a3b8] truncate">💳 {vipName}</span>
              <span className="font-mono font-black text-white shrink-0">Lv.{level}</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => openApp('terminal')}
                className="py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white cursor-pointer"
              >
                💻 Terminal
              </button>
              <button
                type="button"
                onClick={cycleWallpaper}
                className="py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white cursor-pointer"
              >
                🎨 Wallpaper
              </button>
            </div>
          </aside>
        )}

        {/* EMPTY DESKTOP WELCOME HINT */}
        {windows.length === 0 && (
          <div className="pointer-events-none fixed inset-x-0 bottom-20 flex justify-center px-4">
            <div className="pointer-events-auto rounded-2xl bg-[#09111f]/80 backdrop-blur-xl border border-white/15 px-5 py-3 flex flex-wrap items-center justify-center gap-2.5 shadow-2xl text-xs">
              <span className="text-[#cbd5e1]">
                Willkommen in <strong className="text-white">mich.io OS</strong> — starte direkt im Fenster:
              </span>
              <button
                type="button"
                onClick={() => openApp('store')}
                style={{ backgroundColor: accentColor }}
                className="px-3.5 py-1.5 rounded-lg text-[#050a14] font-black text-[11px] uppercase cursor-pointer"
              >
                🛍️ Store öffnen
              </button>
              <button
                type="button"
                onClick={() => {
                  openApp('tycoon');
                  setTimeout(() => openApp('terminal'), 80);
                }}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-black text-[11px] uppercase cursor-pointer"
              >
                ⚡ Tycoon + Terminal
              </button>
            </div>
          </div>
        )}

        {/* OPEN WINDOWS */}
        {windows.map((win) => {
          if (win.minimized) return null;
          const isFocused = activeWinId === win.id;
          return (
            <div
              key={win.id}
              onMouseDown={() => focusWindow(win.id)}
              style={
                win.maximized
                  ? {
                      position: 'fixed',
                      left: 0,
                      top: 0,
                      width: '100vw',
                      height: 'calc(100vh - 52px)',
                      zIndex: win.z,
                      borderColor: isFocused ? accentColor : 'rgba(255,255,255,0.16)',
                    }
                  : {
                      position: 'fixed',
                      left: win.x,
                      top: win.y,
                      width: win.w,
                      height: win.h,
                      zIndex: win.z,
                      borderColor: isFocused ? accentColor : 'rgba(255,255,255,0.16)',
                    }
              }
              className={`flex flex-col bg-[#0a111f]/95 backdrop-blur-xl border overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.75)] ${
                win.maximized ? 'rounded-none' : 'rounded-2xl'
              }`}
            >
              {/* WINDOW TITLEBAR (DRAG HANDLE) */}
              <div
                onPointerDown={(e) => {
                  if (win.maximized) return;
                  if ((e.target as HTMLElement).closest('button, a')) return;
                  focusWindow(win.id);
                  setInteracting(true);
                  dragState.current = {
                    type: 'move',
                    winId: win.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: win.x,
                    origY: win.y,
                    origW: win.w,
                    origH: win.h,
                  };
                }}
                onDoubleClick={() => toggleMaximize(win.id)}
                className={`h-10 px-3 flex items-center justify-between gap-2 border-b shrink-0 cursor-move ${
                  isFocused
                    ? 'bg-gradient-to-r from-[#122238] via-[#0e192b] to-[#1a1330] border-white/15'
                    : 'bg-[#0b1220] border-white/10 opacity-85'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-base leading-none">{win.icon}</span>
                  <span className="text-xs font-black text-white truncate">{win.title}</span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {win.iframeSrc && (
                    <a
                      href={win.iframeSrc}
                      target="_blank"
                      rel="noreferrer"
                      title="In eigenem Tab öffnen"
                      className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-[#94a3b8] hover:text-white"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleMinimize(win.id)}
                    className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-[#cbd5e1] cursor-pointer"
                    title="Minimieren"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleMaximize(win.id)}
                    className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-[#cbd5e1] cursor-pointer"
                    title="Maximieren"
                  >
                    {win.maximized ? (
                      <Minimize2 className="w-3.5 h-3.5" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => closeWindow(win.id)}
                    className="w-7 h-7 rounded-lg hover:bg-rose-600 flex items-center justify-center text-[#cbd5e1] hover:text-white cursor-pointer"
                    title="Schließen"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* WINDOW CONTENT */}
              <div className="relative flex-1 min-h-0 bg-[#080d17] overflow-hidden">
                {interacting && (
                  <div className="absolute inset-0 z-30 bg-transparent" />
                )}

                {win.nativeKind === 'terminal' ? (
                  <OsTerminalApp
                    username={username}
                    games={games}
                    onOpenApp={openApp}
                    onPlayGame={openGameWindow}
                    onChangeWallpaper={(wp) => setWallpaper(wp)}
                  />
                ) : win.nativeKind === 'notes' ? (
                  <div className="h-full flex flex-col p-3 gap-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8] flex justify-between">
                      <span>Auto-Save Notizblock</span>
                      <span>{notes.length} Zeichen</span>
                    </div>
                    <textarea
                      value={notes}
                      onChange={(e) => {
                        setNotes(e.target.value);
                        try {
                          localStorage.setItem(OS_NOTES_KEY, e.target.value);
                        } catch {}
                      }}
                      className="flex-1 w-full bg-[#050911] border border-white/10 rounded-xl p-3 text-xs text-white font-mono outline-none resize-none select-text"
                    />
                  </div>
                ) : win.nativeKind === 'settings' ? (
                  <div className="h-full overflow-y-auto p-5 space-y-5">
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#94a3b8] mb-2.5">
                        Live-Wallpaper wählen
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {OS_WALLPAPERS.map((wp) => {
                          const active = wallpaper === wp.id;
                          return (
                            <button
                              key={wp.id}
                              type="button"
                              onClick={() => {
                                setWallpaper(wp.id);
                                playOsChime(660, 0.06);
                              }}
                              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                active
                                  ? 'bg-white/15 border-white text-white'
                                  : 'bg-black/40 border-white/10 text-[#cbd5e1] hover:border-white/30'
                              }`}
                            >
                              <div className="font-bold text-sm">
                                {wp.emoji} {wp.name}
                              </div>
                              <div className="text-[11px] text-[#94a3b8] mt-0.5">{wp.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#94a3b8] mb-2.5">
                        OS-Akzentfarbe
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {ACCENT_PRESETS.map((a) => (
                          <button
                            key={a.color}
                            type="button"
                            onClick={() => setAccentColor(a.color)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                              accentColor === a.color
                                ? 'bg-white/15 border-white text-white'
                                : 'bg-black/40 border-white/10 text-[#cbd5e1]'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full"
                              style={{ backgroundColor: a.color }}
                            />
                            <span>{a.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-2 border-t border-white/10 text-xs">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={soundOn}
                          onChange={(e) => setSoundOn(e.target.checked)}
                        />
                        <span>OS-Soundeffekte aktiv</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showWidget}
                          onChange={(e) => setShowWidget(e.target.checked)}
                        />
                        <span>Desktop-HUD-Widget anzeigen</span>
                      </label>
                    </div>
                  </div>
                ) : win.nativeKind === 'launcher' ? (
                  <div className="h-full overflow-y-auto p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-black text-white">🎮 mich.io Spiele-Launcher</h3>
                        <p className="text-xs text-[#94a3b8]">
                          Klicke auf ein Spiel, um es direkt in einem eigenen OS-Fenster zu starten!
                        </p>
                      </div>
                      <span className="font-mono text-xs text-[#66c0f4]">{games.length} Games</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {games.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => openGameWindow(g)}
                          className="group bg-[#0e1726] border border-white/10 hover:border-[#66c0f4] rounded-xl overflow-hidden text-left transition-all cursor-pointer"
                        >
                          <div className="h-24 bg-[#070c15] overflow-hidden relative">
                            {g.cover_url ? (
                              <img
                                src={g.cover_url}
                                alt={g.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-3xl">
                                🎮
                              </div>
                            )}
                            <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-black/75 text-[10px] font-black text-[#beee11] inline-flex items-center gap-1">
                              <Play className="w-2.5 h-2.5 fill-current" /> RUN
                            </span>
                          </div>
                          <div className="p-2.5">
                            <div className="text-xs font-black text-white truncate">{g.title}</div>
                            <div className="text-[10px] text-[#94a3b8] uppercase">{g.genre}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <iframe
                    src={win.iframeSrc}
                    title={win.title}
                    className="w-full h-full border-0 bg-[#0b1220]"
                    allow="autoplay; fullscreen"
                    allowFullScreen
                  />
                )}
              </div>

              {/* RESIZE HANDLE (BOTTOM-RIGHT) */}
              {!win.maximized && (
                <div
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    focusWindow(win.id);
                    setInteracting(true);
                    dragState.current = {
                      type: 'resize',
                      winId: win.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: win.x,
                      origY: win.y,
                      origW: win.w,
                      origH: win.h,
                    };
                  }}
                  title="Größe ändern"
                  className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize z-40"
                  style={{
                    background: `linear-gradient(135deg, transparent 50%, ${accentColor}aa 50%)`,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* START MENU */}
      {startOpen && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="fixed bottom-[60px] left-3 z-[120] w-[min(430px,calc(100vw-24px))] rounded-2xl bg-[#09111f]/95 backdrop-blur-2xl border border-white/20 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
        >
          {/* User Banner */}
          <div className="p-4 bg-gradient-to-r from-[#112238] to-[#1a1130] border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#2a475e] border border-white/25 overflow-hidden flex items-center justify-center font-black text-white shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={username} className="w-full h-full object-cover" />
                ) : (
                  (username || 'M').charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-white truncate flex items-center gap-1.5">
                  <span>@{username || 'Gast'}</span>
                  {isOfficialMichTeam(username) && (
                    <span className="text-[9px] px-1.5 py-0.5 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4]">
                      TEAM
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-mono text-amber-300">
                  {coins.toLocaleString('de-DE')} 🪙 · {vipName}
                </div>
              </div>
            </div>
            <Link
              href="/store"
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[10px] font-black uppercase inline-flex items-center gap-1 shrink-0"
            >
              <Power className="w-3 h-3" /> Klassik-Ansicht
            </Link>
          </div>

          {/* Search */}
          <div className="p-3 border-b border-white/10">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={startSearch}
                onChange={(e) => setStartSearch(e.target.value)}
                placeholder="Apps & Spiele suchen..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-black/50 border border-white/15 focus:border-[#66c0f4] text-xs text-white outline-none"
              />
            </div>
          </div>

          {/* Apps Grid */}
          <div className="p-3 max-h-[340px] overflow-y-auto space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {filteredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => openApp(app.id)}
                  className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/12 border border-white/5 hover:border-white/20 flex flex-col items-center gap-1 text-center cursor-pointer transition-all"
                >
                  <span className="text-2xl">{app.icon}</span>
                  <span className="text-[11px] font-bold text-white leading-tight line-clamp-1">
                    {app.title}
                  </span>
                </button>
              ))}
            </div>

            {filteredGames.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-[#66c0f4]">
                  Spiele
                </div>
                {filteredGames.slice(0, 6).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => openGameWindow(g)}
                    className="w-full px-3 py-2 rounded-lg bg-white/5 hover:bg-white/15 text-left text-xs font-bold text-white flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate">🎮 {g.title}</span>
                    <span className="text-[10px] text-[#beee11]">RUN</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOTTOM GAMING TASKBAR */}
      <footer className="fixed bottom-0 inset-x-0 h-[52px] z-[110] bg-[#070d19]/90 backdrop-blur-2xl border-t border-white/15 px-3 flex items-center justify-between gap-2">
        {/* Left: Start Button + Running Windows */}
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setStartOpen((o) => !o)}
            style={
              startOpen
                ? { backgroundColor: accentColor, color: '#050a14' }
                : { borderColor: `${accentColor}66` }
            }
            className="shrink-0 h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 border font-black text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-all"
          >
            <Gamepad2 className="w-4 h-4" />
            <span>MICH.IO</span>
          </button>

          <div className="h-5 w-px bg-white/15 shrink-0" />

          {/* Open Windows Pills */}
          <div className="flex items-center gap-1.5 min-w-0">
            {windows.map((win) => {
              const active = activeWinId === win.id && !win.minimized;
              return (
                <button
                  key={win.id}
                  type="button"
                  onClick={() =>
                    active ? toggleMinimize(win.id) : focusWindow(win.id)
                  }
                  style={
                    active
                      ? { borderColor: accentColor, backgroundColor: `${accentColor}26` }
                      : undefined
                  }
                  className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 max-w-[165px] cursor-pointer transition-all ${
                    active
                      ? 'text-white'
                      : 'bg-white/[0.05] border-white/10 text-[#cbd5e1] hover:bg-white/10'
                  }`}
                >
                  <span>{win.icon}</span>
                  <span className="truncate">{win.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: System Tray */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => openApp('bank')}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-black/50 border border-amber-300/35 text-amber-300 font-mono text-xs font-black cursor-pointer hover:bg-white/10"
            title="MichCoins Wallet"
          >
            {coins.toLocaleString('de-DE')} 🪙
          </button>

          <button
            type="button"
            onClick={cycleWallpaper}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-[#cbd5e1] cursor-pointer"
            title="Wallpaper wechseln"
          >
            <Sparkles className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-[#cbd5e1] cursor-pointer"
            title={soundOn ? 'Ton aus' : 'Ton an'}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
          </button>

          <button
            type="button"
            onClick={toggleOsFullscreen}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-[#cbd5e1] cursor-pointer"
            title="OS Vollbild"
          >
            {isFs ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <div className="hidden sm:flex flex-col items-end leading-tight px-2 font-mono">
            <span className="text-xs font-black text-white">{clock.time}</span>
            <span className="text-[9px] text-[#94a3b8]">{clock.date}</span>
          </div>

          <Link
            href="/store"
            className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
            title="Klassischer Store (ohne OS)"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Klassik</span>
          </Link>
        </div>
      </footer>
    </div>
  );
}
