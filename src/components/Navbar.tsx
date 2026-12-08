'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  restoreStateFromSupabaseAccount,
  syncStateToSupabaseAccount,
  clearLocalAccountCache,
} from '@/lib/accountSync';
import {
  Gamepad2,
  UploadCloud,
  User,
  LogOut,
  Search,
  Settings,
  Trophy,
  Crown,
  Zap,
  Newspaper,
  ChevronDown,
  Menu,
  X,
  ShoppingBag,
  Gift,
  Compass,
  Sparkles,
} from 'lucide-react';
import TrophyModal from '@/components/TrophyModal';
import PwaInstallButton from '@/components/PwaInstallButton';
import { getUserAchievementStats } from '@/lib/achievementsStore';
import {
  getCoinsBalance,
  getEquippedFrameItem,
  getEquippedNameGlowItem,
  isXpBoostActive,
  ShopItem,
} from '@/lib/coinsStore';
import { isPremiumUser } from '@/lib/premiumStore';

const GENRE_LINKS = ['Action', 'RPG', 'Horror', 'Platformer', 'Puzzle', 'Strategy'];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [trophyStats, setTrophyStats] = useState({ level: 1, unlockedCount: 0 });
  const [coins, setCoins] = useState(0);
  const [isPremium, setIsPremium] = useState(false);
  const [equippedFrame, setEquippedFrame] = useState<ShopItem | null>(null);
  const [equippedGlow, setEquippedGlow] = useState<ShopItem | null>(null);
  const [xpBoostActive, setXpBoostActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isTrophyModalOpen, setIsTrophyModalOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const categoriesRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const isRestoringRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supabase = createClient();

  useEffect(() => {
    setIsCategoriesOpen(false);
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (categoriesRef.current && !categoriesRef.current.contains(target)) {
        setIsCategoriesOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const scheduleAccountSync = () => {
      if (isRestoringRef.current) return;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        syncStateToSupabaseAccount();
      }, 800);
    };

    const updateStats = () => {
      const s = getUserAchievementStats();
      setTrophyStats({ level: s.level, unlockedCount: s.unlockedCount });
      scheduleAccountSync();
    };
    const updateCoins = () => {
      setCoins(getCoinsBalance());
      setEquippedFrame(getEquippedFrameItem());
      setEquippedGlow(getEquippedNameGlowItem());
      setXpBoostActive(isXpBoostActive());
      scheduleAccountSync();
    };
    const updatePremium = () => {
      setIsPremium(isPremiumUser());
      scheduleAccountSync();
    };
    updateStats();
    updateCoins();
    updatePremium();

    window.addEventListener('mich-achievement-unlocked', updateStats);
    window.addEventListener('mich-coins-updated', updateCoins);
    window.addEventListener('mich-premium-updated', updatePremium);
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      window.removeEventListener('mich-achievement-unlocked', updateStats);
      window.removeEventListener('mich-coins-updated', updateCoins);
      window.removeEventListener('mich-premium-updated', updatePremium);
    };
  }, []);

  useEffect(() => {
    async function hydrateUser(currentUser: any) {
      if (!currentUser) {
        setProfile(null);
        return;
      }
      isRestoringRef.current = true;
      try {
        await restoreStateFromSupabaseAccount(currentUser);
      } finally {
        setTimeout(() => {
          isRestoringRef.current = false;
        }, 150);
      }
      const { data: p } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single();
      setProfile(p);
    }

    async function getUserData() {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
      await hydrateUser(data.user);
    }

    getUserData();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user ?? null);
      if (
        session?.user &&
        (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED')
      ) {
        await hydrateUser(session.user);
      } else if (!session?.user) {
        setProfile(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabase]);

  const handleSignOut = async () => {
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
    await syncStateToSupabaseAccount();
    clearLocalAccountCache();
    await supabase.auth.signOut();
    window.location.reload();
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setIsMobileMenuOpen(false);
    if (q) {
      router.push(`/?q=${encodeURIComponent(q)}`);
    } else {
      router.push('/');
    }
  };

  const username = profile?.username || user?.email?.split('@')[0];
  const displayName = profile?.display_name || username;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname?.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#0b0b13]/85 backdrop-blur-xl border-b border-white/10 shadow-lg shadow-black/30 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand + Clean Pill Nav */}
        <div className="flex items-center gap-4 lg:gap-6 shrink-0">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#fa5c5c] to-[#ff857a] flex items-center justify-center text-white shadow-lg shadow-[#fa5c5c]/25 group-hover:scale-105 transition-transform">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-lg leading-none tracking-tight text-white flex items-center">
                mich<span className="text-[#fa5c5c]">.io</span>
              </span>
              <span className="text-[10px] text-zinc-400 mt-0.5 font-semibold tracking-wide whitespace-nowrap">
                🎄 winter edition
              </span>
            </div>
          </Link>

          {/* Desktop Primary Nav */}
          <nav className="hidden lg:flex items-center gap-1 bg-white/[0.03] border border-white/10 rounded-xl p-1">
            <Link
              href="/"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/')
                  ? 'bg-white/12 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              Entdecken
            </Link>

            {/* Genres & More Dropdown */}
            <div ref={categoriesRef} className="relative">
              <button
                type="button"
                onClick={() => setIsCategoriesOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isCategoriesOpen
                    ? 'bg-white/12 text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <span>Kategorien</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    isCategoriesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isCategoriesOpen && (
                <div className="absolute left-0 top-full mt-2 w-56 rounded-2xl bg-[#141422]/95 backdrop-blur-xl border border-white/12 shadow-2xl p-2 z-50">
                  <div className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    Genres
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {GENRE_LINKS.map((genre) => (
                      <Link
                        key={genre}
                        href={`/?genre=${encodeURIComponent(genre)}`}
                        onClick={() => setIsCategoriesOpen(false)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        {genre}
                      </Link>
                    ))}
                  </div>
                  <div className="my-1.5 border-t border-white/10" />
                  <Link
                    href="/gift"
                    onClick={() => setIsCategoriesOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-pink-300 hover:text-white hover:bg-pink-500/15 transition-colors"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>Geschenke & Codes</span>
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/shop"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/shop')
                  ? 'bg-white/12 text-amber-300 shadow-sm'
                  : 'text-zinc-400 hover:text-amber-300 hover:bg-white/[0.05]'
              }`}
            >
              Shop
            </Link>

            <Link
              href="/news"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/news')
                  ? 'bg-white/12 text-amber-300 shadow-sm'
                  : 'text-zinc-400 hover:text-amber-200 hover:bg-white/[0.05]'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5 text-amber-400" />
              <span>News</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#fa5c5c]" />
            </Link>

            <Link
              href="/advent"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/advent')
                  ? 'bg-red-500/20 text-red-200 border border-red-400/30'
                  : 'text-red-300/90 hover:text-red-200 hover:bg-red-500/10'
              }`}
            >
              <span>🎄</span>
              <span>Advent</span>
            </Link>

            <Link
              href="/event"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/event')
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/35'
                  : 'text-sky-300 hover:text-sky-200 hover:bg-sky-500/10'
              }`}
            >
              <span>🌌</span>
              <span>Event</span>
            </Link>

            <Link
              href="/ai-studio"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/ai-studio')
                  ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/40'
                  : 'text-indigo-300 hover:text-indigo-200 hover:bg-indigo-500/10'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Creative KI</span>
            </Link>
          </nav>
        </div>

        {/* Center: Search */}
        <form onSubmit={handleSearch} className="flex-1 max-w-sm xl:max-w-md hidden md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Spiele oder Creators suchen..."
              className="w-full bg-white/[0.04] text-sm text-white placeholder-zinc-500 pl-9 pr-3 py-1.5 rounded-xl border border-white/10 focus:outline-none focus:border-[#fa5c5c]/70 focus:bg-white/[0.07] transition-all"
            />
          </div>
        </form>

        {/* Right: Compact Status + Upload + User Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Grouped Status Pill: Level + Coins */}
          <div className="hidden sm:flex items-center bg-white/[0.04] border border-white/10 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setIsTrophyModalOpen(true)}
              title="Trophäen-Kabinett öffnen"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-amber-300 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span>Lvl {trophyStats.level}</span>
            </button>
            <div className="w-px h-4 bg-white/10" />
            <Link
              href="/shop"
              title="MichCoins Shop öffnen"
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black text-amber-300 hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <span>🪙</span>
              <span>{coins}</span>
            </Link>
          </div>

          {/* PWA Install Button */}
          <div className="hidden xl:block">
            <PwaInstallButton />
          </div>

          {/* PRO Badge */}
          <Link
            href="/premium"
            title="mich.io PRO Mitgliedschaft"
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-black transition-all border whitespace-nowrap shrink-0 ${
              isPremium
                ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black border-amber-300 shadow-sm shadow-amber-400/20'
                : 'bg-white/[0.04] hover:bg-amber-500/15 text-amber-300 border-amber-400/30'
            }`}
          >
            <Crown className={`w-3.5 h-3.5 ${isPremium ? 'fill-black' : ''}`} />
            <span>{isPremium ? 'PRO' : 'PRO'}</span>
          </Link>

          {/* Upload CTA */}
          <Link
            href="/dashboard/upload"
            className="hidden sm:inline-flex items-center gap-1.5 bg-[#fa5c5c] hover:bg-[#e54b4b] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-md shadow-[#fa5c5c]/20 transition-all whitespace-nowrap shrink-0"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload</span>
          </Link>

          {/* User Account Dropdown or Log In */}
          {user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-all cursor-pointer"
              >
                <div
                  className={`w-7 h-7 rounded-lg bg-[#2a2a3c] overflow-hidden flex items-center justify-center text-zinc-200 shrink-0 ${
                    equippedFrame?.frameClass || ''
                  }`}
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                </div>
                <span
                  className={`hidden md:inline text-xs font-bold max-w-[110px] truncate ${
                    equippedGlow?.glowClass || 'text-zinc-200'
                  }`}
                >
                  {displayName}
                </span>
                {xpBoostActive && (
                  <Zap
                    title="2x XP-Booster aktiv"
                    className="hidden xl:block w-3 h-3 text-amber-400 fill-amber-400 shrink-0"
                  />
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                    isUserMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-[#141422]/95 backdrop-blur-xl border border-white/12 shadow-2xl p-2 z-50">
                  <div className="px-3 py-2.5 border-b border-white/10 mb-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-black truncate ${equippedGlow?.glowClass || 'text-white'}`}>
                        {displayName}
                      </span>
                      {isPremium && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-black">
                          PRO
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate">@{username}</p>
                    {xpBoostActive && (
                      <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 rounded-full">
                        <Zap className="w-2.5 h-2.5" />
                        2x XP-Booster aktiv
                      </div>
                    )}
                  </div>

                  <Link
                    href={`/creator/${username}`}
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <User className="w-4 h-4 text-zinc-400" />
                    <span>Mein Creator-Profil</span>
                  </Link>
                  <Link
                    href="/dashboard"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Compass className="w-4 h-4 text-sky-400" />
                    <span>Creator-Dashboard</span>
                  </Link>
                  <Link
                    href="/dashboard/upload"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <UploadCloud className="w-4 h-4 text-[#fa5c5c]" />
                    <span>Spiel hochladen</span>
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Settings className="w-4 h-4 text-zinc-400" />
                    <span>Profil & Design</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setIsTrophyModalOpen(true);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Trophy className="w-4 h-4 text-amber-400" />
                      <span>Trophäen-Kabinett</span>
                    </span>
                    <span className="text-[10px] font-bold text-amber-300">
                      {trophyStats.unlockedCount} 🏆
                    </span>
                  </button>
                  <Link
                    href="/gift"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Gift className="w-4 h-4 text-pink-400" />
                    <span>Geschenke & Codes</span>
                  </Link>
                  <Link
                    href="/creator-code"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-pink-300 hover:text-pink-200 hover:bg-pink-500/10 transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Creator-Code Dashboard</span>
                  </Link>
                  <Link
                    href="/premium"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:text-amber-200 hover:bg-amber-500/10 transition-colors"
                  >
                    <Crown className="w-4 h-4" />
                    <span>{isPremium ? 'PRO Status verwalten' : 'mich.io PRO holen'}</span>
                  </Link>

                  <div className="my-1.5 border-t border-white/10" />

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Abmelden</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/auth"
              className="text-xs font-bold text-white bg-white/10 hover:bg-white/15 border border-white/10 px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
            >
              Anmelden
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label="Menü öffnen"
            className="lg:hidden p-2 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-zinc-200 cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0d0d17]/95 backdrop-blur-xl px-4 py-4 space-y-4">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Spiele, Genres oder Creators suchen..."
              className="w-full bg-white/[0.05] text-sm text-white placeholder-zinc-400 pl-9 pr-4 py-2.5 rounded-xl border border-white/10 focus:outline-none focus:border-[#fa5c5c]"
            />
          </form>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-bold text-white"
            >
              <Compass className="w-4 h-4 text-[#fa5c5c]" />
              <span>Entdecken</span>
            </Link>
            <Link
              href="/shop"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-bold text-amber-300"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Shop ({coins} 🪙)</span>
            </Link>
            <Link
              href="/news"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-bold text-amber-200"
            >
              <Newspaper className="w-4 h-4 text-amber-400" />
              <span>News</span>
            </Link>
            <Link
              href="/advent"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-400/25 text-xs font-bold text-red-200"
            >
              <span>🎄</span>
              <span>Adventskalender</span>
            </Link>
            <Link
              href="/gift"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-bold text-pink-300"
            >
              <Gift className="w-4 h-4" />
              <span>Geschenke</span>
            </Link>
            <Link
              href="/premium"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs font-bold text-amber-300"
            >
              <Sparkles className="w-4 h-4" />
              <span>mich.io PRO</span>
            </Link>
          </div>

          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-zinc-500 mb-2">
              Genres
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GENRE_LINKS.map((genre) => (
                <Link
                  key={genre}
                  href={`/?genre=${encodeURIComponent(genre)}`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-semibold text-zinc-300"
                >
                  {genre}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-white/10">
            <Link
              href="/dashboard/upload"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex-1 flex items-center justify-center gap-2 bg-[#fa5c5c] text-white py-2.5 rounded-xl text-xs font-bold"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Spiel hochladen</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsTrophyModalOpen(true);
              }}
              className="px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-bold text-amber-300 flex items-center gap-1.5"
            >
              <Trophy className="w-4 h-4" />
              <span>Lvl {trophyStats.level}</span>
            </button>
          </div>
        </div>
      )}

      <TrophyModal
        isOpen={isTrophyModalOpen}
        onClose={() => setIsTrophyModalOpen(false)}
      />
    </header>
  );
}
