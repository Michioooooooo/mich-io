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
  Sparkles,
  Bot,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { fetchFriendsOverview, fetchMyDirectGifts } from '@/lib/friendsStore';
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
  const [socialBadgeCount, setSocialBadgeCount] = useState(0);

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

      try {
        const [ov, gifts] = await Promise.all([
          fetchFriendsOverview(supabase, currentUser.id),
          fetchMyDirectGifts(supabase, currentUser.id),
        ]);
        setSocialBadgeCount(ov.incoming.length + gifts.unclaimedCount);
      } catch {}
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
  }, []);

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
    <header className="sticky top-0 z-50 bg-[#080810]/85 backdrop-blur-2xl border-b border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.45)] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand + Modern Pill Nav */}
        <div className="flex items-center gap-4 lg:gap-5 shrink-0">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#fa5c5c] to-[#ff857a] flex items-center justify-center text-white shadow-lg shadow-[#fa5c5c]/25 group-hover:scale-105 transition-transform">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-lg leading-none tracking-tight text-white">
                mich<span className="text-[#fa5c5c]">.io</span>
              </span>
              <span className="text-[10px] text-sky-200/80 mt-0.5 font-bold tracking-wide whitespace-nowrap">
                ❄️ winter edition
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1 bg-white/[0.04] border border-white/10 rounded-2xl p-1">
            <Link
              href="/"
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/')
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              Entdecken
            </Link>

            <div ref={categoriesRef} className="relative">
              <button
                type="button"
                onClick={() => setIsCategoriesOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isCategoriesOpen
                    ? 'bg-white/15 text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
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
                <div className="absolute left-0 top-full mt-2 w-60 rounded-2xl bg-[#12121e]/98 backdrop-blur-xl border border-white/12 shadow-2xl p-2.5 z-50">
                  <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-zinc-500">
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
                  <div className="my-2 border-t border-white/10" />
                  <Link
                    href="/assets"
                    onClick={() => setIsCategoriesOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold text-indigo-300 hover:text-white hover:bg-indigo-500/15 transition-colors"
                  >
                    <span>🧩</span>
                    <span>Asset- &amp; Template-Shop</span>
                  </Link>
                  <Link
                    href="/gift"
                    onClick={() => setIsCategoriesOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold text-pink-300 hover:text-white hover:bg-pink-500/15 transition-colors"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>Geschenke &amp; Codes</span>
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/shop"
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/shop')
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-400/30'
                  : 'text-zinc-400 hover:text-amber-300 hover:bg-white/[0.06]'
              }`}
            >
              Shop
            </Link>

            <Link
              href="/pass"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                isActive('/pass')
                  ? 'bg-[#facc15] text-black border border-black'
                  : 'text-amber-300 hover:text-amber-200 hover:bg-amber-400/10'
              }`}
            >
              <span>🏅</span>
              <span>Pass</span>
            </Link>

            <Link
              href="/library"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/library')
                  ? 'bg-sky-400/20 text-sky-200 border border-sky-400/35'
                  : 'text-sky-300 hover:text-sky-200 hover:bg-sky-400/10'
              }`}
            >
              <span>📚</span>
              <span>Bibliothek</span>
            </Link>

            <Link
              href="/replay"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                isActive('/replay')
                  ? 'bg-fuchsia-500/25 text-fuchsia-200 border border-fuchsia-400/40'
                  : 'text-fuchsia-300 hover:text-fuchsia-200 hover:bg-fuchsia-500/10'
              }`}
            >
              <span>📊</span>
              <span>Replay 26</span>
            </Link>

            <Link
              href="/ai-studio"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/ai-studio')
                  ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/35'
                  : 'text-indigo-300 hover:text-indigo-200 hover:bg-indigo-500/10'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Creative KI</span>
            </Link>

            <Link
              href="/advent"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/advent')
                  ? 'bg-red-500/20 text-red-200 border border-red-400/30'
                  : 'text-red-300/90 hover:text-red-200 hover:bg-red-500/10'
              }`}
            >
              <span>🎄</span>
              <span>Advent</span>
            </Link>

            <Link
              href="/news"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/news')
                  ? 'bg-white/15 text-amber-200'
                  : 'text-zinc-400 hover:text-amber-200 hover:bg-white/[0.06]'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5 text-amber-400" />
              <span>News</span>
            </Link>

            <Link
              href="/rules"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/rules')
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                  : 'text-zinc-400 hover:text-emerald-300 hover:bg-white/[0.06]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Regeln</span>
            </Link>

            <Link
              href="/friends"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive('/friends')
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                  : 'text-zinc-400 hover:text-sky-300 hover:bg-white/[0.06]'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-sky-400" />
              <span>Freunde</span>
              {socialBadgeCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-pink-500 text-white text-[10px] font-black">
                  {socialBadgeCount}
                </span>
              )}
            </Link>
          </nav>
        </div>

        {/* Center: Search */}
        <form onSubmit={handleSearch} className="flex-1 max-w-xs xl:max-w-sm hidden md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Spiele, Genres oder Creators..."
              className="w-full bg-white/[0.05] hover:bg-white/[0.08] focus:bg-[#12121e] text-xs text-white placeholder-zinc-400 pl-8 pr-3 py-2 rounded-xl border border-white/10 focus:outline-none focus:border-[#fa5c5c] transition-all"
            />
          </div>
        </form>

        {/* Right: Wallet, Trophies, Upload, User */}
        <div className="flex items-center gap-2 shrink-0">
          <PwaInstallButton />

          <Link
            href="/shop"
            title="Zum MichCoins-Shop"
            className="hidden sm:inline-flex items-center gap-1.5 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/25 px-2.5 py-1.5 rounded-xl text-xs font-black text-amber-300 transition-colors"
          >
            <span>🪙</span>
            <span>{coins.toLocaleString('de-DE')}</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsTrophyModalOpen(true)}
            title="Trophäen & Level"
            className="hidden sm:inline-flex items-center gap-1.5 bg-white/[0.05] hover:bg-white/10 border border-white/10 px-2.5 py-1.5 rounded-xl text-xs font-bold text-amber-300 transition-colors cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Lv.{trophyStats.level}</span>
            {xpBoostActive && <Zap className="w-3 h-3 text-emerald-400" />}
          </button>

          <Link
            href="/dashboard/upload"
            className="hidden sm:inline-flex items-center gap-1.5 bg-[#fa5c5c] hover:bg-[#e54b4b] text-white px-3.5 py-1.5 rounded-xl text-xs font-black shadow-md shadow-[#fa5c5c]/20 transition-all whitespace-nowrap"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload</span>
          </Link>

          {user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 transition-all cursor-pointer"
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center overflow-hidden text-xs font-black text-white bg-gradient-to-tr from-[#fa5c5c] to-amber-500 ${
                    equippedFrame?.previewClass || ''
                  }`}
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={displayName || 'Avatar'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (displayName || 'U').slice(0, 1).toUpperCase()
                  )}
                </div>
                <span
                  className={`hidden xl:inline text-xs font-bold max-w-[90px] truncate ${
                    equippedGlow?.previewClass || 'text-zinc-200'
                  }`}
                >
                  {displayName}
                </span>
                {isPremium && <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-[#12121e]/98 backdrop-blur-xl border border-white/12 shadow-2xl p-2 z-50">
                  <div className="px-3 py-2 border-b border-white/10 mb-1.5">
                    <div className="text-xs font-black text-white truncate">{displayName}</div>
                    <div className="text-[11px] text-zinc-400 truncate">@{username}</div>
                  </div>

                  {username && (
                    <Link
                      href={`/creator/${username}`}
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <User className="w-4 h-4 text-[#fa5c5c]" />
                      <span>Mein Profil</span>
                    </Link>
                  )}

                  <Link
                    href="/dashboard"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4 text-sky-400" />
                    <span>Creator-Dashboard</span>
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
                    href="/dashboard/profile"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Settings className="w-4 h-4 text-zinc-400" />
                    <span>Profil &amp; Einstellungen</span>
                  </Link>

                  <Link
                    href="/gift"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Gift className="w-4 h-4 text-pink-400" />
                    <span>Geschenke &amp; Postfach</span>
                  </Link>

                  <Link
                    href="/friends"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-sky-300 hover:text-sky-200 hover:bg-sky-500/10 transition-colors"
                  >
                    <Users className="w-4 h-4 text-sky-400" />
                    <span>Freunde ({socialBadgeCount > 0 ? `${socialBadgeCount} neu` : 'Liste'})</span>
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
              className="text-xs font-black text-white bg-white/10 hover:bg-white/15 border border-white/12 px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap"
            >
              Anmelden
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label="Menü öffnen"
            className="lg:hidden p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-zinc-200 cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0b0b14]/98 backdrop-blur-2xl px-4 py-4 space-y-4">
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
              className="px-3 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-bold text-white"
            >
              🎮 Entdecken
            </Link>
            <Link
              href="/shop"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-amber-400/10 border border-amber-400/25 text-xs font-bold text-amber-300 flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Shop ({coins} 🪙)</span>
            </Link>
            <Link
              href="/pass"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-[#facc15]/15 border border-[#facc15]/40 text-xs font-black text-[#facc15]"
            >
              🏅 Season Pass (S1)
            </Link>
            <Link
              href="/library"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-sky-400/15 border border-sky-400/40 text-xs font-bold text-sky-200"
            >
              📚 Bibliothek &amp; DLCs
            </Link>
            <Link
              href="/replay"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/40 text-xs font-black text-fuchsia-200"
            >
              📊 Replay 2026
            </Link>
            <Link
              href="/ai-studio"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-xs font-bold text-indigo-200 flex items-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Creative KI</span>
            </Link>
            <Link
              href="/assets"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-purple-500/15 border border-purple-400/30 text-xs font-bold text-purple-200"
            >
              🧩 Dev-Assets
            </Link>
            <Link
              href="/advent"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-400/25 text-xs font-bold text-red-200"
            >
              🎄 Adventskalender
            </Link>
            <Link
              href="/news"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-bold text-zinc-200 flex items-center gap-1.5"
            >
              <Newspaper className="w-3.5 h-3.5 text-amber-400" />
              <span>News</span>
            </Link>
            <Link
              href="/gift"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-pink-500/10 border border-pink-400/25 text-xs font-bold text-pink-200 flex items-center gap-1.5"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Geschenke</span>
            </Link>
            <Link
              href="/rules"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-xs font-bold text-emerald-200 flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Regeln</span>
            </Link>
            <Link
              href="/friends"
              onClick={() => setIsMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-sky-500/10 border border-sky-400/25 text-xs font-bold text-sky-200 flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5 text-sky-400" />
              <span>Freunde{socialBadgeCount > 0 ? ` (${socialBadgeCount})` : ''}</span>
            </Link>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
              Genres
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GENRE_LINKS.map((genre) => (
                <Link
                  key={genre}
                  href={`/?genre=${encodeURIComponent(genre)}`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-xs font-semibold text-zinc-300"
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
              className="flex-1 flex items-center justify-center gap-2 bg-[#fa5c5c] text-white py-2.5 rounded-xl text-xs font-black"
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
              <span>Lv.{trophyStats.level}</span>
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
