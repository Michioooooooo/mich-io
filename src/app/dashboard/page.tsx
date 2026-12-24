'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game, Profile } from '@/types/database';
import {
  getGameAnalytics,
  isPremiumUser,
  isStudioVipUser,
} from '@/lib/premiumStore';
import {
  DevCoupon,
  getGameCoupons,
  createGameCoupon,
  deleteGameCoupon,
} from '@/lib/devCouponsStore';
import { GameDlc, fetchGameDlcs, getOwnedDlcIds } from '@/lib/dlcStore';
import {
  GameReport,
  getLocalGameReports,
  REPORT_REASONS,
} from '@/lib/reportsStore';
import {
  CreatorCodeRecord,
  DEFAULT_DOUBLE_CREATOR_EVENT,
  DoubleCreatorEventConfig,
  fetchDoubleCreatorEvent,
  getEffectiveCreatorSharePercent,
  isDoubleCreatorEventActive,
  fetchMyCreatorCode,
  claimCreatorEarnedCoins,
} from '@/lib/creatorCodeStore';
import {
  getCoinsBalance,
  getEquippedFrameItem,
  getEquippedTitleItem,
  getEquippedNameGlowItem,
  getEquippedProfileEffectItem,
  canClaimDailyCoins,
  claimDailyCoins,
  getExtraGameSlots,
  isGameBoosted,
  ShopItem,
} from '@/lib/coinsStore';
import ProfileParticlesOverlay from '@/components/ProfileParticlesOverlay';
import { FREE_GAME_SLOT_LIMIT } from '@/lib/realMoneyItems';
import { getUserAchievementStats } from '@/lib/achievementsStore';
import { fetchCreatorFollowState } from '@/lib/followStore';
import { fetchFriendsOverview, fetchMyDirectGifts } from '@/lib/friendsStore';
import { getUserSettings, UserSettings } from '@/lib/userSettingsStore';
import DashboardProfileTab from '@/components/dashboard/DashboardProfileTab';
import DashboardSettingsTab from '@/components/dashboard/DashboardSettingsTab';
import DashboardBundlesTab from '@/components/dashboard/DashboardBundlesTab';
import {
  Gamepad2,
  BarChart3,
  Tag,
  PackagePlus,
  Bug,
  UploadCloud,
  ExternalLink,
  Pencil,
  Copy,
  Check,
  Crown,
  Sparkles,
  Loader2,
  ArrowLeft,
  Heart,
  Wrench,
  User,
  Settings,
  ShoppingBag,
  Trophy,
  Users,
  Gift,
  Bot,
  Plus,
  Trash2,
  Search,
  CheckCircle2,
  AlertCircle,
  Rocket,
  SlidersHorizontal,
} from 'lucide-react';

type DashboardTab = 'overview' | 'games' | 'bundles' | 'analytics' | 'profile' | 'settings';
type GameFilter = 'all' | 'published' | 'maintenance' | 'paid' | 'free';

