'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game } from '@/types/database';
import { getLibraryState, formatPlaytime } from '@/lib/libraryStore';
import { getPurchasedGameIds } from '@/lib/gamePurchasesStore';
import { getOwnedDlcIds } from '@/lib/dlcStore';
import { getCoinsBalance, getOwnedItemIds } from '@/lib/coinsStore';
import { getSeasonPassState, getCurrentTier } from '@/lib/seasonPassStore';
import { getUserAchievementStats } from '@/lib/achievementsStore';
import ScrambleText from '@/components/ScrambleText';
import {
  Play,
  Share2,
  Check,
  Trophy,
  Clock,
  Gamepad2,
  Sparkles,
  Crown,
  ShoppingBag,
  PackagePlus,
  ArrowLeft,
} from 'lucide-react';

export default function Replay2026Page() {
  const supabase = createClient();
  const [games, setGames] = useState<Game[]>([]);
  const [playerName, setPlayerName] = useState('Spieler');
  const [copied, setCopied] = useState(false);

  const [stats, setStats] = useState({
    totalSeconds: 0,
    libraryCount: 0,
    purchasedCount: 0,
    dlcCount: 0,
    shopItemsCount: 0,
    coins: 0,
    passTier: 1,
    passXp: 0,
    hasPass: false,
    unlockedAchievements: 0,
    totalAchievements: 0,
    totalXp: 0,
    playtimeMap: {} as Record<string, number>,
    favoriteIds: [] as string[],
    addedIds: [] as string[],
  });

  useEffect(() => {
    const lib = getLibraryState();
    const purchased = getPurchasedGameIds();
    const dlcs = getOwnedDlcIds();
    const shopItems = getOwnedItemIds();
    const pass = getSeasonPassState();
    const ach = getUserAchievementStats();

    const totalSeconds = Object.values(lib.playtimeSeconds).reduce(
      (sum, s) => sum + (Number(s) || 0),
      0
    );
    const libUnique = new Set([...purchased, ...lib.addedGameIds, ...Object.keys(lib.playtimeSeconds)]);

    setStats({
      totalSeconds,
      libraryCount: libUnique.size,
      purchasedCount: purchased.length,
      dlcCount: dlcs.length,
      shopItemsCount: shopItems.length,
      coins: getCoinsBalance(),
      passTier: getCurrentTier(pass.xp),
      passXp: pass.xp,
      hasPass: pass.hasPass,
      unlockedAchievements: ach.unlockedCount,
      totalAchievements: ach.totalAchievements,
      totalXp: ach.totalXp,
      playtimeMap: lib.playtimeSeconds,
      favoriteIds: lib.favoriteGameIds,
      addedIds: lib.addedGameIds,
    });

    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        const meta = data.user.user_metadata;
        setPlayerName(meta?.display_name || meta?.username || data.user.email?.split('@')[0] || 'Spieler');
      }
    });

    supabase
      .from('games')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (Array.isArray(data)) setGames(data as Game[]);
      });
  }, []);

  // Top 3 most played games (falls back to library/catalog games so the podium always shines)
  const topGames = useMemo(() => {
    const scored = games.map((g) => ({
      game: g,
      seconds: stats.playtimeMap[g.id] || 0,
      isFav: stats.favoriteIds.includes(g.id),
      isAdded: stats.addedIds.includes(g.id),
    }));
    scored.sort((a, b) => {
      if (b.seconds !== a.seconds) return b.seconds - a.seconds;
      if (b.isFav !== a.isFav) return b.isFav ? 1 : -1;
      if (b.isAdded !== a.isAdded) return b.isAdded ? 1 : -1;
      return 0;
    });
    return scored.slice(0, 3);
  }, [games, stats.playtimeMap, stats.favoriteIds, stats.addedIds]);

  // Genre breakdown
  const genreBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    const relevant = games.filter(
      (g) =>
        (stats.playtimeMap[g.id] || 0) > 0 ||
        stats.addedIds.includes(g.id) ||
        stats.favoriteIds.includes(g.id)
    );
    const pool = relevant.length > 0 ? relevant : games;
    pool.forEach((g) => {
      const genre = g.genre || 'Indie';
      counts[genre] = (counts[genre] || 0) + 1;
    });
    const total = Object.values(counts).reduce((s, n) => s + n, 0) || 1;
    return Object.entries(counts)
      .map(([genre, count]) => ({
        genre,
        count,
        percent: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [games, stats.playtimeMap, stats.addedIds, stats.favoriteIds]);

  // Gamer archetype badge
  const archetype = useMemo(() => {
    if (stats.unlockedAchievements >= 10) {
      return { emoji: '🏆', title: 'Trophäen-Jäger', desc: 'Du lässt keinen Erfolg liegen!' };
    }
    if (stats.shopItemsCount >= 8) {
      return { emoji: '💎', title: 'Style-Sammler', desc: 'Dein Profil glänzt wie eine Platin-Karte.' };
    }
    if (stats.dlcCount >= 2) {
      return { emoji: '🎟️', title: 'DLC-Connaisseur', desc: 'Für dich gibt es nur das komplette Erlebnis.' };
    }
    if (stats.passTier >= 10) {
      return { emoji: '⚡', title: 'Season-Grinder', desc: 'Unaufhaltsam auf dem Weg zu Stufe 30.' };
    }
    return { emoji: '🕹️', title: 'Arcade-Entdecker', desc: 'Immer auf der Suche nach dem nächsten Indie-Hit!' };
  }, [stats]);

  const handleShare = () => {
    const topTitle = topGames[0]?.game.title || 'Indie-Games';
    const text = `🎮 Mein mich.io REPLAY 2026!\n👤 ${playerName} (${archetype.emoji} ${archetype.title})\n⏱️ Spielzeit: ${formatPlaytime(stats.totalSeconds)}\n🥇 Top-Spiel: ${topTitle}\n🏆 Erfolge: ${stats.unlockedAchievements}/${stats.totalAchievements} (${stats.totalXp} XP)\n🏅 Season 1 Pass: Stufe ${stats.passTier}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const medalStyles = [
    { label: '🥇 #1 MEISTGESPIELT', border: 'border-[#facc15]', shadow: 'shadow-[8px_8px_0_0_#facc15]', badge: 'bg-[#facc15] text-black' },
    { label: '🥈 #2 FAVORIT', border: 'border-zinc-300', shadow: 'shadow-[6px_6px_0_0_#cbd5e1]', badge: 'bg-zinc-200 text-black' },
    { label: '🥉 #3 DAUERBRENNER', border: 'border-orange-400', shadow: 'shadow-[6px_6px_0_0_#fb923c]', badge: 'bg-orange-400 text-black' },
  ];

  return (
    <div className="min-h-screen bg-[#07070d] bg-[radial-gradient(rgba(250,204,21,0.1)_1px,transparent_1px)] [background-size:26px_26px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-8">
        {/* HERO POSTER */}
        <header className="relative overflow-hidden bg-gradient-to-br from-[#231029] via-[#0e1020] to-[#0a222b] border-[3px] border-[#facc15] shadow-[10px_10px_0_0_#fa5c5c] p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border-2 border-white/25 text-xs font-black uppercase text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Zurück</span>
            </Link>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#facc15] hover:bg-amber-300 text-black font-black uppercase text-xs border-2 border-black shadow-[4px_4px_0_0_#fff] cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{copied ? 'Replay kopiert!' : 'Replay teilen'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8 space-y-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#fa5c5c] text-white border-2 border-white text-[11px] font-black uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                <span>STEAM-STYLE JAHRESRÜCKBLICK</span>
              </span>
              <h1 className="text-5xl sm:text-7xl font-black uppercase tracking-tighter text-white leading-[0.88]">
                <ScrambleText text="REPLAY" />{' '}
                <span className="text-[#facc15]">
                  <ScrambleText text="2026" speedMs={42} />
                </span>
              </h1>
              <p className="text-sm sm:text-base text-zinc-200 max-w-2xl">
                Dein persönliches Jahr auf <strong className="text-white">mich.io</strong>, <strong className="text-[#facc15]">{playerName}</strong> — deine meistgespielten Spiele, Erfolge, Genres &amp; Highlights auf einen Blick.
              </p>
            </div>

            {/* Archetype Card */}
            <div className="lg:col-span-4 bg-black/60 border-2 border-[#facc15] p-5 space-y-1.5 shadow-[5px_5px_0_0_#facc15]">
              <div className="text-[10px] font-mono font-black uppercase tracking-widest text-amber-300">
                // DEIN GAMER-TYP 2026
              </div>
              <div className="text-2xl font-black text-white flex items-center gap-2">
                <span>{archetype.emoji}</span>
                <span>{archetype.title}</span>
              </div>
              <p className="text-xs text-zinc-300">{archetype.desc}</p>
            </div>
          </div>
        </header>

        {/* 6 BIG BENTO STATS */}
        <section className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {[
            { icon: Clock, label: 'Spielzeit', value: formatPlaytime(stats.totalSeconds), color: 'text-sky-300' },
            { icon: Gamepad2, label: 'Bibliothek', value: `${stats.libraryCount} Games`, color: 'text-emerald-300' },
            { icon: Trophy, label: 'Erfolge', value: `${stats.unlockedAchievements}/${stats.totalAchievements}`, color: 'text-[#facc15]' },
            { icon: Crown, label: 'Season 1', value: `Stufe ${stats.passTier}`, color: 'text-amber-300' },
            { icon: PackagePlus, label: 'DLCs', value: `${stats.dlcCount}`, color: 'text-fuchsia-300' },
            { icon: ShoppingBag, label: 'Shop-Items', value: `${stats.shopItemsCount}`, color: 'text-rose-300' },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className="bg-[#0e101c] border-[3px] border-white/20 p-4 space-y-1.5 shadow-[4px_4px_0_0_#000]"
              >
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-400">
                  <Icon className={`w-3.5 h-3.5 ${s.color}`} />
                  <span>{s.label}</span>
                </div>
                <div className={`text-xl font-black ${s.color}`}>{s.value}</div>
              </div>
            );
          })}
        </section>

        {/* TOP 3 MEISTGESPIELTE SPIELE */}
        <section className="space-y-4">
          <h2 className="text-2xl font-black uppercase text-white tracking-tight">
            🥇 Deine Top 3 meistgespielten Spiele
          </h2>
          {topGames.length === 0 ? (
            <div className="bg-[#0e101c] border-2 border-white/20 p-8 text-center text-sm text-zinc-400">
              Starte dein erstes Spiel auf mich.io, um dein Top-3-Podium zu füllen!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {topGames.map((entry, idx) => {
                const style = medalStyles[idx] || medalStyles[2];
                return (
                  <div
                    key={entry.game.id}
                    className={`bg-[#0e101c] border-[3px] ${style.border} ${style.shadow} overflow-hidden flex flex-col justify-between`}
                  >
                    <div>
                      <div className="relative h-40 bg-zinc-900 border-b-2 border-white/15 overflow-hidden">
                        {entry.game.cover_url ? (
                          <img
                            src={entry.game.cover_url}
                            alt={entry.game.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-5xl">🎮</div>
                        )}
                        <span
                          className={`absolute top-3 left-3 px-2.5 py-1 text-[10px] font-black uppercase border border-black ${style.badge}`}
                        >
                          {style.label}
                        </span>
                        {entry.isFav && (
                          <span className="absolute top-3 right-3 px-2 py-1 text-[10px] font-black uppercase bg-[#facc15] text-black border border-black">
                            ★ FAVORIT
                          </span>
                        )}
                      </div>
                      <div className="p-5 space-y-1.5">
                        <div className="text-[10px] font-black uppercase text-zinc-400">
                          {entry.game.genre || 'Indie'}
                        </div>
                        <h3 className="text-xl font-black text-white truncate">
                          {entry.game.title}
                        </h3>
                        <div className="text-xs font-mono font-bold text-sky-300">
                          ⏱️ {formatPlaytime(entry.seconds)}
                        </div>
                      </div>
                    </div>

                    <div className="px-5 pb-5">
                      <Link
                        href={`/games/${entry.game.slug}`}
                        className="w-full py-2.5 bg-white hover:bg-[#facc15] text-black font-black uppercase text-xs border-2 border-black flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-black" />
                        <span>Jetzt spielen</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* GENRE BREAKDOWN */}
        <section className="bg-[#0e101c] border-[3px] border-white shadow-[8px_8px_0_0_#38bdf8] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-black uppercase text-white">
              📊 Deine Top-Genres 2026
            </h2>
            <span className="font-mono text-xs text-sky-300">
              {stats.totalXp.toLocaleString('de-DE')} TROPHÄEN-XP GESAMMELT
            </span>
          </div>

          <div className="space-y-3.5">
            {genreBreakdown.map((g, i) => {
              const barColors = [
                'bg-[#facc15]',
                'bg-[#38bdf8]',
                'bg-[#fa5c5c]',
                'bg-emerald-400',
                'bg-fuchsia-400',
              ];
              return (
                <div key={g.genre} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="text-white uppercase">{g.genre}</span>
                    <span className="font-mono text-zinc-300">
                      {g.percent}% ({g.count} {g.count === 1 ? 'Spiel' : 'Spiele'})
                    </span>
                  </div>
                  <div className="w-full h-4 bg-black border-2 border-white/20 overflow-hidden">
                    <div
                      className={`h-full ${barColors[i % barColors.length]} transition-all`}
                      style={{ width: `${Math.max(8, g.percent)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
