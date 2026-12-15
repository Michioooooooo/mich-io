'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { fetchSiteConfigClient } from '@/lib/siteConfigClient';
import GameCard from '@/components/GameCard';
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-7">
      {/* Quick Portal Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/advent"
          className="rounded-2xl bg-gradient-to-br from-[#2a121b] to-[#161322] border border-red-400/30 hover:border-red-400/60 p-4 flex items-center justify-between gap-3 transition-all group"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-red-300">🎄 Dezember</div>
            <div className="text-xs sm:text-sm font-black text-white mt-0.5">Adventskalender</div>
          </div>
          <span className="text-2xl group-hover:scale-110 transition-transform">🎁</span>
        </Link>

        <Link
          href="/shop"
          className="rounded-2xl bg-gradient-to-br from-[#261b0e] to-[#151522] border border-amber-400/30 hover:border-amber-400/60 p-4 flex items-center justify-between gap-3 transition-all group"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300">🎁 -100 % Bundles</div>
            <div className="text-xs sm:text-sm font-black text-white mt-0.5">MichCoins Shop</div>
          </div>
          <ShoppingBag className="w-6 h-6 text-amber-300 group-hover:scale-110 transition-transform shrink-0" />
        </Link>

        <Link
          href="/premium"
          className="rounded-2xl bg-gradient-to-br from-[#0e1f32] to-[#171326] border border-cyan-400/30 hover:border-cyan-400/60 p-4 flex items-center justify-between gap-3 transition-all group"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-cyan-300">💎 TEAM VIP &amp; PRO</div>
            <div className="text-xs sm:text-sm font-black text-white mt-0.5">Mitgliedschaften</div>
          </div>
          <Crown className="w-6 h-6 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
        </Link>

        <Link
          href="/dashboard"
          className="rounded-2xl bg-gradient-to-br from-[#1d1527] to-[#131522] border border-white/15 hover:border-[#fa5c5c]/50 p-4 flex items-center justify-between gap-3 transition-all group"
        >
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-zinc-400">🛠️ Für Entwickler</div>
            <div className="text-xs sm:text-sm font-black text-white mt-0.5">Creator-Dashboard</div>
          </div>
          <LayoutDashboard className="w-6 h-6 text-[#fa5c5c] group-hover:scale-110 transition-transform shrink-0" />
        </Link>
      </div>

      {/* Featured Spotlight Hero */}
      {!hasActiveFilter && featuredGame && (
        <section className="xmas-snow-cap relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1b162d] via-[#131422] to-[#1a1019] border border-white/12 p-6 sm:p-8 shadow-2xl">
          <div className="absolute -right-24 -top-24 w-80 h-80 bg-[#fa5c5c]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-20 -bottom-20 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fa5c5c]/20 border border-[#fa5c5c]/35 text-[#ff9494] text-[11px] font-black uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Spotlight · {featuredGame.genre}</span>
                </span>
                <span className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-bold text-zinc-200">
                  {featuredGame.pricing_type === 'paid'
                    ? `${Number(featuredGame.min_price).toFixed(2).replace('.', ',')} €`
                    : featuredGame.pricing_type === 'pwyw'
                    ? 'PWYW'
                    : 'Kostenlos'}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
                {featuredGame.title}
              </h1>

              <p className="text-xs sm:text-sm text-zinc-300 line-clamp-2 max-w-2xl leading-relaxed">
                {featuredGame.tagline ||
                  featuredGame.description ||
                  'Entdecke dieses Indie-Highlight direkt im Browser oder als Download auf mich.io.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={`/games/${featuredGame.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white font-black text-xs shadow-lg shadow-[#fa5c5c]/25 transition-all"
                >
                  <span>▶ Jetzt spielen / ansehen</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/dashboard/upload"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 font-bold text-xs transition-all"
                >
                  <UploadCloud className="w-4 h-4 text-[#fa5c5c]" />
                  <span>Spiel hochladen</span>
                </Link>
              </div>
            </div>

            {featuredGame.cover_url && (
              <Link
                href={`/games/${featuredGame.slug}`}
                className="lg:col-span-5 block rounded-2xl overflow-hidden border border-white/15 shadow-2xl group"
              >
                <img
                  src={featuredGame.cover_url}
                  alt={featuredGame.title}
                  className="w-full aspect-video object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Search, Sort & Filter Toolbar */}
      <section className="bg-[#13131f]/90 border border-white/10 rounded-3xl p-4 space-y-3.5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-[#fa5c5c]" />
            <h2 className="text-base font-black text-white">
              {localSearch.trim()
                ? `Suche: "${localSearch.trim()}" (${filteredGames.length})`
                : tag
                ? `Tag: #${tag} (${filteredGames.length})`
                : `Alle Spiele (${filteredGames.length})`}
            </h2>
            <span className="hidden sm:inline-block text-[11px] font-bold text-zinc-400 bg-white/5 px-2.5 py-0.5 rounded-full">
              {webCount} im Browser spielbar
            </span>
            {hasActiveFilter && (
              <Link
                href="/"
                onClick={() => setLocalSearch('')}
                className="text-xs font-bold text-[#fa5c5c] hover:underline ml-1"
              >
                Zurücksetzen
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Spiel oder Creator filtern..."
                className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'free_first' | 'paid_first')}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-zinc-200 focus:outline-none focus:border-[#fa5c5c]"
            >
              <option value="newest">Neueste zuerst</option>
              <option value="free_first">Kostenlos zuerst</option>
              <option value="paid_first">Preis: Höchster zuerst</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
          <Link
            href={filter === 'verified' ? '/' : '/?filter=verified'}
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
            href={filter === 'web' ? '/' : '/?filter=web'}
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
            href={status === 'in_development' ? '/' : '/?status=in_development'}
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
                href={g === 'All' ? '/' : `/?genre=${encodeURIComponent(g)}`}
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