interface GameSummary {
  game: Game;
  plays: number;
  totalSeconds: number;
  dailyPlays: number[];
  coupons: DevCoupon[];
  dlcs: GameDlc[];
  reports: GameReport[];
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${mins % 60}m`;
  return `${mins}m`;
}

export default function CreatorDashboardPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [summaries, setSummaries] = useState<GameSummary[]>([]);
  const [ownedDlcIds, setOwnedDlcIds] = useState<string[]>([]);

  // Live Economy, Membership, Look & Stats
  const [coins, setCoins] = useState(0);
  const [isPro, setIsPro] = useState(false);
  const [isVip, setIsVip] = useState(false);
  const [canClaimDaily, setCanClaimDaily] = useState(false);
  const [extraSlots, setExtraSlots] = useState(0);
  const [activeFrame, setActiveFrame] = useState<ShopItem | null>(null);
  const [activeTitle, setActiveTitle] = useState<ShopItem | null>(null);
  const [activeGlow, setActiveGlow] = useState<ShopItem | null>(null);
  const [activeEffect, setActiveEffect] = useState<ShopItem | null>(null);
  const [trophyStats, setTrophyStats] = useState({
    level: 1,
    unlockedCount: 0,
    totalAchievements: 0,
    progressPercent: 0,
  });
  const [followerCount, setFollowerCount] = useState(0);
  const [friendsCount, setFriendsCount] = useState(0);
  const [unreadGiftsCount, setUnreadGiftsCount] = useState(0);

  // Creator Code & Event
  const [creatorCode, setCreatorCode] = useState<CreatorCodeRecord | null>(null);
  const [creatorEvent, setCreatorEvent] = useState<DoubleCreatorEventConfig>(
    DEFAULT_DOUBLE_CREATOR_EVENT
  );

  // Settings & Navigation
  const [settings, setSettings] = useState<UserSettings>(() => getUserSettings());
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [gameQuery, setGameQuery] = useState('');
  const [gameFilter, setGameFilter] = useState<GameFilter>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Inline Coupon Creator
  const [couponGameId, setCouponGameId] = useState('');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDiscount, setNewCouponDiscount] = useState(25);
  const [newCouponMaxUses, setNewCouponMaxUses] = useState(50);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  }, []);

  const refreshLocalState = useCallback(() => {
    setCoins(getCoinsBalance());
    setIsPro(isPremiumUser());
    setIsVip(isStudioVipUser());
    setCanClaimDaily(canClaimDailyCoins());
    setExtraSlots(getExtraGameSlots());
    setOwnedDlcIds(getOwnedDlcIds());
    setActiveFrame(getEquippedFrameItem());
    setActiveTitle(getEquippedTitleItem());
    setActiveGlow(getEquippedNameGlowItem());
    setActiveEffect(getEquippedProfileEffectItem());
    const ach = getUserAchievementStats();
    setTrophyStats({
      level: ach.level,
      unlockedCount: ach.unlockedCount,
      totalAchievements: ach.totalAchievements,
      progressPercent: ach.progressPercent,
    });
    setSettings(getUserSettings());
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as DashboardTab | null;
    if (
      tabParam &&
      ['overview', 'games', 'analytics', 'profile', 'settings'].includes(tabParam)
    ) {
      setActiveTab(tabParam);
    }

    refreshLocalState();
    window.addEventListener('mich-coins-updated', refreshLocalState);
    window.addEventListener('mich-premium-updated', refreshLocalState);
    window.addEventListener('mich-achievement-unlocked', refreshLocalState);
    window.addEventListener('mich-settings-updated', refreshLocalState);

    return () => {
      window.removeEventListener('mich-coins-updated', refreshLocalState);
      window.removeEventListener('mich-premium-updated', refreshLocalState);
      window.removeEventListener('mich-achievement-unlocked', refreshLocalState);
      window.removeEventListener('mich-settings-updated', refreshLocalState);
    };
  }, [refreshLocalState]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user || null;
      setUser(currentUser);

      if (!currentUser) {
        setSummaries([]);
        setProfile(null);
        return;
      }

      const [profileRes, gamesRes, myCode, dcEvent, followState, friendsOv, giftsRes] =
        await Promise.all([
          supabase.from('profiles').select('*').eq('id', currentUser.id).single(),
          supabase
            .from('games')
            .select('*')
            .eq('creator_id', currentUser.id)
            .order('created_at', { ascending: false }),
          fetchMyCreatorCode(supabase, currentUser.id),
          fetchDoubleCreatorEvent(supabase),
          fetchCreatorFollowState(supabase, currentUser.id, currentUser.id),
          fetchFriendsOverview(supabase, currentUser.id).catch(() => ({
            friends: [],
            incoming: [],
            outgoing: [],
          })),
          fetchMyDirectGifts(supabase, currentUser.id).catch(() => ({
            received: [],
            sent: [],
            unclaimedCount: 0,
          })),
        ]);

      setProfile((profileRes.data as Profile) || null);
      setCreatorCode(myCode);
      setCreatorEvent(dcEvent);
      setFollowerCount(followState.followerCount);
      setFriendsCount(friendsOv.friends.length);
      setUnreadGiftsCount(giftsRes.unclaimedCount);

      const games = (gamesRes.data || []) as Game[];
      if (games.length > 0 && !couponGameId) {
        setCouponGameId(games[0].id);
      }

      const allReports = getLocalGameReports();
      const nextSummaries: GameSummary[] = await Promise.all(
        games.map(async (game) => {
          const bySlug = getGameAnalytics(game.slug);
          const byId = getGameAnalytics(game.id);
          const plays = Math.max(bySlug.plays, byId.plays);
          const totalSeconds = Math.max(bySlug.totalSeconds, byId.totalSeconds);
          const dailyPlays =
            bySlug.plays >= byId.plays ? bySlug.dailyPlays : byId.dailyPlays;
          const coupons = getGameCoupons(game.id);
          const dlcs = await fetchGameDlcs(supabase, game.id);
          const reports = allReports.filter(
            (r) => r.game_id === game.id || r.game_slug === game.slug
          );
          return { game, plays, totalSeconds, dailyPlays, coupons, dlcs, reports };
        })
      );

      setSummaries(nextSummaries);
    } finally {
      setLoading(false);
    }
  }, [supabase, couponGameId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Derived aggregates
  const totalPlays = summaries.reduce((sum, s) => sum + s.plays, 0);
  const totalSeconds = summaries.reduce((sum, s) => sum + s.totalSeconds, 0);
  const aggregatedDailyPlays = [0, 1, 2, 3, 4, 5, 6].map((dayIdx) =>
    summaries.reduce((sum, s) => sum + (s.dailyPlays[dayIdx] || 0), 0)
  );
  const maxDailyBar = Math.max(1, ...aggregatedDailyPlays);

  const allCoupons = summaries.flatMap((s) =>
    s.coupons.map((c) => ({ ...c, gameTitle: s.game.title }))
  );
  const totalCouponUses = allCoupons.reduce((sum, c) => sum + c.usedCount, 0);
  const allDlcs = summaries.flatMap((s) =>
    s.dlcs.map((d) => ({ ...d, gameTitle: s.game.title }))
  );
  const allReports = summaries.flatMap((s) => s.reports);
  const openReportsCount = allReports.filter((r) => r.status === 'open').length;

  const maxSlots = isPro || isVip ? Infinity : FREE_GAME_SLOT_LIMIT + extraSlots;
  const effectiveSharePercent = getEffectiveCreatorSharePercent(creatorEvent);
  const isDoubleEvent = isDoubleCreatorEventActive(creatorEvent);

  const username =
    profile?.username || user?.email?.split('@')[0] || 'creator';
  const displayName = profile?.display_name || username;

  const filteredSummaries = summaries.filter(({ game }) => {
    const matchesSearch =
      !gameQuery.trim() ||
      game.title.toLowerCase().includes(gameQuery.trim().toLowerCase()) ||
      game.genre.toLowerCase().includes(gameQuery.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (gameFilter === 'published') return game.is_published && !game.is_downtime;
    if (gameFilter === 'maintenance') return Boolean(game.is_downtime) || !game.is_published;
    if (gameFilter === 'paid') return game.pricing_type === 'paid';
    if (gameFilter === 'free') return game.pricing_type !== 'paid';
    return true;
  });

  const handleToggleDowntime = async (game: Game) => {
    const nextDowntime = !game.is_downtime;
    const { error } = await supabase
      .from('games')
      .update({
        is_downtime: nextDowntime,
        downtime_reason: nextDowntime ? 'Wartungsarbeiten aktiv' : null,
      })
      .eq('id', game.id);
    if (!error) {
      setSummaries((prev) =>
        prev.map((item) =>
          item.game.id === game.id
            ? {
                ...item,
                game: {
                  ...item.game,
                  is_downtime: nextDowntime,
                  downtime_reason: nextDowntime ? 'Wartungsarbeiten aktiv' : null,
                },
              }
            : item
        )
      );
      showToast(
        'success',
        nextDowntime
          ? `🔧 Wartungsmodus für „${game.title}“ aktiviert.`
          : `✅ „${game.title}“ ist wieder live!`
      );
    } else {
      showToast('error', 'Wartungsmodus konnte nicht geändert werden.');
    }
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponGameId) {
      showToast('error', 'Bitte wähle zuerst ein Spiel aus.');
      return;
    }
    const res = createGameCoupon(
      couponGameId,
      newCouponCode,
      newCouponDiscount,
      newCouponMaxUses
    );
    if (res.success && res.coupon) {
      setSummaries((prev) =>
        prev.map((item) =>
          item.game.id === couponGameId
            ? { ...item, coupons: [res.coupon!, ...item.coupons] }
            : item
        )
      );
      setNewCouponCode('');
      showToast('success', `🎟️ Dev-Coupon „${res.coupon.code}“ erstellt!`);
    } else {
      showToast('error', res.error || 'Coupon konnte nicht erstellt werden.');
    }
  };

  const handleDeleteCoupon = (gameId: string, couponId: string) => {
    deleteGameCoupon(gameId, couponId);
    setSummaries((prev) =>
      prev.map((item) =>
        item.game.id === gameId
          ? { ...item, coupons: item.coupons.filter((c) => c.id !== couponId) }
          : item
      )
    );
    showToast('success', '🗑️ Coupon gelöscht.');
  };

  const handleClaimDaily = () => {
    const res = claimDailyCoins();
    if (res.success) {
      showToast('success', `🎉 Täglicher Bonus abgeholt: +${res.amount} 🪙!`);
      refreshLocalState();
    } else {
      showToast('error', 'Du hast deinen täglichen Bonus heute schon abgeholt.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 flex flex-col items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="w-8 h-8 animate-spin text-[#fa5c5c]" />
        <p className="text-sm font-bold">Lade mich.io Dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="rounded-3xl bg-[#141422] border border-white/10 p-8 space-y-4 shadow-2xl">
          <Gamepad2 className="w-10 h-10 text-[#fa5c5c] mx-auto" />
          <h1 className="text-2xl font-black text-white">mich.io Command Center</h1>
          <p className="text-sm text-zinc-400">
            Melde dich an, um deine Spiele, Analytics, Cosmetics, Profil-Design &amp; Konto-Einstellungen zentral zu verwalten.
          </p>
          <Link
            href="/auth"
            className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-gradient-to-r from-[#fa5c5c] to-amber-500 text-white font-black text-xs shadow-lg"
          >
            Jetzt anmelden
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-7">
      {/* Top Hero Command Center (Shop + Premium Style) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8-Col Hero */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#23162b] via-[#151526] to-[#0f1727] border border-white/12 p-6 sm:p-8 shadow-2xl flex flex-col justify-between gap-5">
          <div className="absolute -right-20 -top-20 w-72 h-72 bg-[#fa5c5c]/12 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-20 -bottom-20 w-72 h-72 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Startseite</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fa5c5c]/20 border border-[#fa5c5c]/35 text-rose-200 text-[11px] font-black uppercase tracking-wider">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Creator &amp; Konto Command Center</span>
              </span>
              {isDoubleEvent && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-400/35 text-pink-200 text-[11px] font-black">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{creatorEvent.title} ({effectiveSharePercent}% Share)</span>
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Das <span className="text-[#fa5c5c]">mich.io</span> Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl leading-relaxed">
              Alles an einem Ort wie im <strong>Shop &amp; PRO-Studio</strong>: Verwalte deine{' '}
              <strong>Spiele &amp; Analytics</strong>, <strong>Dev-Coupons</strong>, deinen{' '}
              <strong>Support-a-Creator Code</strong>, dein <strong>öffentliches Profil</strong> und alle{' '}
              <strong>Einstellungen</strong>.
            </p>
          </div>

          {/* Live Wallet / Stats Strip & Action Buttons */}
          <div className="relative z-10 space-y-4 pt-3 border-t border-white/10">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <Link
                href="/shop"
                className="px-3.5 py-2.5 rounded-2xl bg-black/40 border border-amber-400/30 hover:border-amber-400/60 transition-colors flex items-center gap-2.5"
              >
                <span className="text-lg">🪙</span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-zinc-400">MichCoins</div>
                  <div className="text-sm font-black text-amber-300 truncate">
                    {coins.toLocaleString('de-DE')}
                  </div>
                </div>
              </Link>

              <div className="px-3.5 py-2.5 rounded-2xl bg-black/40 border border-white/10 flex items-center gap-2.5">
                <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-zinc-400">Gamer-Level</div>
                  <div className="text-sm font-black text-white truncate">
                    Lv.{trophyStats.level}{' '}
                    <span className="text-[11px] text-zinc-400 font-semibold">
                      ({trophyStats.unlockedCount}🏆)
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-black/40 border border-white/10 flex items-center gap-2.5">
                <Gamepad2 className="w-4 h-4 text-[#fa5c5c] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-zinc-400">Game-Slots</div>
                  <div className="text-sm font-black text-white truncate">
                    {summaries.length} / {maxSlots === Infinity ? '∞' : maxSlots}
                  </div>
                </div>
              </div>

              <Link
                href="/friends"
                className="px-3.5 py-2.5 rounded-2xl bg-black/40 border border-sky-400/25 hover:border-sky-400/50 transition-colors flex items-center gap-2.5"
              >
                <Users className="w-4 h-4 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-zinc-400">Community</div>
                  <div className="text-sm font-black text-sky-200 truncate">
                    {followerCount} Follower · {friendsCount} Freunde
                  </div>
                </div>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/dashboard/upload"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#fa5c5c] to-amber-500 hover:brightness-110 text-white font-black text-xs shadow-lg shadow-[#fa5c5c]/20"
              >
                <UploadCloud className="w-4 h-4" />
                <span>+ Neues Spiel hochladen</span>
              </Link>
              <Link
                href={`/creator/${username}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/12 border border-white/12 text-white font-bold text-xs"
              >
                <User className="w-3.5 h-3.5 text-[#fa5c5c]" />
                <span>Öffentliches Profil</span>
                <ExternalLink className="w-3 h-3 text-zinc-400" />
              </Link>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-200 font-bold text-xs"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Shop</span>
              </Link>
              <Link
                href="/assets"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/30 text-indigo-200 font-bold text-xs"
              >
                <span>🧩 Assets</span>
              </Link>
              <Link
                href="/gift"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/30 text-pink-200 font-bold text-xs"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Geschenke{unreadGiftsCount > 0 ? ` (${unreadGiftsCount})` : ''}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Right 4-Col Live Look & Membership Card */}
        <div className="relative overflow-hidden lg:col-span-4 rounded-3xl bg-[#141422]/95 border border-white/10 p-6 shadow-2xl flex flex-col justify-between gap-4">
          <ProfileParticlesOverlay effectKind={activeEffect?.effectKind} />
          <div className="relative z-10 flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
              Dein Look &amp; Status
            </span>
            <span
              className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                isVip
                  ? 'bg-cyan-400/20 text-cyan-200 border-cyan-300/40'
                  : isPro
                  ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                  : 'bg-white/10 text-zinc-300 border-white/15'
              }`}
            >
              {isVip ? '💎 TEAM VIP' : isPro ? '👑 PRO AKTIV' : 'FREE ACCOUNT'}
            </span>
          </div>

          <div className="flex items-center gap-4 bg-black/35 border border-white/10 rounded-2xl p-4">
            <div
              className={`w-16 h-16 rounded-2xl bg-[#222234] flex items-center justify-center text-white overflow-hidden shrink-0 ${
                activeFrame?.frameClass || 'border border-white/20'
              }`}
            >
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-7 h-7 text-zinc-300" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <div className={`text-base font-black truncate ${activeGlow?.glowClass || 'text-white'}`}>
                {displayName}
              </div>
              <div className="text-xs font-bold text-amber-300 truncate">
                {activeTitle ? `${activeTitle.icon} ${activeTitle.name}` : `@${username}`}
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#fa5c5c] to-amber-400"
                    style={{ width: `${trophyStats.progressPercent}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-zinc-400">
                  {trophyStats.progressPercent}% XP
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={handleClaimDaily}
              disabled={!canClaimDaily}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all ${
                canClaimDaily
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-black shadow-lg cursor-pointer'
                  : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
              }`}
            >
              <Gift className="w-4 h-4" />
              <span>
                {canClaimDaily
                  ? `Daily Bonus (+${isPro || isVip ? 50 : 10} 🪙) abholen`
                  : 'Tages-Bonus abgeholt ✓'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="py-2 px-3 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-xs font-bold text-zinc-200 cursor-pointer"
              >
                👤 Profil-Look
              </button>
              <Link
                href="/premium"
                className="py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400/15 to-cyan-400/15 hover:from-amber-400/25 hover:to-cyan-400/25 border border-amber-400/30 text-xs font-black text-amber-200 text-center"
              >
                👑 PRO / VIP →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm font-bold flex items-center gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/15 border-red-500/30 text-red-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Section Navigation (Shop-Style Pill Tabs) */}
      <div className="bg-[#12121c]/90 border border-white/10 rounded-2xl p-2 flex items-center gap-2 overflow-x-auto shadow-lg">
        {[
          { id: 'overview' as const, label: '✨ Übersicht' },
          { id: 'games' as const, label: `🎮 Spiele & Studio (${summaries.length})` },
          { id: 'bundles' as const, label: '💳 Bundles' },
          {
            id: 'analytics' as const,
            label: `📊 Analytics, Coupons & Reports (${allCoupons.length})`,
          },
          { id: 'profile' as const, label: '👤 Profil & Cosmetics' },
          { id: 'settings' as const, label: '⚙️ Einstellungen & Abo' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-[#fa5c5c] to-amber-500 text-white shadow-lg'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Support-a-Creator Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-[#1f1328] via-[#171529] to-[#121c2c] border border-pink-400/30 p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Heart className="w-5 h-5 text-pink-400 fill-pink-400/40" />
                <h2 className="text-lg font-black text-white">🌟 Support-a-Creator Code</h2>
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-200 border border-pink-400/35">
                  {effectiveSharePercent}% CREATOR-ANTEIL
                </span>
                {creatorCode && (
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                      creatorCode.is_active
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                        : 'bg-zinc-500/20 text-zinc-300 border-zinc-400/30'
                    }`}
                  >
                    {creatorCode.is_active ? 'AKTIV' : 'PAUSIERT'}
                  </span>
                )}
              </div>
              {creatorCode ? (
                <p className="text-xs text-zinc-300">
                  Dein Code:{' '}
                  <strong className="font-mono text-pink-300">{creatorCode.code}</strong> ·{' '}
                  <strong>{creatorCode.supporters_count}</strong> Unterstützer ·{' '}
                  <strong>{creatorCode.purchases_count}</strong> Käufe · Verdient:{' '}
                  <strong className="text-amber-300">{creatorCode.earned_coins} 🪙</strong>
                </p>
              ) : (
                <p className="text-xs text-zinc-400">
                  Noch kein eigener Creator-Code aktiv. Schau im Creator-Code Dashboard vorbei!
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {creatorCode && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `https://michioooooooo.github.io/mich-io/shop/?creator=${creatorCode.code}`;
                      navigator.clipboard?.writeText(url);
                      showToast('success', `🔗 Creator-Link kopiert: ${url}`);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Link kopieren</span>
                  </button>
                  <button
                    type="button"
                    disabled={creatorCode.earned_coins <= 0}
                    onClick={async () => {
                      const res = await claimCreatorEarnedCoins(supabase, creatorCode);
                      if (res.success) {
                        setCreatorCode((prev) => (prev ? { ...prev, earned_coins: 0 } : prev));
                        refreshLocalState();
                        showToast('success', `🎉 +${res.coinsClaimed} 🪙 Creator-Coins abgeholt!`);
                      }
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer ${
                      creatorCode.earned_coins > 0
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black hover:brightness-110'
                        : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    🪙 {creatorCode.earned_coins} Coins abholen
                  </button>
                </>
              )}
              <Link
                href="/creator-code"
                className="px-4 py-2.5 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/35 text-pink-200 text-xs font-black"
              >
                Creator-Code Center →
              </Link>
            </div>
          </div>

          {/* 4 KPI Bento Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-5 space-y-2 shadow-xl">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-400">
                <span>Eigene Spiele</span>
                <Gamepad2 className="w-4 h-4 text-[#fa5c5c]" />
              </div>
              <div className="text-3xl font-black text-white">{summaries.length}</div>
              <div className="text-[11px] text-zinc-400">
                {summaries.filter((s) => s.game.pricing_type === 'paid').length} kostenpflichtig ·{' '}
                {summaries.filter((s) => s.game.pricing_type !== 'paid').length} gratis/PWYW
              </div>
            </div>

            <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-5 space-y-2 shadow-xl">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-400">
                <span>Gesamt-Plays</span>
                <BarChart3 className="w-4 h-4 text-sky-400" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-3xl font-black text-sky-300">{totalPlays}</div>
                <div className="flex items-end gap-1 h-7">
                  {aggregatedDailyPlays.map((v, i) => (
                    <div
                      key={i}
                      className="w-1.5 rounded-t bg-sky-400/75"
                      style={{ height: `${Math.max(15, Math.round((v / maxDailyBar) * 100))}%` }}
                    />
                  ))}
                </div>
              </div>
              <div className="text-[11px] text-zinc-400">
                Spielzeit gesamt: {formatDuration(totalSeconds)}
              </div>
            </div>

            <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-5 space-y-2 shadow-xl">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-400">
                <span>Dev-Coupons &amp; DLCs</span>
                <Tag className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-3xl font-black text-emerald-300">
                {allCoupons.length} / {allDlcs.length}
              </div>
              <div className="text-[11px] text-zinc-400">
                {totalCouponUses} Coupon-Einlösungen gesamt
              </div>
            </div>

            <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-5 space-y-2 shadow-xl">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-400">
                <span>Bug-Meldungen</span>
                <Bug className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-3xl font-black text-amber-300">{allReports.length}</div>
              <div className="text-[11px] text-zinc-400">{openReportsCount} offen</div>
            </div>
          </div>

          {/* Quick Studio Shortcuts Bento */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              {
                href: '/dashboard/upload',
                icon: UploadCloud,
                color: 'text-[#fa5c5c]',
                title: 'Spiel hochladen',
                sub: 'HTML5, ZIP, Exe',
              },
              {
                href: '/ai-studio',
                icon: Bot,
                color: 'text-indigo-300',
                title: 'Creative KI',
                sub: 'Games generieren',
              },
              {
                href: '/shop',
                icon: ShoppingBag,
                color: 'text-amber-300',
                title: 'Cosmetics-Shop',
                sub: `${coins} 🪙 Wallet`,
              },
              {
                href: '/premium',
                icon: Crown,
                color: 'text-cyan-300',
                title: 'PRO & VIP',
                sub: isVip ? 'VIP Aktiv' : isPro ? 'PRO Aktiv' : 'Upgrades',
              },
              {
                action: () => setActiveTab('profile'),
                icon: User,
                color: 'text-pink-300',
                title: 'Profil-Editor',
                sub: 'Banner & Looks',
              },
              {
                action: () => setActiveTab('settings'),
                icon: Settings,
                color: 'text-emerald-300',
                title: 'Einstellungen',
                sub: 'Design & Backup',
              },
            ].map((item) => {
              const Icon = item.icon;
              const inner = (
                <div className="h-full rounded-2xl bg-[#141420]/90 hover:bg-[#1a1a2b] border border-white/10 hover:border-white/25 p-4 flex flex-col justify-between gap-2.5 transition-all text-left">
                  <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center">
                    <Icon className={`w-4 h-4 ${item.color}`} />
                  </div>
                  <div>
                    <div className="text-xs font-black text-white">{item.title}</div>
                    <div className="text-[11px] text-zinc-400">{item.sub}</div>
                  </div>
                </div>
              );
              return item.href ? (
                <Link key={item.title} href={item.href}>
                  {inner}
                </Link>
              ) : (
                <button
                  key={item.title}
                  type="button"
                  onClick={item.action}
                  className="cursor-pointer"
                >
                  {inner}
                </button>
              );
            })}
          </div>

          {/* Latest Games Preview */}
          <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <Gamepad2 className="w-5 h-5 text-[#fa5c5c]" />
                <span>Deine aktuellen Spiele ({summaries.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('games')}
                className="text-xs font-bold text-amber-300 hover:underline cursor-pointer"
              >
                Alle verwalten →
              </button>
            </div>

            {summaries.length === 0 ? (
              <div className="text-center py-10 bg-black/25 rounded-2xl border border-white/5 space-y-3">
                <p className="text-sm text-zinc-400">Du hast noch keine Spiele hochgeladen.</p>
                <Link
                  href="/dashboard/upload"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#fa5c5c] text-white font-bold text-xs"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Erstes Spiel hochladen</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {summaries.slice(0, 4).map(({ game, plays, totalSeconds: secs, coupons, dlcs }) => (
                  <div
                    key={game.id}
                    className="rounded-2xl bg-black/35 border border-white/10 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {game.cover_url ? (
                        <img
                          src={game.cover_url}
                          alt={game.title}
                          className="w-16 h-12 rounded-xl object-cover border border-white/10 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                          <Gamepad2 className="w-5 h-5 text-zinc-500" />
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="font-black text-sm text-white truncate">{game.title}</div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                          <span className="font-bold text-amber-300">
                            {game.pricing_type === 'paid'
                              ? `${Number(game.min_price).toFixed(2).replace('.', ',')} €`
                              : game.pricing_type === 'pwyw'
                              ? 'PWYW'
                              : 'Gratis'}
                          </span>
                          <span>• {plays} Plays ({formatDuration(secs)})</span>
                          <span>• {coupons.length} Coupons · {dlcs.length} DLCs</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        href={`/dashboard/edit/${game.id}`}
                        className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                      >
                        Studio
                      </Link>
                      <Link
                        href={`/games/${game.slug}`}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-300"
                        title="Öffnen"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: GAMES & STUDIO */}
      {activeTab === 'games' && (
        <section className="rounded-3xl bg-[#141420]/90 border border-white/10 p-6 sm:p-8 space-y-5 shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Gamepad2 className="w-5 h-5 text-[#fa5c5c]" />
                <span>Deine Spiele &amp; Releases ({filteredSummaries.length})</span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Starte Wartungen, springe direkt ins Website/Build-Studio oder öffne die Live-Seite.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={gameQuery}
                  onChange={(e) => setGameQuery(e.target.value)}
                  placeholder="Spiel suchen..."
                  className="bg-[#0e0e18] border border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-[#fa5c5c]"
                />
              </div>
              <Link
                href="/dashboard/upload"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white font-black text-xs"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>+ Neues Spiel</span>
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all' as const, label: 'Alle' },
              { id: 'published' as const, label: '✅ Live' },
              { id: 'maintenance' as const, label: '🔧 Wartung / Entwurf' },
              { id: 'paid' as const, label: '💳 Kostenpflichtig' },
              { id: 'free' as const, label: '🎁 Gratis / PWYW' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setGameFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  gameFilter === f.id
                    ? 'bg-white text-black'
                    : 'bg-white/[0.05] text-zinc-400 hover:text-white border border-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredSummaries.length === 0 ? (
            <div className="text-center py-12 bg-black/25 rounded-2xl border border-white/5 space-y-3">
              <p className="text-sm text-zinc-400">Keine passenden Spiele gefunden.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSummaries.map(
                ({ game, plays, totalSeconds: secs, dailyPlays, coupons, dlcs, reports }) => {
                  const boosted = isGameBoosted(game.slug);
                  const maxGBar = Math.max(1, ...dailyPlays);
                  return (
                    <div
                      key={game.id}
                      className="rounded-2xl bg-black/35 border border-white/10 p-4 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          {game.cover_url ? (
                            <img
                              src={game.cover_url}
                              alt={game.title}
                              className="w-20 h-14 rounded-xl object-cover border border-white/10 shrink-0"
                            />
                          ) : (
                            <div className="w-20 h-14 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                              <Gamepad2 className="w-6 h-6 text-zinc-500" />
                            </div>
                          )}
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-black text-sm text-white truncate">
                                {game.title}
                              </span>
                              {boosted && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/35">
                                  <Rocket className="w-2.5 h-2.5" /> BOOST
                                </span>
                              )}
                              {game.is_downtime && (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/35">
                                  WARTUNG
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                              <span className="font-bold text-amber-300">
                                {game.pricing_type === 'paid'
                                  ? `${Number(game.min_price).toFixed(2).replace('.', ',')} €`
                                  : game.pricing_type === 'pwyw'
                                  ? 'PWYW'
                                  : 'Gratis'}
                              </span>
                              <span>• {game.genre}</span>
                              <span>• {plays} Plays ({formatDuration(secs)})</span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                              <span>{coupons.length} Coupons</span>
                              <span>• {dlcs.length} DLCs</span>
                              {reports.length > 0 && (
                                <span className="text-red-300 font-bold">
                                  • {reports.length} Meldungen
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Mini 7-day sparkline */}
                        <div className="flex items-end gap-1 h-9 px-2 py-1 rounded-lg bg-white/[0.04] border border-white/5 shrink-0">
                          {dailyPlays.map((v, idx) => (
                            <div
                              key={idx}
                              className="w-1.5 rounded-t bg-[#fa5c5c]/80"
                              style={{ height: `${Math.max(15, Math.round((v / maxGBar) * 100))}%` }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => handleToggleDowntime(game)}
                          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            game.is_downtime
                              ? 'bg-amber-400/20 border-amber-400/40 text-amber-300'
                              : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>{game.is_downtime ? 'Wartung AN' : 'Wartung'}</span>
                        </button>
                        <Link
                          href={`/dashboard/edit/${game.id}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Bearbeiten &amp; Website-Builder</span>
                        </Link>
                        <Link
                          href={`/games/${game.slug}`}
                          className="inline-flex items-center justify-center p-2 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-300"
                          title="Spieleseite öffnen"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ANALYTICS, COUPONS, DLCS & REPORTS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* 7-Day Plays Chart */}
          <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-6 space-y-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-sky-400" />
                  <span>7-Tage Creator Analytics</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Gesamt: <strong className="text-white">{totalPlays}</strong> Plays ·{' '}
                  <strong className="text-sky-300">{formatDuration(totalSeconds)}</strong> Spielzeit
                </p>
              </div>
              {!isPro && !isVip && (
                <Link
                  href="/premium"
                  className="px-3.5 py-2 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-black"
                >
                  👑 PRO Insights freischalten →
                </Link>
              )}
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-36 bg-black/30 border border-white/10 rounded-2xl p-4">
              {aggregatedDailyPlays.map((val, idx) => (
                <div key={idx} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="text-[10px] font-black text-sky-300">{val}</span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-sky-500 to-cyan-300 transition-all"
                      style={{
                        height: `${Math.max(8, Math.round((val / maxDailyBar) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-zinc-500 font-bold">
                    {idx === 6 ? 'Heute' : `T-${6 - idx}`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Dev Coupons + Inline Creator */}
            <div className="rounded-3xl bg-[#141420]/90 border border-emerald-400/20 p-6 space-y-4 shadow-xl">
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-emerald-400" />
                <span>Dev-Coupons verwalten ({allCoupons.length})</span>
              </h2>

              {summaries.length > 0 && (
                <form
                  onSubmit={handleCreateCoupon}
                  className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-3"
                >
                  <div className="text-xs font-black text-emerald-300">
                    + Neuen Rabattcode erstellen
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={couponGameId}
                      onChange={(e) => setCouponGameId(e.target.value)}
                      className="bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      {summaries.map((s) => (
                        <option key={s.game.id} value={s.game.id}>
                          {s.game.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newCouponCode}
                      onChange={(e) => setNewCouponCode(e.target.value)}
                      placeholder="Code z. B. WINTER50"
                      className="bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white uppercase font-mono"
                    />
                    <input
                      type="number"
                      min={5}
                      max={100}
                      value={newCouponDiscount}
                      onChange={(e) => setNewCouponDiscount(Number(e.target.value))}
                      placeholder="Rabatt %"
                      className="bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="number"
                      min={0}
                      value={newCouponMaxUses}
                      onChange={(e) => setNewCouponMaxUses(Number(e.target.value))}
                      placeholder="Max Nutzungen (0=∞)"
                      className="bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Coupon anlegen</span>
                  </button>
                </form>
              )}

              {allCoupons.length === 0 ? (
                <p className="text-xs text-zinc-400">Noch keine Dev-Coupons erstellt.</p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {allCoupons.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl bg-black/35 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-xs text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded">
                            {c.code}
                          </span>
                          <span className="text-xs font-bold text-white">
                            {c.discountPercent >= 100
                              ? '100 % GRATIS'
                              : `-${c.discountPercent} %`}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {c.gameTitle} · Eingelöst: {c.usedCount} /{' '}
                          {c.maxUses > 0 ? c.maxUses : '∞'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(c.code);
                            setCopiedCode(c.id);
                            setTimeout(() => setCopiedCode(null), 1500);
                          }}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
                        >
                          {copiedCode === c.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(c.gameId, c.id)}
                          className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 cursor-pointer"
                          title="Coupon löschen"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* DLCs & Bug Reports */}
            <div className="space-y-6">
              <div className="rounded-3xl bg-[#141420]/90 border border-amber-400/20 p-6 space-y-3 shadow-xl">
                <h2 className="text-base font-black text-white flex items-center gap-2">
                  <PackagePlus className="w-4 h-4 text-amber-400" />
                  <span>DLCs &amp; Season-Pässe ({allDlcs.length})</span>
                </h2>
                {allDlcs.length === 0 ? (
                  <p className="text-xs text-zinc-400">Noch keine DLCs angelegt.</p>
                ) : (
                  <div className="space-y-2">
                    {allDlcs.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-xl bg-black/35 border border-white/10 px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-white">
                            {d.icon} {d.title}
                          </span>
                          <span className="text-zinc-400"> · {d.gameTitle}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-black text-amber-300">{d.price_coins} 🪙</span>
                          {ownedDlcIds.includes(d.id) && (
                            <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full">
                              Verkauft ✓
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl bg-[#141420]/90 border border-red-400/20 p-6 space-y-3 shadow-xl">
                <h2 className="text-base font-black text-white flex items-center gap-2">
                  <Bug className="w-4 h-4 text-red-400" />
                  <span>Bug-Meldungen &amp; Reports ({allReports.length})</span>
                </h2>
                {allReports.length === 0 ? (
                  <p className="text-xs text-zinc-400">
                    Keine offenen Meldungen für deine Spiele. Alles läuft sauber!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {allReports.map((r) => {
                      const reasonMeta = REPORT_REASONS.find((item) => item.id === r.reason);
                      return (
                        <div
                          key={r.id}
                          className="rounded-xl bg-black/35 border border-red-400/20 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-red-300">
                              {reasonMeta?.icon || '⚠️'} {reasonMeta?.label || r.reason}
                            </span>
                            <span className="text-[10px] text-zinc-500">
                              {new Date(r.created_at).toLocaleDateString('de-DE')}
                            </span>
                          </div>
                          <div className="text-zinc-300">
                            {r.details || 'Keine Details angegeben'}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-semibold">
                            Spiel: {r.game_title}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: BUNDLES */}
      {activeTab === 'bundles' && user && (
        <DashboardBundlesTab
          supabase={supabase}
          userId={user.id}
          username={username}
          games={summaries.map((s) => s.game)}
          onToast={showToast}
        />
      )}

      {/* TAB 4: PROFIL & COSMETICS */}
      {activeTab === 'profile' && (
        <DashboardProfileTab
          key={profile?.id || 'guest'}
          supabase={supabase}
          user={user}
          profile={profile}
          isPro={isPro}
          isVip={isVip}
          settings={settings}
          onSettingsChange={setSettings}
          onProfileSaved={(patch) =>
            setProfile((prev) => (prev ? { ...prev, ...patch } : prev))
          }
          onRefreshCosmetics={refreshLocalState}
          onToast={showToast}
        />
      )}

      {/* TAB 5: EINSTELLUNGEN & ABO */}
      {activeTab === 'settings' && (
        <DashboardSettingsTab
          supabase={supabase}
          username={username}
          gamesCount={summaries.length}
          isPro={isPro}
          isVip={isVip}
          settings={settings}
          onSettingsChange={setSettings}
          onRefreshState={refreshLocalState}
          onToast={showToast}
        />
      )}
    </div>
  );
}
