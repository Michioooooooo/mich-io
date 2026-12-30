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
  Trophy,
  Crown,
  Zap,
  ChevronDown,
  Menu,
  X,
  LayoutDashboard,
  ShieldCheck,
  Users,
  ShoppingBag,
  Sparkles,
  Bot,
  Newspaper,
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

const MORE_PLAY_LINKS = [
  { href: '/os', icon: '🖥️', title: 'mich.io OS', desc: 'Multi-Window Gaming-Desktop im Browser' },
  { href: '/tv', icon: '🎬', title: 'mich.io TV (Trailer)', desc: 'Game-Trailer hochladen & ansehen' },
  { href: '/locker', icon: '🎒', title: 'Mein Spind', desc: 'Cosmetics ausrüsten & Vorschau' },
  { href: '/bank', icon: '🏦', title: 'MichCoins-Bank', desc: 'Tresor & +300 % Flash (60 Min)' },
  { href: '/tournaments', icon: '🏆', title: 'Turniere & Cups', desc: 'Highscores, XP & Preispools' },
  { href: '/workshop', icon: '🔧', title: 'Workshop', desc: 'Mods, Maps, Skins & Textures' },
  { href: '/replay', icon: '📊', title: 'Replay 2026', desc: 'Dein Jahresrückblick' },
  { href: '/news', icon: '📰', title: 'News & Roadmap', desc: 'Updates & Live-Reaktionen' },
  { href: '/friends', icon: '🤝', title: 'Freunde & Geschenke', desc: 'Anfragen & Direkt-Gifts' },
];

