'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import ScrambleText from '@/components/ScrambleText';
import { createClient } from '@/lib/supabase/client';
import { fetchSiteConfigClient } from '@/lib/siteConfigClient';
import GameCard from '@/components/GameCard';
import GameOfWeekSection from '@/components/GameOfWeekSection';
import { Game } from '@/types/database';
import {
  Gamepad2,
  Flame,
  Sparkles,
  CheckCircle2,
  Crown,
  Gift,
  ShoppingBag,
  UploadCloud,
  ArrowRight,
  Globe,
  Wrench,
  Search,
  LayoutDashboard,
} from 'lucide-react';

const GENRES = ['All', 'Action', 'RPG', 'Horror', 'Platformer', 'Puzzle', 'Strategy'];

function HomeContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  const genre = searchParams.get('genre') || 'All';
  const tag = searchParams.get('tag') || '';
  const filter = searchParams.get('filter') || '';
  const status = searchParams.get('status') || '';

  const [games, setGames] = useState<Game[]>([]);
  const [featuredGameSlug, setFeaturedGameSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [localSearch, setLocalSearch] = useState(q);
  const [sortBy, setSortBy] = useState<'newest' | 'free_first' | 'paid_first'>('newest');

  useEffect(() => {
    setLocalSearch(q);
  }, [q]);

  useEffect(() => {
    async function loadGames() {
      setLoading(true);
      try {
        const supabase = createClient();
        const [{ data }, cfg] = await Promise.all([
          supabase
            .from('games')
            .select('*, creator:profiles(*), files:game_files(*)')
            .eq('is_published', true)
            .order('created_at', { ascending: false }),
          fetchSiteConfigClient(supabase),
        ]);
        setGames(((data || []) as Game[]).filter((g) => !g.is_banned));
        if (cfg?.featuredGameSlug) setFeaturedGameSlug(cfg.featuredGameSlug);
      } catch {
        setGames([]);
      } finally {
        setLoading(false);
      }
    }
    loadGames();
  }, []);

  const filteredGames = useMemo(() => {
    let list = [...games];

    if (genre && genre !== 'All') {
      list = list.filter((g) => g.genre?.toLowerCase() === genre.toLowerCase());
    }
    if (tag) {
      list = list.filter((g) => g.tags?.some((t) => t.toLowerCase() === tag.toLowerCase()));
    }
    if (status === 'in_development') {
      list = list.filter(
        (g) => g.dev_status === 'in_development' || g.dev_status === 'prototype'
      );
    }
    if (filter === 'verified') {
      list = list.filter((g) => g.is_verified);
    }
    if (filter === 'web') {
      list = list.filter((g) => g.files?.some((f) => f.is_web_playable));
    }
    const activeQ = localSearch.trim().toLowerCase();
    if (activeQ) {
      list = list.filter(
        (g) =>
          g.title.toLowerCase().includes(activeQ) ||
          (g.tagline || '').toLowerCase().includes(activeQ) ||
          g.genre.toLowerCase().includes(activeQ) ||
          (g.creator?.username || '').toLowerCase().includes(activeQ) ||
          (g.creator?.display_name || '').toLowerCase().includes(activeQ) ||
          (g.tags || []).some((t) => t.toLowerCase().includes(activeQ))
      );
    }

    if (sortBy === 'free_first') {
      list.sort((a, b) => (a.pricing_type === 'free' ? -1 : 1) - (b.pricing_type === 'free' ? -1 : 1));
    } else if (sortBy === 'paid_first') {
      list.sort((a, b) => (Number(b.min_price) || 0) - (Number(a.min_price) || 0));
    }

    return list;
  }, [games, genre, tag, status, filter, localSearch, sortBy]);

  const featuredGame =
    (featuredGameSlug && games.find((g) => g.slug === featuredGameSlug)) || games[0] || null;
  const webCount = useMemo(
    () => games.filter((g) => g.files?.some((f) => f.is_web_playable)).length,
    [games]
  );
  const hasActiveFilter = Boolean(
    localSearch.trim() || (genre && genre !== 'All') || tag || filter || status
  );

  return (
    <div className="mich-arcade-page max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-7 bg-[#060608] bg-[radial-gradient(#ffffff16_1px,transparent_1px)] [background-size:20px_20px]">
      <style>{`
        .mich-arcade-page .rounded-3xl,
        .mich-arcade-page .rounded-2xl,
        .mich-arcade-page .rounded-xl,
        .mich-arcade-page .rounded-lg {
          border-radius: 2px !important;
        }
      `}</style>

      {/* Doomsday × mich.io Event Banner */}
      <div className="bg-gradient-to-r from-[#062419] via-[#0b1f1c] to-[#1a1808] border border-emerald-400/60 p-5 sm:p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-black uppercase tracking-widest">
            <span>💚 DOOMSDAY × MICH.IO EVENT</span>
            <span>·</span>
            <span className="text-amber-300">300 % CREATOR-ANTEIL</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            300 % Creator-Anteil + Doomsday Shop-Drop &amp; +500 Pass-XP!
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300">
            Exklusiv zum Event bis 28.12.: <strong>Emerald Doom-Aura</strong>, <strong>Multiverse-Rift Partikel</strong>, <strong>Doom-Synth</strong>, <strong>Doomsday Spiel-Theme</strong> &amp; satte <strong>300 % Creator-Beteiligung</strong>!
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            href="/shop"
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase text-xs"
          >
            Event-Shop →
          </Link>
          <Link
            href="/pass"
            className="px-4 py-2.5 bg-black/50 hover:bg-white/10 border border-emerald-400/40 text-emerald-200 font-bold uppercase text-xs"
          >
            +500 Pass-XP
          </Link>
          <Link
            href="/creator-code"
            className="px-4 py-2.5 bg-black/50 hover:bg-white/10 border border-amber-400/40 text-amber-300 font-bold uppercase text-xs"
          >
            300 % Anteil
          </Link>
        </div>
      </div>

      {/* Quick Portal Strip (Neo-Brutalist Arcade Tiles) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 font-mono">
        <Link
          href="/pass"
          className="bg-[#0b0b0f] border-[3px] border-white hover:bg-[#ef4444] p-4 flex items-center justify-between gap-3 transition-all shadow-[5px_5px_0_0_#ef4444] hover:shadow-[5px_5px_0_0_#fff] group"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-[#facc15] group-hover:text-black">// SEASON_1</div>
            <div className="text-xs sm:text-sm font-black uppercase text-white group-hover:text-black mt-0.5">BATTLEPASS</div>
          </div>
          <span className="text-2xl">🏅</span>
        </Link>

        <Link
          href="/shop"
          className="bg-[#0b0b0f] border-[3px] border-white hover:bg-[#facc15] p-4 flex items-center justify-between gap-3 transition-all shadow-[5px_5px_0_0_#facc15] hover:shadow-[5px_5px_0_0_#fff] group"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-[#4ade80] group-hover:text-black">// -100%_DEAL</div>
            <div className="text-xs sm:text-sm font-black uppercase text-white group-hover:text-black mt-0.5">COIN_SHOP</div>
          </div>
          <ShoppingBag className="w-6 h-6 text-[#facc15] group-hover:text-black shrink-0" />
        </Link>

        <Link
          href="/premium"
          className="bg-[#0b0b0f] border-[3px] border-white hover:bg-[#22d3ee] p-4 flex items-center justify-between gap-3 transition-all shadow-[5px_5px_0_0_#22d3ee] hover:shadow-[5px_5px_0_0_#fff] group"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-[#22d3ee] group-hover:text-black">// VIP_&_PRO</div>
            <div className="text-xs sm:text-sm font-black uppercase text-white group-hover:text-black mt-0.5">MEMBERSHIP</div>
          </div>
          <Crown className="w-6 h-6 text-[#22d3ee] group-hover:text-black shrink-0" />
        </Link>

        <Link
          href="/dashboard"
          className="bg-[#0b0b0f] border-[3px] border-white hover:bg-[#fa5c5c] p-4 flex items-center justify-between gap-3 transition-all shadow-[5px_5px_0_0_#fa5c5c] hover:shadow-[5px_5px_0_0_#fff] group"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-[#fa5c5c] group-hover:text-black">// DEV_TOOLS</div>
            <div className="text-xs sm:text-sm font-black uppercase text-white group-hover:text-black mt-0.5">DASHBOARD</div>
          </div>
          <LayoutDashboard className="w-6 h-6 text-[#fa5c5c] group-hover:text-black shrink-0" />
        </Link>
      </div>

      {/* Featured Spotlight Hero (Neo-Brutalist Cartridge Poster) */}
      {!hasActiveFilter && featuredGame && (
        <section className="relative overflow-hidden bg-[#0b0b0f] border-[3px] border-white shadow-[8px_8px_0_0_#facc15]">
          <div className="h-3 w-full bg-[repeating-linear-gradient(45deg,#facc15,#facc15_12px,#09090b_12px,#09090b_24px)] border-b-2 border-white" />
          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2 font-mono">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#fa5c5c] border-2 border-white text-white text-[11px] font-black uppercase tracking-widest shadow-[3px_3px_0_0_#000]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>SPOTLIGHT // {featuredGame.genre}</span>
                </span>
                <span className="px-3 py-1 bg-[#facc15] border-2 border-white text-[11px] font-black uppercase text-black">
                  {featuredGame.pricing_type === 'paid'
                    ? `${Number(featuredGame.min_price).toFixed(2).replace('.', ',')} €`
                    : featuredGame.pricing_type === 'pwyw'
                    ? 'PWYW'
                    : 'FREE'}
                </span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter text-white leading-none">
                <ScrambleText text={featuredGame.title} />
              </h1>

              <p className="font-mono text-xs sm:text-sm text-zinc-200 border-l-4 border-[#facc15] pl-3 line-clamp-2 max-w-2xl leading-relaxed">
                {featuredGame.tagline ||
                  featuredGame.description ||
                  'Entdecke dieses Indie-Highlight direkt im Browser oder als Download auf mich.io.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2 font-mono">
                <Link
                  href={`/games/${featuredGame.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#4ade80] hover:bg-white text-black font-black text-xs uppercase border-2 border-white shadow-[4px_4px_0_0_#fff] transition-colors"
                >
                  <span>▶ RUN_GAME</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/dashboard/upload"
                  className="inline-flex items-center gap-2 px-4 py-3 bg-black hover:bg-[#22d3ee] hover:text-black border-2 border-white text-white font-black text-xs uppercase shadow-[4px_4px_0_0_#22d3ee] transition-colors"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>UPLOAD_GAME</span>
                </Link>
              </div>
            </div>

            {featuredGame.cover_url && (
              <Link
                href={`/games/${featuredGame.slug}`}
                className="lg:col-span-5 block overflow-hidden border-[3px] border-white shadow-[6px_6px_0_0_#fa5c5c] group"
              >
                <img
                  data-scroll-parallax=""
                  src={featuredGame.cover_url}
                  alt={featuredGame.title}
                  className="w-full aspect-video object-cover scale-105 group-hover:scale-110 transition-transform duration-300"
                />
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Weekly Game of the Week Live Voting */}
      {!loading && games.length > 0 && <GameOfWeekSection games={games} />}

      {/* Search, Sort & Filter Toolbar (Brutalist Terminal Bar) */}
      <section className="bg-[#0b0b0f] border-[3px] border-white p-4 space-y-3.5 shadow-[6px_6px_0_0_#22d3ee] font-mono">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Flame className="w-5 h-5 text-[#fa5c5c]" />
            <h2 className="text-base font-black uppercase text-white">
              {localSearch.trim()
                ? `SEARCH: "${localSearch.trim()}" [${filteredGames.length}]`
                : tag
                ? `TAG: #${tag} [${filteredGames.length}]`
                : `// ARCADE_CATALOG [${filteredGames.length}]`}
            </h2>
            <span className="hidden sm:inline-block text-[10px] font-black uppercase text-black bg-[#4ade80] px-2 py-0.5 border border-white">
              {webCount} WEB_READY
            </span>
            {hasActiveFilter && (
              <Link
                href="/store"
                onClick={() => setLocalSearch('')}
                className="text-xs font-black uppercase text-[#facc15] underline ml-1"
              >
                RESET
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-[#facc15] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="SPIEL / DEV SUCHEN..."
                className="w-full bg-black border-2 border-white pl-9 pr-3 py-2 text-xs font-bold text-white placeholder-zinc-500 focus:outline-none focus:border-[#facc15]"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'free_first' | 'paid_first')}
              className="bg-black border-2 border-white px-3 py-2 text-xs font-black uppercase text-white focus:outline-none focus:border-[#facc15]"
            >
              <option value="newest">NEUESTE</option>
              <option value="free_first">GRATIS</option>
              <option value="paid_first">PREIS ↓</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
          <Link
            href={filter === 'verified' ? '/store' : '/store?filter=verified'}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
              filter === 'verified'
                ? 'bg-sky-500/20 border-sky-400/40 text-sky-300'
                : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/10'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
            <span>Verified</span>
          </Link>

          <Link
            href={filter === 'web' ? '/store' : '/store?filter=web'}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
              filter === 'web'
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/10'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            <span>Browser</span>
          </Link>

          <Link
            href={status === 'in_development' ? '/store' : '/store?status=in_development'}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
              status === 'in_development'
                ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/10'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 text-amber-400" />
            <span>In Entwicklung</span>
          </Link>

          <div className="hidden sm:block w-px h-5 bg-white/10 mx-1" />

          {GENRES.map((g) => {
            const active = genre.toLowerCase() === g.toLowerCase();
            return (
              <Link
                key={g}
                href={g === 'All' ? '/store' : `/store?genre=${encodeURIComponent(g)}`}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#fa5c5c] text-white'
                    : 'bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {g}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Games Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-64 rounded-2xl bg-[#141422]/80 border border-white/10 animate-pulse"
            />
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="text-center py-20 rounded-3xl bg-[#141422]/60 border border-white/10 space-y-3">
          <Gamepad2 className="w-12 h-12 mx-auto text-zinc-600" />
          <h3 className="text-lg font-black text-white">Keine Spiele gefunden</h3>
          <p className="text-xs text-zinc-400">
            Passe deine Filter an oder lade das erste Spiel in dieser Kategorie hoch.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-zinc-400 text-sm">
          Lade Spiele...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
