'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import ProfileTrophyShowcase from '@/components/ProfileTrophyShowcase';
import ProfileParticlesOverlay from '@/components/ProfileParticlesOverlay';
import OfficialTelemetryBox from '@/components/OfficialTelemetryBox';
import {
  getEquippedFrameItem,
  getEquippedNameGlowItem,
  getEquippedProfileEffectItem,
  getEquippedTitleItem,
  isZeroPointExclusiveUser,
  type ProfileEffectKind,
  type ShopItem,
} from '@/lib/coinsStore';
import { getUserAchievementStats } from '@/lib/achievementsStore';
import {
  GuestbookEntry,
  addGuestbookEntry,
  fetchGuestbookEntries,
} from '@/lib/guestbookStore';
import { getSeasonPassState, getCurrentTier } from '@/lib/seasonPassStore';
import { getLibraryState, formatPlaytime } from '@/lib/libraryStore';
import {
  BANK_VIP_TIERS,
  PublicBankCardRecord,
  fetchPublicBankCardByProfile,
} from '@/lib/bankStore';
import { isOfficialMichTeam } from '@/lib/officialAccounts';
import {
  DEFAULT_PROFILE_STATUS,
  ProfileOnlineStatus,
  ProfileStatusData,
  STATUS_META,
  fetchProfileStatus,
  saveProfileStatus,
} from '@/lib/profileStatusStore';
import { Profile, Game } from '@/types/database';
import {
  fetchCreatorFollowState,
  toggleCreatorFollow,
} from '@/lib/followStore';
import {
  getFriendshipBetween,
  respondFriendRequest,
  sendFriendRequest,
  type FriendshipRecord,
} from '@/lib/friendsStore';
import {
  Globe,
  Code2,
  MessageSquare,
  Gamepad2,
  Settings,
  ArrowLeft,
  User,
  UserPlus,
  UserCheck,
  Gift,
  Play,
  ExternalLink,
  Trophy,
  Award,
  Sparkles,
} from 'lucide-react';