const MORE_CREATOR_LINKS = [
  { href: '/sites', icon: '🌐', title: 'Webhosting (Sites)', desc: 'Eigene Websites live hosten' },
  { href: '/books', icon: '📘', title: 'Guides & Comics', desc: 'Game-Guides, Comics & Dev-Bücher' },
  { href: '/ai-studio', icon: '🤖', title: 'Creative KI 2.0', desc: '8 Genres & Live-Remix' },
  { href: '/assets', icon: '🧩', title: 'Dev-Assets', desc: 'Sprites & Templates' },
  { href: '/creator-code', icon: '💸', title: 'Creator-Code', desc: 'Bis zu 100 % Anteil' },
  { href: '/rules', icon: '🛡️', title: 'Regelwerk', desc: 'Sicherheit & Auto-Check' },
];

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
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [socialBadgeCount, setSocialBadgeCount] = useState(0);

  const moreRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const isRestoringRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supabase = createClient();

  useEffect(() => {
    setIsMoreOpen(false);
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (moreRef.current && !moreRef.current.contains(target)) {
        setIsMoreOpen(false);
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

  const isMoreRouteActive = [...MORE_PLAY_LINKS, ...MORE_CREATOR_LINKS].some((l) =>
    pathname?.startsWith(l.href)
  );

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#171a21] border-b border-[#2a475e] shadow-[0_4px_18px_rgba(0,0,0,0.45)] text-[#c7d5e0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* LEFT: Brand */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 bg-gradient-to-br from-[#2a475e] to-[#1b2838] border border-[#66c0f4]/50 flex items-center justify-center text-[#66c0f4] group-hover:text-white transition-colors">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-black text-lg tracking-tight text-white uppercase">
                mich<span className="text-[#66c0f4]">.io</span>
              </span>
              <span className="font-mono text-[9px] font-bold text-[#8f98a0] tracking-widest uppercase mt-0.5">
                STORE &amp; LIBRARY
              </span>
            </div>
          </Link>

          {/* CENTER: Clean Primary Nav (Steam Style) */}
          <nav className="hidden lg:flex items-center gap-1">
            {[
              { href: '/', label: 'Store', activeClass: 'text-[#66c0f4] border-b-2 border-[#66c0f4]' },
              { href: '/library', label: 'Bibliothek', activeClass: 'text-[#66c0f4] border-b-2 border-[#66c0f4]' },
              { href: '/shop', label: 'Punkte-Shop', activeClass: 'text-[#66c0f4] border-b-2 border-[#66c0f4]' },
              { href: '/pass', label: 'Season Pass', activeClass: 'text-[#66c0f4] border-b-2 border-[#66c0f4]' },
            ].map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                    active
                      ? item.activeClass
                      : 'text-[#dcdedf] hover:text-white border-b-2 border-transparent hover:border-[#66c0f4]/40'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {/* Mega Dropdown: Mehr */}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setIsMoreOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                  isMoreOpen || isMoreRouteActive
                    ? 'bg-white/15 text-[#facc15]'
                    : 'text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>Mehr</span>
                {socialBadgeCount > 0 && (
                  <span className="px-1.5 py-0.2 bg-[#fa5c5c] text-white text-[10px] font-black leading-tight">
                    {socialBadgeCount}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${isMoreOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {isMoreOpen && (
                <div className="absolute left-0 top-full mt-3 w-[540px] bg-[#0e0e18] border-[3px] border-white shadow-[10px_10px_0_0_#facc15] p-5 space-y-4 z-50">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-[#facc15] px-2 pb-1">
                        // SPIELEN &amp; EVENTS
                      </div>
                      {MORE_PLAY_LINKS.map((l) => (
                        <Link
                          key={l.href}
                          href={l.href}
                          className="flex items-start gap-2.5 p-2 hover:bg-white/10 border border-transparent hover:border-white/20 transition-all"
                        >
                          <span className="text-lg leading-none mt-0.5">{l.icon}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white flex items-center gap-1.5">
                              <span>{l.title}</span>
                              {l.href === '/friends' && socialBadgeCount > 0 && (
                                <span className="px-1.5 bg-[#fa5c5c] text-white text-[9px]">
                                  {socialBadgeCount}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-zinc-400">{l.desc}</div>
                          </div>
                        </Link>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#66c0f4] px-2 pb-1">
                        // CREATOR &amp; TOOLS
                      </div>
                      {MORE_CREATOR_LINKS.map((l) => (
                        <Link
                          key={l.href}
                          href={l.href}
                          className="flex items-start gap-2.5 p-2 hover:bg-[#2a475e]/60 border border-transparent hover:border-[#66c0f4]/50 transition-all rounded-[2px]"
                        >
                          <span className="text-lg leading-none mt-0.5">{l.icon}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white">{l.title}</div>
                            <div className="text-[10px] text-[#8f98a0]">{l.desc}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {/* Quick Genres Strip */}
                  <div className="pt-3 border-t border-[#2a475e] flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#8f98a0] mr-1">
                      GENRES:
                    </span>
                    {GENRE_LINKS.map((genre) => (
                      <Link
                        key={genre}
                        href={`/?genre=${encodeURIComponent(genre)}`}
                        className="px-2.5 py-1 bg-[#101822] border border-[#2a475e] hover:border-[#66c0f4] hover:text-[#66c0f4] text-[10px] font-bold uppercase text-[#c7d5e0] rounded-[2px]"
                      >
                        {genre}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* RIGHT: Search, Wallet, Level, Upload, Account */}
          <div className="flex items-center gap-2 shrink-0">
            <form onSubmit={handleSearch} className="hidden xl:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Spiel suchen..."
                className="w-40 focus:w-52 transition-all pl-8 pr-2.5 py-1.5 bg-black border-2 border-white/15 focus:border-[#facc15] text-xs font-bold text-white outline-none placeholder:text-zinc-500"
              />
            </form>

            {/* Coins Pill */}
            <Link
              href="/shop"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-black border-2 border-[#facc15]/60 hover:border-[#facc15] text-[#facc15] font-mono text-xs font-black transition-all"
              title="MichCoins Wallet & Shop"
            >
              <span>🪙</span>
              <span className="tabular-nums">{coins.toLocaleString('de-DE')}</span>
            </Link>

            {/* Trophies / Level Button */}
            <button
              type="button"
              onClick={() => setIsTrophyModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-black border-2 border-white/20 hover:border-white text-white font-mono text-xs font-black cursor-pointer transition-all"
              title="Trophäen & Level"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-300" />
              <span>Lv.{trophyStats.level}</span>
              {xpBoostActive && <Zap className="w-3 h-3 text-emerald-400 fill-emerald-400" />}
            </button>

            {/* Upload CTA */}
            <Link
              href="/dashboard/upload"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#5c7e10] hover:bg-[#75a114] text-white border border-[#a4d007]/60 font-bold uppercase tracking-wider text-xs transition-all"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload</span>
            </Link>

            {/* User Account Dropdown or Sign In */}
            {user ? (
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 bg-black border-2 border-white/25 hover:border-[#facc15] cursor-pointer transition-all"
                >
                  <div
                    className={`w-7 h-7 bg-zinc-800 overflow-hidden flex items-center justify-center text-xs font-black ${
                      equippedFrame?.frameClass || ''
                    }`}
                  >
                    {profile?.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt={displayName || 'Avatar'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{(displayName || 'U').charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <span
                    className={`hidden sm:inline text-xs font-black max-w-[90px] truncate ${
                      equippedGlow?.glowClass || 'text-white'
                    }`}
                  >
                    {displayName}
                  </span>
                  {isPremium && <Crown className="w-3.5 h-3.5 text-[#facc15] hidden sm:inline" />}
                  <ChevronDown className="w-3 h-3 text-zinc-400" />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-2.5 w-60 bg-[#0e0e18] border-[3px] border-white shadow-[8px_8px_0_0_#fa5c5c] p-2 space-y-1 z-50">
                    <div className="px-3 py-2 border-b border-white/10">
                      <div className="text-xs font-black text-white truncate">{displayName}</div>
                      <div className="text-[10px] font-mono text-zinc-400 truncate">@{username}</div>
                    </div>

                    <Link
                      href="/dashboard"
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-black text-zinc-200 hover:bg-white hover:text-black transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Creator-Dashboard</span>
                    </Link>
                    <Link
                      href="/dashboard?tab=bundles"
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-black text-zinc-200 hover:bg-white hover:text-black transition-colors"
                    >
                      <Sparkles className="w-4 h-4 text-[#facc15]" />
                      <span>Bundle-Builder</span>
                    </Link>
                    <Link
                      href="/library"
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-black text-zinc-200 hover:bg-white hover:text-black transition-colors"
                    >
                      <Gamepad2 className="w-4 h-4 text-[#38bdf8]" />
                      <span>Meine Bibliothek</span>
                    </Link>
                    <Link
                      href={`/creator/${username}`}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-black text-zinc-200 hover:bg-white hover:text-black transition-colors"
                    >
                      <User className="w-4 h-4" />
                      <span>Öffentliches Profil</span>
                    </Link>
                    <Link
                      href="/friends"
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-black text-zinc-200 hover:bg-white hover:text-black transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <Users className="w-4 h-4" />
                        <span>Freunde &amp; Geschenke</span>
                      </span>
                      {socialBadgeCount > 0 && (
                        <span className="px-1.5 py-0.5 bg-[#fa5c5c] text-white text-[10px]">
                          {socialBadgeCount}
                        </span>
                      )}
                    </Link>
                    <Link
                      href="/premium"
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-black text-[#facc15] hover:bg-[#facc15] hover:text-black transition-colors"
                    >
                      <Crown className="w-4 h-4" />
                      <span>mich.io PRO</span>
                    </Link>
                    <Link
                      href="/admin"
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-black text-zinc-300 hover:bg-white/10 transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span>Admin-Panel</span>
                    </Link>

                    <div className="pt-1 border-t border-white/10">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-black text-red-400 hover:bg-red-500/20 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Abmelden</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth"
                className="px-3.5 py-1.5 bg-[#2a475e] hover:bg-[#66c0f4] hover:text-[#0e141b] text-white border border-[#66c0f4]/50 font-bold uppercase text-xs transition-colors"
              >
                Anmelden
              </Link>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 bg-black border-2 border-white/25 text-white cursor-pointer"
              aria-label="Menü öffnen"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* MOBILE SLIDE-DOWN MENU */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-[#0e0e18] border-t-2 border-white/15 px-4 py-5 space-y-4 shadow-2xl">
            <form onSubmit={handleSearch} className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Spiel suchen..."
                className="w-full pl-9 pr-3 py-2.5 bg-black border-2 border-white/20 text-xs font-bold text-white outline-none"
              />
            </form>

            <div className="grid grid-cols-2 gap-2 text-xs font-black uppercase">
              <Link href="/" className="px-3 py-2.5 bg-black border-2 border-white/20 text-white">
                🎮 Entdecken
              </Link>
              <Link href="/library" className="px-3 py-2.5 bg-sky-400/15 border-2 border-sky-400/50 text-sky-200">
                📚 Bibliothek
              </Link>
              <Link href="/shop" className="px-3 py-2.5 bg-amber-400/15 border-2 border-amber-400/50 text-amber-200 flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Shop ({coins})</span>
              </Link>
              <Link href="/pass" className="px-3 py-2.5 bg-[#facc15]/15 border-2 border-[#facc15]/50 text-[#facc15]">
                🏅 Season Pass
              </Link>
              <Link href="/replay" className="px-3 py-2.5 bg-fuchsia-500/15 border-2 border-fuchsia-400/50 text-fuchsia-200">
                📊 Replay 2026
              </Link>
              <Link href="/ai-studio" className="px-3 py-2.5 bg-indigo-500/15 border-2 border-indigo-400/50 text-indigo-200 flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5" />
                <span>Creative KI</span>
              </Link>
              <Link href="/premium" className="px-3 py-2.5 bg-amber-500/15 border-2 border-amber-400/50 text-amber-200">
                👑 PRO
              </Link>
              <Link href="/news" className="px-3 py-2.5 bg-white/5 border-2 border-white/20 text-zinc-200 flex items-center gap-1.5">
                <Newspaper className="w-3.5 h-3.5 text-amber-400" />
                <span>News</span>
              </Link>
              <Link href="/assets" className="px-3 py-2.5 bg-purple-500/15 border-2 border-purple-400/50 text-purple-200">
                🧩 Dev-Assets
              </Link>
              <Link href="/friends" className="px-3 py-2.5 bg-emerald-500/15 border-2 border-emerald-400/50 text-emerald-200">
                🤝 Freunde {socialBadgeCount > 0 ? `(${socialBadgeCount})` : ''}
              </Link>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
              <Link
                href="/dashboard/upload"
                className="flex-1 py-2.5 bg-[#fa5c5c] text-white border-2 border-white text-center text-xs font-black uppercase"
              >
                + Spiel hochladen
              </Link>
              <PwaInstallButton />
            </div>
          </div>
        )}
      </header>

      <TrophyModal
        isOpen={isTrophyModalOpen}
        onClose={() => setIsTrophyModalOpen(false)}
      />
    </>
  );
}
