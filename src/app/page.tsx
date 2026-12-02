'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadGames() {
      setLoading(true);
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('games')
          .select('*, creator:profiles(*), files:game_files(*)')
          .eq('is_published', true)
          .order('created_at', { ascending: false });
        setGames(((data || []) as Game[]).filter((g) => !g.is_banned));
      } catch {
        setGames([]);
      } finally {
        setLoading(false);
      }
    }
    loadGames();
  }, []);

  const filteredGames = useMemo(() => {
    let list = games;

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
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter(
        (g) =>
          g.title.toLowerCase().includes(needle) ||
          (g.tagline || '').toLowerCase().includes(needle) ||
          g.genre.toLowerCase().includes(needle) ||
          (g.creator?.username || '').toLowerCase().includes(needle) ||
          (g.creator?.display_name || '').toLowerCase().includes(needle) ||
          (g.tags || []).some((t) => t.toLowerCase().includes(needle))
      );
    }

    return list;
  }, [games, genre, tag, status, filter, q]);

  const featuredGame = games[0] || null;
  const hasActiveFilter = Boolean(
    q || (genre && genre !== 'All') || tag || filter || status
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-8">
      {/* Storefront Bento Hero */}
      {!hasActiveFilter && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Main Spotlight Hero Card */}
          <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1b182d] via-[#131320] to-[#1a1017] border border-white/10 p-6 sm:p-8 shadow-2xl flex flex-col justify-between min-h-[290px]">
            <div className="absolute -right-20 -top-20 w-72 h-72 bg-[#fa5c5c]/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -left-16 -bottom-16 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            {featuredGame ? (
              <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center h-full">
                <div className="md:col-span-7 space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fa5c5c]/15 border border-[#fa5c5c]/30 text-[#ff8585] text-[11px] font-black uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Featured Spotlight · {featuredGame.genre}</span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                    {featuredGame.title}
                  </h1>

                  <p className="text-sm text-zinc-300 line-clamp-2 leading-relaxed">
                    {featuredGame.tagline ||
                      featuredGame.description ||
                      'Entdecke dieses Indie-Highlight direkt auf mich.io.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href={`/games/${featuredGame.slug}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white font-black text-xs shadow-lg shadow-[#fa5c5c]/25 transition-all"
                    >
                      <span>Jetzt spielen / ansehen</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href="/dashboard/upload"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 font-bold text-xs transition-all"
                    >
                      <span>Eigenes Spiel hochladen</span>
                    </Link>
                  </div>
                </div>

                <Link
                  href={`/games/${featuredGame.slug}`}
                  className="md:col-span-5 group relative aspect-[16/10] rounded-2xl overflow-hidden border border-white/15 bg-[#0e0e18] shadow-xl"
                >
                  {featuredGame.cover_url ? (
                    <img
                      src={featuredGame.cover_url}
                      alt={featuredGame.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-600">
                      <Gamepad2 className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end p-3">
                    <span className="text-[11px] font-bold text-white truncate">
                      von {featuredGame.creator?.display_name || featuredGame.creator?.username || 'Indie Dev'}
                    </span>
                  </div>
                </Link>
              </div>
            ) : (
              <div className="relative z-10 space-y-4 my-auto max-w-xl">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fa5c5c]/15 border border-[#fa5c5c]/30 text-[#ff8585] text-[11px] font-black uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>mich.io Storefront</span>
                </span>
                <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                  Spiele, teile & entdecke Indie-Games
                </h1>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  Browser-Spiele, Downloads, Demos, Entwickler-Devlogs und Trophäen — alles an einem Ort.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/dashboard/upload"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white font-black text-xs"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>Spiel hochladen</span>
                  </Link>
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 font-bold text-xs"
                  >
                    <ShoppingBag className="w-4 h-4 text-sky-300" />
                    <span>Zum <span className="line-through opacity-75">Shop</span></span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Right Bento Stack: Advent + 4 Quick Tiles */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <Link
              href="/advent"
              className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2b1019] via-[#1a1524] to-[#0f2421] border border-amber-400/30 p-5 shadow-xl flex items-center justify-between gap-4 hover:border-amber-300/50 transition-all"
            >
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-red-200 bg-red-500/20 border border-red-400/30 px-2.5 py-0.5 rounded-full">
                  <span>🎄</span>
                  <span>Adventskalender</span>
                </div>
                <h2 className="text-base font-black text-white">
                  Täglich Gratis-Items &amp; Überraschungen
                </h2>
                <p className="text-xs text-zinc-300">
                  Öffne dein Türchen für heute →
                </p>
              </div>
              <div className="text-4xl group-hover:scale-110 transition-transform shrink-0">
                🎁
              </div>
            </Link>

            <div className="grid grid-cols-2 gap-3 flex-1">
              <Link
                href="/shop"
                className="rounded-2xl bg-[#141422]/90 hover:bg-[#1a1a2d] border border-white/10 p-4 flex flex-col justify-between transition-all group"
              >
                <ShoppingBag className="w-5 h-5 text-sky-300 group-hover:scale-110 transition-transform" />
                <div className="mt-3">
                  <div className="text-xs font-black text-white line-through opacity-75">Shop</div>
                  <div className="text-[11px] text-sky-300">❄️ Eingefroren</div>
                </div>
              </Link>

              <Link
                href="/premium"
                className="rounded-2xl bg-[#141422]/90 hover:bg-[#1a1a2d] border border-amber-400/20 p-4 flex flex-col justify-between transition-all group"
              >
                <Crown className="w-5 h-5 text-amber-400 group-hover:scale-110 transition-transform" />
                <div className="mt-3">
                  <div className="text-xs font-black text-amber-300">mich.io PRO</div>
                  <div className="text-[11px] text-zinc-400">Unbegrenzt &amp; PRO-Perks</div>
                </div>
              </Link>

              <Link
                href="/gift"
                className="rounded-2xl bg-[#141422]/90 hover:bg-[#1a1a2d] border border-white/10 p-4 flex flex-col justify-between transition-all group"
              >
                <Gift className="w-5 h-5 text-pink-400 group-hover:scale-110 transition-transform" />
                <div className="mt-3">
                  <div className="text-xs font-black text-white">Geschenke</div>
                  <div className="text-[11px] text-zinc-400">Codes einlösen</div>
                </div>
              </Link>

              <Link
                href="/dashboard/upload"
                className="rounded-2xl bg-[#141422]/90 hover:bg-[#1a1a2d] border border-white/10 p-4 flex flex-col justify-between transition-all group"
              >
                <UploadCloud className="w-5 h-5 text-[#fa5c5c] group-hover:scale-110 transition-transform" />
                <div className="mt-3">
                  <div className="text-xs font-black text-white">Creator Studio</div>
                  <div className="text-[11px] text-zinc-400">Spiel veröffentlichen</div>
                </div>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Modern Filter Bar */}
      <section className="bg-[#13131f]/85 border border-white/10 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-[#fa5c5c]" />
          <h2 className="text-sm font-black text-white">
            {q
              ? `Suchergebnisse für "${q}"`
              : tag
              ? `Tag: #${tag}`
              : `Spiele entdecken (${filteredGames.length})`}
          </h2>
          {hasActiveFilter && (
            <Link
              href="/"
              className="text-[11px] font-bold text-[#fa5c5c] hover:underline ml-2"
            >
              Filter zurücksetzen
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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
          {[1, 2, 3].map((i) => (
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
