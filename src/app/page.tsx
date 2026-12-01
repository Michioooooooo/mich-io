import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { readSiteConfig } from '@/lib/siteConfigStore';
import GameCard from '@/components/GameCard';
import { Game } from '@/types/database';
import {
  Flame,
  Sparkles,
  Database,
  ArrowRight,
  CheckCircle2,
  Play,
  Globe,
  Wrench,
  ShoppingBag,
  Crown,
  UploadCloud,
  Search,
  X,
  Gift,
  Compass,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

const POPULAR_GENRES = ['All', 'Action', 'RPG', 'Horror', 'Platformer', 'Puzzle', 'Strategy'];

const DEMO_GAMES: Game[] = [
  {
    id: 'demo-1',
    creator_id: 'dev-1',
    title: 'Cyberblade: Overdrive',
    slug: 'cyberblade-overdrive',
    tagline: 'High-octane neon slasher with synthwave soundtrack and fluid acrobatics.',
    description: 'Slash through neon-lit streets in this adrenaline-fueled action game.',
    genre: 'Action',
    tags: ['Cyberpunk', '2D', 'Action', 'Pixel Art'],
    cover_url:
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80',
    screenshots: [],
    is_published: true,
    is_verified: true,
    pricing_type: 'pwyw',
    min_price: 0,
    suggested_price: 4.99,
    theme_bg_color: '#0d0d16',
    theme_text_color: '#ffffff',
    theme_accent_color: '#fa5c5c',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    creator: {
      id: 'dev-1',
      username: 'neon_studio',
      display_name: 'Neon Studio',
      avatar_url: null,
      bio: null,
      website: null,
      created_at: '2026-01-01T00:00:00.000Z',
    },
    files: [
      {
        id: 'f1',
        game_id: 'demo-1',
        display_name: 'Cyberblade_Web_HTML5.zip',
        file_url: '#',
        file_size: 14500000,
        platform: 'web',
        is_web_playable: true,
        version: '1.2.0',
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ],
  },
  {
    id: 'demo-2',
    creator_id: 'dev-2',
    title: 'Whispers in the Pines',
    slug: 'whispers-in-the-pines',
    tagline: 'Atmospheric psychological horror mystery set in a forgotten mountain cabin.',
    description: 'Uncover the truth behind the missing hikers in this chilling indie horror.',
    genre: 'Horror',
    tags: ['Horror', '3D', 'Story Rich', 'Atmospheric'],
    cover_url:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
    screenshots: [],
    is_published: true,
    is_verified: false,
    pricing_type: 'free',
    min_price: 0,
    suggested_price: 0,
    theme_bg_color: '#0d1410',
    theme_text_color: '#e2e8f0',
    theme_accent_color: '#10b981',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    creator: {
      id: 'dev-2',
      username: 'pinecone_games',
      display_name: 'Pinecone Games',
      avatar_url: null,
      bio: null,
      website: null,
      created_at: '2026-01-01T00:00:00.000Z',
    },
    files: [
      {
        id: 'f2',
        game_id: 'demo-2',
        display_name: 'Whispers_Win64.zip',
        file_url: '#',
        file_size: 142000000,
        platform: 'windows',
        is_web_playable: false,
        version: '1.0.1',
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ],
  },
  {
    id: 'demo-3',
    creator_id: 'dev-3',
    title: 'Chrono Dungeon',
    slug: 'chrono-dungeon',
    tagline: 'Turn-based tactical RPG where every step rewinds time around your enemies.',
    description: 'Master time manipulation to defeat ancient dungeon guardians.',
    genre: 'RPG',
    tags: ['RPG', 'Roguelike', 'Turn-Based', 'Pixel Art'],
    cover_url:
      'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80',
    screenshots: [],
    is_published: true,
    is_verified: true,
    pricing_type: 'paid',
    min_price: 4.99,
    suggested_price: 4.99,
    theme_bg_color: '#161024',
    theme_text_color: '#f8fafc',
    theme_accent_color: '#a855f7',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    creator: {
      id: 'dev-3',
      username: 'chrono_works',
      display_name: 'Chrono Works',
      avatar_url: null,
      bio: null,
      website: null,
      created_at: '2026-01-01T00:00:00.000Z',
    },
    files: [
      {
        id: 'f3',
        game_id: 'demo-3',
        display_name: 'ChronoDungeon_Mac_Linux.tar.gz',
        file_url: '#',
        file_size: 32000000,
        platform: 'mac',
        is_web_playable: false,
        version: '0.9.4',
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ],
  },
];

interface HomePageProps {
  searchParams: Promise<{
    genre?: string;
    tag?: string;
    verified?: string;
    q?: string;
    web?: string;
    dev?: string;
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const { genre, tag, verified, q, web, dev } = await searchParams;
  const isVerifiedOnly = verified === 'true';
  const isWebOnly = web === '1';
  const isDevOnly = dev === '1';
  const searchQuery = q?.trim() || '';
  const activeGenre = genre || 'All';

  let games: Game[] = [];
  let isConnectedToSupabase = false;

  try {
    const supabase = await createClient();
    let query = supabase
      .from('games')
      .select('*, creator:profiles(*), files:game_files(*)')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (genre && genre !== 'All') {
      query = query.eq('genre', genre);
    }
    if (tag) {
      query = query.contains('tags', [tag]);
    }
    if (isVerifiedOnly) {
      query = query.eq('is_verified', true);
    }

    const { data, error } = await query;
    if (!error && data && data.length > 0) {
      games = data as Game[];
      isConnectedToSupabase = true;
    } else if (!error && data) {
      isConnectedToSupabase = true;
      games = isVerifiedOnly ? DEMO_GAMES.filter((g) => g.is_verified) : DEMO_GAMES;
    } else {
      games = isVerifiedOnly ? DEMO_GAMES.filter((g) => g.is_verified) : DEMO_GAMES;
    }
  } catch {
    games = isVerifiedOnly ? DEMO_GAMES.filter((g) => g.is_verified) : DEMO_GAMES;
  }

  if (searchQuery) {
    const needle = searchQuery.toLowerCase();
    games = games.filter(
      (g) =>
        g.title.toLowerCase().includes(needle) ||
        (g.tagline || '').toLowerCase().includes(needle) ||
        (g.description || '').toLowerCase().includes(needle) ||
        (g.genre || '').toLowerCase().includes(needle) ||
        (g.creator?.display_name || g.creator?.username || '').toLowerCase().includes(needle)
    );
  }
  if (isWebOnly) {
    games = games.filter((g) => g.files?.some((f) => f.is_web_playable));
  }
  if (isDevOnly) {
    games = games.filter((g) => g.dev_status && g.dev_status !== 'released');
  }

  const hasActiveFilter = Boolean(
    searchQuery || (genre && genre !== 'All') || tag || isVerifiedOnly || isWebOnly || isDevOnly
  );
  const siteConfig = readSiteConfig();
  const pinnedSpotlight = siteConfig.featuredGameSlug
    ? games.find((g) => g.slug === siteConfig.featuredGameSlug && !g.is_banned && !g.is_downtime)
    : null;
  const spotlightGame =
    pinnedSpotlight || games.find((g) => !g.is_banned && !g.is_downtime) || games[0] || null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-9">
      {/* NEW STOREFRONT BENTO HERO */}
      {!hasActiveFilter && spotlightGame ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Main Spotlight Hero Card */}
          <div className="lg:col-span-8 relative rounded-3xl overflow-hidden bg-[#10101b] border border-white/15 shadow-2xl min-h-[340px] flex flex-col justify-end p-6 sm:p-9">
            {spotlightGame.cover_url && (
              <img
                src={spotlightGame.cover_url}
                alt={spotlightGame.title}
                className="absolute inset-0 w-full h-full object-cover opacity-55 scale-105 pointer-events-none"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#08080f] via-[#08080f]/75 to-black/25 pointer-events-none" />

            <div className="relative z-10 space-y-4 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 bg-[#fa5c5c] text-white px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider shadow-lg">
                  <Sparkles className="w-3 h-3" />
                  <span>Spotlight</span>
                </span>
                <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[11px] font-bold text-zinc-200">
                  {spotlightGame.genre}
                </span>
                {spotlightGame.is_verified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/25 border border-sky-400/40 text-[11px] font-bold text-sky-200">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-none drop-shadow-lg">
                {spotlightGame.title}
              </h1>

              <p className="text-zinc-200 text-xs sm:text-sm leading-relaxed line-clamp-2 max-w-xl">
                {spotlightGame.tagline ||
                  spotlightGame.description ||
                  'Entdecke handgemachte Indie-Games direkt im Browser oder als Download auf mich.io.'}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link
                  href={`/games/${spotlightGame.slug}`}
                  className="bg-white hover:bg-zinc-100 text-black px-6 py-3 rounded-xl font-black text-xs sm:text-sm shadow-xl transition-all flex items-center gap-2 hover:scale-[1.03]"
                >
                  <Play className="w-4 h-4 fill-black" />
                  <span>Jetzt spielen</span>
                </Link>

                <Link
                  href="/dashboard/upload"
                  className="bg-black/55 hover:bg-black/75 backdrop-blur-md text-white px-5 py-3 rounded-xl font-bold text-xs sm:text-sm border border-white/20 transition-all flex items-center gap-2"
                >
                  <UploadCloud className="w-4 h-4 text-[#fa5c5c]" />
                  <span>Spiel hochladen</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Bento Action Stack */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {/* Advent Card */}
            <Link
              href="/advent"
              className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#34111e] via-[#1c162b] to-[#0f2421] border border-amber-400/35 hover:border-amber-300/70 p-5 flex flex-col justify-between shadow-xl transition-all hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-400 text-black">
                  🕯️ 1. Advent Special
                </span>
                <span className="text-2xl">🎄</span>
              </div>
              <div className="mt-3">
                <h2 className="text-lg font-black text-white group-hover:text-amber-200 transition-colors">
                  mich.io Adventskalender
                </h2>
                <p className="text-xs text-zinc-300 mt-1">
                  Täglich Gratis-MichCoins, 2x XP & Weihnachts-Cosmetics abholen!
                </p>
              </div>
              <div className="mt-3 text-xs font-black text-amber-300 flex items-center gap-1">
                <span>Türchen öffnen</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Quick Links Grid */}
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/shop"
                className="group rounded-2xl bg-[#131320]/90 border border-white/10 hover:border-amber-400/45 p-4 flex flex-col justify-between transition-all hover:-translate-y-0.5"
              >
                <ShoppingBag className="w-5 h-5 text-amber-300" />
                <div className="mt-3">
                  <div className="text-xs font-black text-white">MichShop</div>
                  <div className="text-[10px] text-zinc-400">Truhen & Skins</div>
                </div>
              </Link>

              <Link
                href="/premium"
                className="group rounded-2xl bg-[#131320]/90 border border-white/10 hover:border-orange-400/45 p-4 flex flex-col justify-between transition-all hover:-translate-y-0.5"
              >
                <Crown className="w-5 h-5 text-orange-300" />
                <div className="mt-3">
                  <div className="text-xs font-black text-white">mich.io PRO</div>
                  <div className="text-[10px] text-zinc-400">2x Coins & Slots</div>
                </div>
              </Link>

              <Link
                href="/gift"
                className="group rounded-2xl bg-[#131320]/90 border border-white/10 hover:border-pink-400/45 p-4 flex flex-col justify-between transition-all hover:-translate-y-0.5"
              >
                <Gift className="w-5 h-5 text-pink-300" />
                <div className="mt-3">
                  <div className="text-xs font-black text-white">Geschenke</div>
                  <div className="text-[10px] text-zinc-400">Code einlösen</div>
                </div>
              </Link>

              <Link
                href="/dashboard/upload"
                className="group rounded-2xl bg-[#131320]/90 border border-white/10 hover:border-[#fa5c5c]/45 p-4 flex flex-col justify-between transition-all hover:-translate-y-0.5"
              >
                <Compass className="w-5 h-5 text-[#fa5c5c]" />
                <div className="mt-3">
                  <div className="text-xs font-black text-white">Studio</div>
                  <div className="text-[10px] text-zinc-400">Game uploaden</div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#1c1329] via-[#151524] to-[#11111a] border border-white/10 p-7 sm:p-10 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#fa5c5c]">
                <Search className="w-3.5 h-3.5" />
                <span>Marktplatz-Filter aktiv</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                {searchQuery
                  ? `Suchergebnisse für „${searchQuery}“`
                  : isWebOnly
                  ? 'Direkt im Browser spielbar'
                  : isDevOnly
                  ? 'Spiele in Entwicklung (Alpha & Beta)'
                  : isVerifiedOnly
                  ? 'Verifizierte Spiele'
                  : `Genre: ${activeGenre}`}
              </h1>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white border border-white/15 self-start sm:self-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>Alle Filter zurücksetzen</span>
            </Link>
          </div>
        </div>
      )}

      {/* Supabase Status Banner */}
      {!isConnectedToSupabase && (
        <div className="bg-[#181826] border border-amber-500/30 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Supabase Connection Ready to Configure</h4>
              <p className="text-xs text-zinc-400 mt-0.5">
                Execute the SQL script in <code className="text-amber-300">supabase/schema.sql</code> in your Supabase project.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/upload"
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 bg-amber-500/10 px-3.5 py-2 rounded-lg border border-amber-500/20 whitespace-nowrap"
          >
            Open Developer Studio →
          </Link>
        </div>
      )}

      {/* Modern Storefront Filter & Grid */}
      <div id="browse-section" className="space-y-6">
        <div className="rounded-2xl bg-[#12121e]/90 border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#fa5c5c]/15 text-[#fa5c5c] flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                Spiele entdecken ({games.length})
              </h2>
              <p className="text-[11px] text-zinc-400">
                Indie-Games für Browser, Windows, macOS & Linux
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            <Link
              href={isVerifiedOnly ? '/' : '/?verified=true'}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                isVerifiedOnly
                  ? 'bg-sky-500 text-white shadow-md'
                  : 'bg-black/40 text-sky-400 hover:text-white border border-sky-500/20'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verified</span>
            </Link>

            <Link
              href={isWebOnly ? '/' : '/?web=1'}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                isWebOnly
                  ? 'bg-emerald-500 text-black shadow-md'
                  : 'bg-black/40 text-emerald-400 hover:text-white border border-emerald-500/20'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Browser</span>
            </Link>

            <Link
              href={isDevOnly ? '/' : '/?dev=1'}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                isDevOnly
                  ? 'bg-amber-400 text-black shadow-md'
                  : 'bg-black/40 text-amber-300 hover:text-white border border-amber-400/20'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>In Entwicklung</span>
            </Link>

            {POPULAR_GENRES.map((g) => {
              const isSelected =
                activeGenre.toLowerCase() === g.toLowerCase() &&
                !isWebOnly &&
                !isDevOnly &&
                !isVerifiedOnly;
              return (
                <Link
                  key={g}
                  href={g === 'All' ? '/' : `/?genre=${g}`}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-[#fa5c5c] text-white shadow-md'
                      : 'bg-black/40 text-zinc-400 hover:text-white border border-white/5'
                  }`}
                >
                  {g}
                </Link>
              );
            })}
          </div>
        </div>

        {games.length === 0 ? (
          <div className="rounded-3xl bg-[#141420] border border-white/10 p-12 text-center space-y-3">
            <p className="text-lg font-extrabold text-white">Keine passenden Spiele gefunden</p>
            <p className="text-xs text-zinc-400">
              Versuche einen anderen Suchbegriff oder setze die Filter zurück.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-xl bg-[#fa5c5c] text-white text-xs font-bold"
            >
              Alle Spiele anzeigen
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {games.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