export default function CreatorProfileClient({ username }: { username: string }) {
  const decodedUsername = decodeURIComponent(username).toLowerCase();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [togglingFollow, setTogglingFollow] = useState(false);
  const [friendship, setFriendship] = useState<FriendshipRecord | null>(null);
  const [togglingFriend, setTogglingFriend] = useState(false);

  // Cosmetics & Steam Stats
  const [profileEffectKind, setProfileEffectKind] = useState<ProfileEffectKind | null>(null);
  const [equippedFrame, setEquippedFrame] = useState<ShopItem | null>(null);
  const [equippedGlow, setEquippedGlow] = useState<ShopItem | null>(null);
  const [equippedTitle, setEquippedTitle] = useState<ShopItem | null>(null);
  const [achStats, setAchStats] = useState({ level: 1, unlockedCount: 0, totalAchievements: 0, totalXp: 0 });
  const [passTier, setPassTier] = useState(1);

  // Guestbook, Status, Real Favorites & 3D Tilt
  const [guestbook, setGuestbook] = useState<GuestbookEntry[]>([]);
  const [gbAuthor, setGbAuthor] = useState('');
  const [gbMessage, setGbMessage] = useState('');
  const [gbSending, setGbSending] = useState(false);
  const [profileStatus, setProfileStatus] = useState<ProfileStatusData>(DEFAULT_PROFILE_STATUS);
  const [statusDraftText, setStatusDraftText] = useState('');
  const [statusSavedMsg, setStatusSavedMsg] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [playtimeMap, setPlaytimeMap] = useState<Record<string, number>>({});
  const [publicBankCard, setPublicBankCard] = useState<PublicBankCardRecord | null>(null);
  const [tilt, setTilt] = useState<Record<string, { x: number; y: number }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const syncCosmetics = () => {
      setProfileEffectKind(getEquippedProfileEffectItem()?.effectKind || null);
      setEquippedFrame(getEquippedFrameItem());
      setEquippedGlow(getEquippedNameGlowItem());
      setEquippedTitle(getEquippedTitleItem());
      const a = getUserAchievementStats();
      setAchStats({
        level: a.level,
        unlockedCount: a.unlockedCount,
        totalAchievements: a.totalAchievements,
        totalXp: a.totalXp,
      });
      setPassTier(getCurrentTier(getSeasonPassState().xp));
    };
    syncCosmetics();
    window.addEventListener('mich-coins-updated', syncCosmetics);
    window.addEventListener('mich-achievement-unlocked', syncCosmetics);
    return () => {
      window.removeEventListener('mich-coins-updated', syncCosmetics);
      window.removeEventListener('mich-achievement-unlocked', syncCosmetics);
    };
  }, []);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const supabase = createClient();
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .ilike('username', decodedUsername)
          .single();

        if (!profileData) {
          setProfile(null);
          setLoading(false);
          return;
        }

        const typedProfile = profileData as Profile;
        setProfile(typedProfile);

        const { data: gamesData } = await supabase
          .from('games')
          .select('*, creator:profiles(*), files:game_files(*)')
          .eq('creator_id', typedProfile.id)
          .eq('is_published', true)
          .order('created_at', { ascending: false });
        setGames((gamesData || []) as Game[]);

        const { data: authData } = await supabase.auth.getUser();
        const uid = authData?.user?.id || null;
        setViewerId(uid);
        setIsOwner(Boolean(uid && uid === typedProfile.id));

        const [followState, friendRec, gbEntries, pStatus, bankRec] = await Promise.all([
          fetchCreatorFollowState(supabase, typedProfile.id, uid),
          getFriendshipBetween(supabase, uid, typedProfile.id),
          fetchGuestbookEntries(supabase, typedProfile.id),
          fetchProfileStatus(supabase, typedProfile.id),
          fetchPublicBankCardByProfile(supabase, typedProfile.id),
        ]);
        setIsFollowing(followState.isFollowing);
        setFollowerCount(followState.followerCount);
        setFriendship(friendRec);
        setGuestbook(gbEntries);
        setProfileStatus(pStatus);
        setPublicBankCard(bankRec);
        setStatusDraftText(pStatus.customText || '');
        const lib = getLibraryState();
        setFavoriteIds(lib.favoriteGameIds);
        setPlaytimeMap(lib.playtimeSeconds);
        if (authData?.user) {
          setGbAuthor(
            authData.user.user_metadata?.display_name ||
              authData.user.user_metadata?.username ||
              authData.user.email?.split('@')[0] ||
              ''
          );
        }
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [decodedUsername]);

  const handleToggleFollow = async () => {
    if (!profile || isOwner || togglingFollow) return;
    setTogglingFollow(true);
    try {
      const supabase = createClient();
      const next = await toggleCreatorFollow(supabase, profile.id, viewerId);
      setIsFollowing(next.isFollowing);
      setFollowerCount(next.followerCount);
    } finally {
      setTogglingFollow(false);
    }
  };

  const handleFriendAction = async () => {
    if (!profile || !viewerId || isOwner || togglingFriend) return;
    setTogglingFriend(true);
    try {
      const supabase = createClient();
      if (friendship && friendship.status === 'pending' && friendship.addressee_id === viewerId) {
        const res = await respondFriendRequest(supabase, friendship.id, true);
        if (res.ok) {
          setFriendship({ ...friendship, status: 'accepted' });
        }
      } else if (!friendship) {
        const res = await sendFriendRequest(supabase, viewerId, profile.id);
        if (res.ok && res.record) {
          setFriendship(res.record);
        }
      }
    } finally {
      setTogglingFriend(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[976px] mx-auto px-4 py-20 text-center text-[#8f98a0] text-sm">
        Lade Steam-Profil...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-lg mx-auto my-20 p-8 bg-[#16202d] border border-[#2a475e] text-center space-y-4">
        <User className="w-12 h-12 text-[#8f98a0] mx-auto" />
        <h1 className="text-2xl font-bold text-white">Profil nicht gefunden</h1>
        <p className="text-sm text-[#8f98a0]">
          Dieses Benutzerprofil existiert nicht.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Zurück zum Store</span>
        </Link>
      </div>
    );
  }

  const displayName = profile.display_name || profile.username;
  const accentColor = profile.theme_accent_color || '#66c0f4';
  const statusMeta = STATUS_META[profileStatus.status] || STATUS_META.online;
  const verifiedFavoriteGames = [...games].sort((a, b) => {
    const aFav = favoriteIds.includes(a.id) ? 1 : 0;
    const bFav = favoriteIds.includes(b.id) ? 1 : 0;
    if (bFav !== aFav) return bFav - aFav;
    return (playtimeMap[b.id] || 0) - (playtimeMap[a.id] || 0);
  });

  const handleSaveStatus = async (nextStatus?: ProfileOnlineStatus, nextText?: string) => {
    if (!profile) return;
    const sb = createClient();
    const saved = await saveProfileStatus(sb, profile.id, {
      status: nextStatus ?? profileStatus.status,
      customText: nextText ?? statusDraftText,
    });
    setProfileStatus(saved);
    setStatusSavedMsg(true);
    setTimeout(() => setStatusSavedMsg(false), 2000);
  };
  const levelRingColor =
    achStats.level >= 20
      ? '#facc15'
      : achStats.level >= 10
      ? '#a855f7'
      : achStats.level >= 5
      ? '#57cbde'
      : '#c22929';

  const isZeroPoint = isZeroPointExclusiveUser(profile.username);

  return (
    <div
      className={`min-h-screen text-[#c7d5e0] pb-24 relative ${
        isZeroPoint
          ? 'bg-[radial-gradient(circle_at_50%_0%,#3b1c7a_0%,#112a5e_38%,#070c1c_75%,#03050a_100%)]'
          : isOfficialMichTeam(profile.username)
          ? 'bg-[radial-gradient(circle_at_50%_0%,#0e3352_0%,#0c1724_46%,#06090e_100%)]'
          : ''
      }`}
    >
      {/* Subtle Full-Width Steam Profile Backdrop */}
      {profile.banner_url && (
        <div className="pointer-events-none fixed inset-0 z-0 opacity-20">
          <img
            src={profile.banner_url}
            alt=""
            className="w-full h-full object-cover blur-[2px]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#171a21]/80 via-[#1b2838]/90 to-[#171a21]" />
        </div>
      )}

      {/* Main 1:1 Steam Profile Container (~976px centered feel, crisp on wide screens) */}
      <div className="relative z-10 max-w-[1040px] mx-auto px-4 pt-6 space-y-4">
        {/* TOP STEAM PROFILE HEADER BOX */}
        <section
          className={`relative overflow-hidden shadow-2xl p-6 sm:p-8 ${
            isZeroPoint
              ? 'bg-gradient-to-br from-[#0e1033] via-[#132459] to-[#2c1258] border-2 border-cyan-300/85 shadow-[0_0_55px_rgba(56,189,248,0.4),0_0_38px_rgba(168,85,247,0.35)]'
              : isOfficialMichTeam(profile.username)
              ? 'bg-gradient-to-r from-[#0a1d2e] via-[#132436] to-[#261f0d] border border-amber-300/75 shadow-[0_0_45px_rgba(102,192,244,0.28),0_0_25px_rgba(251,191,36,0.2)]'
              : 'bg-gradient-to-r from-[#1d2b3a]/95 via-[#17212e]/95 to-[#16202d]/95 border border-[#2a475e]'
          }`}
        >
          {isZeroPoint && (
            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.28)_0%,rgba(56,189,248,0.28)_35%,rgba(168,85,247,0.18)_62%,transparent_75%)] blur-2xl animate-pulse" />
          )}
          {isZeroPoint ? (
            <ProfileParticlesOverlay effectKind="zero_point" />
          ) : isOfficialMichTeam(profile.username) ? (
            <ProfileParticlesOverlay effectKind="gold" />
          ) : (
            isOwner && <ProfileParticlesOverlay effectKind={profileEffectKind} />
          )}

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-stretch justify-between gap-6">
            {/* LEFT: 164x164 Classic Steam Square Avatar + Identity */}
            <div className="flex flex-col sm:flex-row items-start gap-5 min-w-0 flex-1">
              <div
                className={`relative w-[136px] h-[136px] sm:w-[164px] sm:h-[164px] shrink-0 bg-[#0f1722] p-1 ${
                  isZeroPoint
                    ? 'border-[3px] border-white ring-4 ring-cyan-300 shadow-[0_0_38px_rgba(56,189,248,0.95),0_0_26px_rgba(168,85,247,0.85)] animate-pulse'
                    : isOfficialMichTeam(profile.username)
                    ? 'border-[3px] border-amber-300 ring-4 ring-[#66c0f4] shadow-[0_0_32px_rgba(102,192,244,0.9),0_0_16px_rgba(251,191,36,0.75)] animate-pulse'
                    : `border-[3px] border-[#57cbde] shadow-[0_0_24px_rgba(87,203,222,0.35)] ${
                        isOwner && equippedFrame?.frameClass ? equippedFrame.frameClass : ''
                      }`
                }`}
              >
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-5xl font-black text-white bg-[#2a475e]">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="space-y-2.5 min-w-0 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1
                    className={`text-2xl sm:text-3xl font-normal tracking-tight truncate ${
                      isZeroPoint
                        ? 'font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-200 to-purple-300 drop-shadow-[0_0_16px_rgba(103,232,249,0.95)]'
                        : isOwner && equippedGlow?.glowClass
                        ? equippedGlow.glowClass
                        : 'text-white'
                    }`}
                  >
                    {displayName}
                  </h1>
                  {isZeroPoint && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-gradient-to-r from-cyan-400/25 via-purple-500/25 to-white/20 border border-cyan-200 text-white text-[10px] font-black uppercase tracking-wider shadow-[0_0_14px_rgba(56,189,248,0.6)]">
                      ◉ Nullpunkt-Wächter · 1/1 Exklusiv
                    </span>
                  )}
                  {isZeroPoint && (
                  <div className="bg-[#081028]/90 border border-cyan-300/60 p-3 space-y-2 max-w-lg shadow-[0_0_24px_rgba(56,189,248,0.2)]">
                    <div className="text-[10px] font-black uppercase tracking-widest text-cyan-200">
                      ◉ Fortnite × mich.io · Nullpunkt Voll-Pack (1/1 Exklusiv für @TimADMIN)
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      <span className="px-2 py-0.5 bg-purple-500/25 border border-purple-300/60 text-purple-100">🌌 Nullpunkt Spiel-Theme</span>
                      <span className="px-2 py-0.5 bg-cyan-500/25 border border-cyan-300/60 text-cyan-100">⭕ Nullpunkt Avatar-Rahmen</span>
                      <span className="px-2 py-0.5 bg-white/15 border border-white/50 text-white">✨ Zero-Point Name-Glow</span>
                      <span className="px-2 py-0.5 bg-indigo-500/25 border border-indigo-300/60 text-indigo-100">◈ Rift-Partikel</span>
                      <span className="px-2 py-0.5 bg-amber-400/20 border border-amber-300/60 text-amber-200">👑 1/1 Titel</span>
                    </div>
                  </div>
                )}

                {isOfficialMichTeam(profile.username) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] text-[10px] font-black uppercase tracking-wider">
                      ✓ Offiziell · mich.io Team
                    </span>
                  )}
                  {isOwner && equippedTitle && (
                    <span
                      style={{
                        color: equippedTitle.badgeColor || '#66c0f4',
                        borderColor: `${equippedTitle.badgeColor || '#66c0f4'}55`,
                        backgroundColor: `${equippedTitle.badgeColor || '#66c0f4'}18`,
                      }}
                      className="text-[11px] font-bold px-2 py-0.5 border inline-flex items-center gap-1"
                    >
                      <span>{equippedTitle.icon}</span>
                      <span>{equippedTitle.name}</span>
                    </span>
                  )}
                </div>

                <div className="text-xs text-[#8f98a0] font-mono">
                  @{profile.username} ·{' '}
                  {isOfficialMichTeam(profile.username)
                    ? '👑 Offizielle Plattform-Verwaltung'
                    : 'mich.io Community Mitglied'}
                </div>

                {isZeroPoint && (
                  <div className="bg-[#081028]/90 border border-cyan-300/60 p-3 space-y-2 max-w-lg shadow-[0_0_24px_rgba(56,189,248,0.2)]">
                    <div className="text-[10px] font-black uppercase tracking-widest text-cyan-200">
                      ◉ Fortnite × mich.io · Nullpunkt Voll-Pack (1/1 Exklusiv für @TimADMIN)
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      <span className="px-2 py-0.5 bg-purple-500/25 border border-purple-300/60 text-purple-100">🌌 Nullpunkt Spiel-Theme</span>
                      <span className="px-2 py-0.5 bg-cyan-500/25 border border-cyan-300/60 text-cyan-100">⭕ Nullpunkt Avatar-Rahmen</span>
                      <span className="px-2 py-0.5 bg-white/15 border border-white/50 text-white">✨ Zero-Point Name-Glow</span>
                      <span className="px-2 py-0.5 bg-indigo-500/25 border border-indigo-300/60 text-indigo-100">◈ Rift-Partikel</span>
                      <span className="px-2 py-0.5 bg-amber-400/20 border border-amber-300/60 text-amber-200">👑 1/1 Titel</span>
                    </div>
                  </div>
                )}

                {isOfficialMichTeam(profile.username) && (
                  <div className="bg-[#0f1722]/90 border border-[#66c0f4]/50 p-3 space-y-2 max-w-lg">
                    <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                      ★ Offizielles mich.io Studio-Profil
                    </div>
                    <p className="text-xs text-[#c7d5e0] leading-relaxed">
                      Hier erscheinen alle offiziellen <strong className="text-white">mich.io Originals</strong>,
                      Live-Events und Plattform-Ankündigungen.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Link href="/bank" className="px-2 py-1 bg-[#2a475e] text-[10px] font-bold text-[#beee11]">
                        🏦 Bank
                      </Link>
                      <Link href="/shop" className="px-2 py-1 bg-[#2a475e] text-[10px] font-bold text-[#66c0f4]">
                        🛒 Shop
                      </Link>
                      <Link href="/news" className="px-2 py-1 bg-[#2a475e] text-[10px] font-bold text-white">
                        📰 News
                      </Link>
                      <Link href="/tournaments" className="px-2 py-1 bg-[#2a475e] text-[10px] font-bold text-amber-300">
                        🏆 Cups
                      </Link>
                    </div>
                  </div>
                )}

                <p className="text-xs sm:text-sm text-[#c7d5e0] leading-relaxed max-w-lg">
                  {profile.bio || 'Keine Profil-Zusammenfassung angegeben.'}
                </p>

                {/* External Links */}
                {(profile.website_url || profile.github_url || profile.discord_url) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {profile.website_url && (
                      <a
                        href={profile.website_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2a475e]/60 hover:bg-[#2a475e] text-[11px] text-[#66c0f4]"
                      >
                        <Globe className="w-3 h-3" />
                        <span>Website</span>
                      </a>
                    )}
                    {profile.github_url && (
                      <a
                        href={profile.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2a475e]/60 hover:bg-[#2a475e] text-[11px] text-[#c7d5e0]"
                      >
                        <Code2 className="w-3 h-3" />
                        <span>GitHub</span>
                      </a>
                    )}
                    {profile.discord_url && (
                      <a
                        href={profile.discord_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2a475e]/60 hover:bg-[#2a475e] text-[11px] text-indigo-300"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Discord</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Classic Steam Level Circle + Featured Badge + Action Buttons */}
            <div className="w-full md:w-[270px] shrink-0 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                {/* Steam Level Circle */}
                <div className="flex items-center gap-3">
                  <span className="text-xl text-white font-light">Level</span>
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white"
                    style={{ border: `2px solid ${levelRingColor}` }}
                  >
                    {achStats.level}
                  </div>
                </div>

                {/* Steam Featured Badge Box */}
                <div className="bg-black/35 border border-[#2a475e] p-2.5 flex items-center gap-3">
                  <div className="w-11 h-11 bg-[#2a475e]/60 border border-[#66c0f4]/40 flex items-center justify-center text-2xl shrink-0">
                    {games.length > 0 ? '🎮' : '🏅'}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {games.length > 0 ? 'Indie-Entwickler' : 'Season 1 Pionier'}
                    </div>
                    <div className="text-[11px] text-[#8f98a0]">
                      {achStats.totalXp.toLocaleString('de-DE')} XP · Pass Lv.{passTier}
                    </div>
                  </div>
                </div>
              </div>

              {/* Steam Profile Action Buttons */}
              <div className="flex flex-wrap gap-2">
                {isOwner ? (
                  <Link
                    href="/dashboard?tab=profile"
                    className="flex-1 py-2 px-3 bg-[#3d4450] hover:bg-[#4e5868] text-white text-xs font-semibold text-center inline-flex items-center justify-center gap-1.5"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Profil bearbeiten</span>
                  </Link>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={togglingFollow}
                      onClick={handleToggleFollow}
                      className={`flex-1 py-2 px-3 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                        isFollowing
                          ? 'bg-[#2a475e] hover:bg-red-900/60 text-white'
                          : 'bg-[#5c7e10] hover:bg-[#75a114] text-white'
                      }`}
                    >
                      <span>{isFollowing ? 'Gefolgt ✓' : 'Folgen'}</span>
                    </button>

                    {viewerId && !isOfficialMichTeam(profile.username) && (
                      <button
                        type="button"
                        disabled={togglingFriend || friendship?.status === 'accepted'}
                        onClick={handleFriendAction}
                        className="py-2 px-3 bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-70"
                      >
                        {friendship?.status === 'accepted' ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5 text-[#a4d007]" />
                            <span>Freund</span>
                          </>
                        ) : friendship?.status === 'pending' && friendship.addressee_id === viewerId ? (
                          <span>Annehmen</span>
                        ) : friendship?.status === 'pending' ? (
                          <span>Angefragt</span>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>+ Freund</span>
                          </>
                        )}
                      </button>
                    )}

                    {!isOfficialMichTeam(profile.username) && (
                      <Link
                        href="/friends"
                        className="py-2 px-3 bg-[#2a475e]/70 hover:bg-[#2a475e] text-[#c7d5e0] text-xs font-semibold inline-flex items-center gap-1"
                        title="Geschenk senden"
                      >
                        <Gift className="w-3.5 h-3.5 text-amber-300" />
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {isOfficialMichTeam(profile.username) && <OfficialTelemetryBox />}

        {/* CLASSIC 2-COLUMN STEAM PROFILE BODY */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-4 items-start">
          {/* LEFT MAIN COLUMN: Showcases, Recent Games, Comments */}
          <div className="space-y-4 min-w-0">
            {/* Showcase 1: 3D Top Spiele Showcase */}
            {games.length > 0 && (
              <div className="bg-black/35 border border-[#2a475e] overflow-hidden shadow-lg">
                <div className="bg-gradient-to-r from-[#2a475e]/60 to-[#16202d] px-4 py-2 text-xs font-normal text-white flex items-center justify-between border-b border-[#2a475e]">
                  <span>Lieblingsspiel-Showcase (geprüft aus Bibliothek &amp; Spielzeit)</span>
                  <span className="text-[11px] text-[#8f98a0]">{Math.min(3, verifiedFavoriteGames.length)} Spiele</span>
                </div>
                <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 [perspective:1000px]">
                  {verifiedFavoriteGames.slice(0, 3).map((g) => {
                    const t = tilt[g.id] || { x: 0, y: 0 };
                    const isFav = favoriteIds.includes(g.id);
                    const secs = playtimeMap[g.id] || 0;
                    return (
                      <Link
                        key={g.id}
                        href={`/games/${g.slug}`}
                        onMouseMove={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          const x = ((e.clientY - r.top) / r.height - 0.5) * -12;
                          const y = ((e.clientX - r.left) / r.width - 0.5) * 12;
                          setTilt((prev) => ({ ...prev, [g.id]: { x, y } }));
                        }}
                        onMouseLeave={() => setTilt((prev) => ({ ...prev, [g.id]: { x: 0, y: 0 } }))}
                        style={{
                          transform: `rotateX(${t.x}deg) rotateY(${t.y}deg)`,
                          transition: 'transform 0.14s ease-out',
                        }}
                        className="group bg-[#16202d] border border-[#2a475e] hover:border-[#66c0f4] overflow-hidden flex flex-col"
                      >
                        <div className="relative h-24 bg-[#0f1722] overflow-hidden">
                          {g.cover_url ? (
                            <img
                              src={g.cover_url}
                              alt={g.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-2xl">🎮</div>
                          )}
                          {isFav && (
                            <span className="absolute top-1.5 right-1.5 bg-[#facc15] text-black text-[9px] font-black px-1.5 py-0.5">
                              ★ FAVORIT
                            </span>
                          )}
                        </div>
                        <div className="p-2.5">
                          <div className="text-xs font-bold text-white truncate group-hover:text-[#66c0f4]">
                            {g.title}
                          </div>
                          <div className="text-[10px] text-[#8f98a0]">
                            {secs > 0 ? `⏱️ ${formatPlaytime(secs)}` : g.genre || 'Indie'}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Showcase 2: Trophy Showcase */}
            <ProfileTrophyShowcase accentColor={accentColor} isOwner={isOwner} />

            {/* Steam-Style "Veröffentlichte Spiele" List */}
            <div className="bg-black/35 border border-[#2a475e] overflow-hidden shadow-lg">
              <div className="bg-gradient-to-r from-[#2a475e]/60 to-[#16202d] px-4 py-2 text-xs font-normal text-white flex items-center justify-between border-b border-[#2a475e]">
                <span>Kürzlich veröffentlichte Spiele</span>
                <span className="text-[11px] text-[#8f98a0]">{games.length} insgesamt</span>
              </div>

              <div className="p-4 space-y-2.5">
                {games.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <Gamepad2 className="w-10 h-10 text-[#556772] mx-auto" />
                    <div className="text-sm text-[#c7d5e0]">Noch keine Spiele veröffentlicht.</div>
                    {isOwner && (
                      <Link
                        href="/dashboard/upload"
                        className="inline-block mt-2 px-4 py-2 bg-[#5c7e10] hover:bg-[#75a114] text-white text-xs font-bold"
                      >
                        + Erstes Spiel hochladen
                      </Link>
                    )}
                  </div>
                ) : (
                  games.map((g) => (
                    <div
                      key={g.id}
                      className="bg-[#16202d] hover:bg-[#1f2e40] border border-[#2a475e] p-3 flex flex-wrap items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <Link href={`/games/${g.slug}`} className="w-28 h-16 bg-[#0f1722] shrink-0 overflow-hidden border border-black/40">
                          {g.cover_url ? (
                            <img src={g.cover_url} alt={g.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-2xl">🎮</div>
                          )}
                        </Link>
                        <div className="min-w-0">
                          <Link
                            href={`/games/${g.slug}`}
                            className="text-sm font-bold text-white hover:text-[#66c0f4] truncate block"
                          >
                            {g.title}
                          </Link>
                          <div className="text-[11px] text-[#8f98a0] mt-0.5">
                            {g.genre || 'Indie'} · {g.pricing_type === 'paid' ? `${Number(g.min_price).toFixed(2)} €` : 'Kostenlos'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          href={`/games/${g.slug}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#5c7e10] hover:bg-[#75a114] text-white text-xs font-bold"
                        >
                          <Play className="w-3 h-3 fill-white" />
                          <span>Spielen</span>
                        </Link>
                        {isOwner && (
                          <Link
                            href={`/dashboard/edit/${g.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-xs font-bold"
                            title="Bearbeiten"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Classic Steam Comments / Guestbook */}
            <div className="bg-black/35 border border-[#2a475e] overflow-hidden shadow-lg">
              <div className="bg-gradient-to-r from-[#2a475e]/60 to-[#16202d] px-4 py-2 text-xs font-normal text-white flex items-center justify-between border-b border-[#2a475e]">
                <span>Kommentare</span>
                <span className="text-[11px] text-[#8f98a0]">{guestbook.length} Einträge</span>
              </div>

              <div className="p-4 space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!gbMessage.trim() || gbSending) return;
                    setGbSending(true);
                    try {
                      const sb = createClient();
                      const updated = await addGuestbookEntry(
                        sb,
                        profile.id,
                        gbAuthor || 'Spieler',
                        gbMessage
                      );
                      setGuestbook(updated);
                      setGbMessage('');
                    } finally {
                      setGbSending(false);
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={gbAuthor}
                    onChange={(e) => setGbAuthor(e.target.value)}
                    placeholder="Name"
                    className="sm:w-36 px-3 py-2 bg-[#0f1722] border border-[#2a475e] focus:border-[#66c0f4] outline-none text-xs text-white"
                  />
                  <input
                    type="text"
                    value={gbMessage}
                    onChange={(e) => setGbMessage(e.target.value)}
                    placeholder="Kommentar hinzufügen..."
                    maxLength={240}
                    className="flex-1 px-3 py-2 bg-[#0f1722] border border-[#2a475e] focus:border-[#66c0f4] outline-none text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={gbSending || !gbMessage.trim()}
                    className="px-4 py-2 bg-[#5c7e10] hover:bg-[#75a114] disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
                  >
                    Posten
                  </button>
                </form>

                {guestbook.length === 0 ? (
                  <p className="text-xs text-[#8f98a0] py-2">
                    Noch keine Profil-Kommentare vorhanden.
                  </p>
                ) : (
                  <div className="divide-y divide-[#2a475e]/60">
                    {guestbook.map((entry) => (
                      <div key={entry.id} className="py-3 flex items-start gap-3">
                        <div className="w-8 h-8 bg-[#2a475e] border border-[#66c0f4]/30 flex items-center justify-center text-xs font-bold text-white shrink-0">
                          {entry.authorName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-bold text-[#c7d5e0]">{entry.authorName}</span>
                            <span className="text-[#626366] font-mono">
                              {new Date(entry.createdAt).toLocaleDateString('de-DE')}
                            </span>
                          </div>
                          <p className="text-xs text-[#acb2b8] leading-relaxed break-words">
                            {entry.message}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT CLASSIC STEAM SIDEBAR RAIL */}
          <aside className="bg-black/40 border border-[#2a475e] p-5 space-y-5 shadow-lg">
            {/* Live Steam Status & Owner Status Switcher */}
            <div className="space-y-2.5">
              {isOfficialMichTeam(profile.username) ? (
                <div className="bg-[#0a1a28] border border-[#66c0f4]/50 p-3 space-y-1">
                  <div className="text-lg font-bold flex items-center gap-2 text-[#beee11]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#beee11] animate-pulse shadow-[0_0_10px_rgba(190,238,17,0.9)]" />
                    <span>PLATTFORM ONLINE</span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#66c0f4]">
                    Alle Dienste &amp; Systeme stabil
                  </div>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <div className="text-xl font-light flex items-center gap-2" style={{ color: statusMeta.color }}>
                    <span className={`w-2.5 h-2.5 rounded-full ${statusMeta.dotClass}`} />
                    <span>{statusMeta.steamText}</span>
                  </div>
                  {profileStatus.currentGameTitle && (
                    <div className="text-xs font-bold text-[#a4d007]">
                      🎮 Spielt gerade: {profileStatus.currentGameTitle}
                    </div>
                  )}
                  {profileStatus.customText && (
                    <div className="text-xs text-[#c7d5e0] italic">
                      „{profileStatus.customText}“
                    </div>
                  )}
                </div>
              )}

              {isOwner && (
                <div className="bg-[#0f1722] border border-[#2a475e] p-2.5 space-y-2">
                  <div className="grid grid-cols-2 gap-1">
                    {(['online', 'away', 'busy', 'invisible'] as ProfileOnlineStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleSaveStatus(st)}
                        className={`py-1 text-[10px] font-bold border cursor-pointer ${
                          profileStatus.status === st
                            ? 'bg-[#2a475e] text-white border-[#66c0f4]'
                            : 'bg-black/30 text-[#8f98a0] border-transparent hover:text-white'
                        }`}
                      >
                        {STATUS_META[st].label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={statusDraftText}
                      onChange={(e) => setStatusDraftText(e.target.value)}
                      placeholder="Eigener Status-Text..."
                      maxLength={80}
                      className="flex-1 min-w-0 px-2 py-1 bg-[#16202d] border border-[#2a475e] text-[11px] text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveStatus(profileStatus.status, statusDraftText)}
                      className="px-2 py-1 bg-[#5c7e10] hover:bg-[#75a114] text-white text-[10px] font-bold cursor-pointer"
                    >
                      {statusSavedMsg ? '✓' : 'OK'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Public MichBank VIP Card */}
            {publicBankCard && (() => {
              const tier =
                BANK_VIP_TIERS.find((t) => t.id === publicBankCard.tierId) ||
                BANK_VIP_TIERS[0];
              return (
                <Link
                  href="/bank"
                  style={{ background: tier.cardGradient }}
                  className={`block p-3 border ${tier.borderClass} space-y-1 shadow-md hover:brightness-110 transition-all`}
                >
                  <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-widest">
                    <span style={{ color: tier.accentColor }}>mich.io BANK</span>
                    <span className="text-white/80">VIP</span>
                  </div>
                  <div className="text-sm font-black text-white">{tier.name}</div>
                  <div className="font-mono text-[11px] text-white/85">
                    {publicBankCard.vaultBalance.toLocaleString('de-DE')} 🪙 im Tresor
                  </div>
                </Link>
              );
            })()}

            {/* Badges Mini-Strip */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-white">
                <span className="flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#66c0f4]" />
                  <span>Abzeichen</span>
                </span>
                <span className="text-[#8f98a0] font-mono">{achStats.unlockedCount}</span>
              </div>
              <div className="flex gap-2">
                {['🎮', '🏆', '🏅', '💎'].map((ic, i) => (
                  <div
                    key={i}
                    className="w-11 h-11 bg-[#16202d] border border-[#2a475e] flex items-center justify-center text-xl"
                  >
                    {ic}
                  </div>
                ))}
              </div>
            </div>

            {/* Iconic Steam Right-Rail Counter Links */}
            <nav className="space-y-1.5 text-sm border-t border-[#2a475e] pt-4">
              {[
                { label: 'Spiele', count: games.length, href: '/library' },
                { label: 'Trophäen', count: `${achStats.unlockedCount}/${achStats.totalAchievements}`, href: '/replay' },
                { label: 'Season 1 Pass', count: `Lv.${passTier}`, href: '/pass' },
                { label: 'Follower', count: followerCount, href: `/creator/${profile.username}` },
                { label: 'Kommentare', count: guestbook.length, href: `/creator/${profile.username}` },
              ].map((row) => (
                <Link
                  key={row.label}
                  href={row.href}
                  className="flex items-baseline justify-between py-1 hover:text-white group transition-colors"
                >
                  <span className="text-[#ebebeb] group-hover:text-[#66c0f4]">{row.label}</span>
                  <span className="text-lg font-light text-[#8f98a0] tabular-nums">
                    {row.count}
                  </span>
                </Link>
              ))}
            </nav>

            {/* Quick Links */}
            <div className="space-y-2 border-t border-[#2a475e] pt-4 text-xs">
              <Link
                href="/replay"
                className="flex items-center justify-between text-[#66c0f4] hover:text-white"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Replay 2026</span>
                </span>
                <ExternalLink className="w-3 h-3" />
              </Link>
              <Link
                href="/shop"
                className="flex items-center justify-between text-[#66c0f4] hover:text-white"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Punkte-Shop</span>
                </span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
