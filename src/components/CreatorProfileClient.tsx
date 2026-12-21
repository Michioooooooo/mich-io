'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import GameCard from '@/components/GameCard';
import ProfileTrophyShowcase from '@/components/ProfileTrophyShowcase';
import CreatorHeaderIdentity from '@/components/CreatorHeaderIdentity';
import ProfileParticlesOverlay from '@/components/ProfileParticlesOverlay';
import { getEquippedProfileEffectItem, type ProfileEffectKind } from '@/lib/coinsStore';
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
  Share2,
  Code2,
  MessageSquare,
  Gamepad2,
  Settings,
  Sparkles,
  ShoppingBag,
  ArrowLeft,
  User,
  UserPlus,
  UserCheck,
  Users,
  Gift,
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
  const [profileEffectKind, setProfileEffectKind] = useState<ProfileEffectKind | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const syncEffect = () => {
      setProfileEffectKind(getEquippedProfileEffectItem()?.effectKind || null);
    };
    syncEffect();
    window.addEventListener('mich-coins-updated', syncEffect);
    return () => window.removeEventListener('mich-coins-updated', syncEffect);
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

        const [followState, friendRec] = await Promise.all([
          fetchCreatorFollowState(supabase, typedProfile.id, uid),
          getFriendshipBetween(supabase, uid, typedProfile.id),
        ]);
        setIsFollowing(followState.isFollowing);
        setFollowerCount(followState.followerCount);
        setFriendship(friendRec);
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
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-zinc-400 text-sm">
        Lade Creator-Profil...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 rounded-3xl bg-[#141422] border border-white/10 text-center space-y-4">
        <User className="w-12 h-12 text-zinc-500 mx-auto" />
        <h1 className="text-2xl font-black text-white">Creator nicht gefunden</h1>
        <p className="text-sm text-zinc-400">
          Dieses Creator-Profil existiert nicht.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#fa5c5c] text-white text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Zurück zur Startseite</span>
        </Link>
      </div>
    );
  }

  const bgColor = profile.theme_bg_color || '#0b0b12';
  const accentColor = profile.theme_accent_color || '#fa5c5c';

  return (
    <div
      style={{ backgroundColor: bgColor }}
      className="min-h-screen text-zinc-100 transition-colors duration-300 pb-24"
    >
      {/* Banner Area */}
      <div className="relative w-full h-56 sm:h-72 bg-gradient-to-br from-[#181828] via-[#12121d] to-[#0e0e16] overflow-hidden border-b border-white/10">
        {profile.banner_url ? (
          <img
            src={profile.banner_url}
            alt={`${profile.display_name || profile.username} Banner`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center opacity-15">
            <Gamepad2 className="w-28 h-28 text-white" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b12] via-black/40 to-black/20" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 relative z-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-200 bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/15 px-3.5 py-1.5 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Zurück zur Startseite</span>
          </Link>
        </div>
      </div>

      {/* Main Bento Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 sm:-mt-24 relative z-10 space-y-6">
        <div className="relative overflow-hidden bg-[#13131f]/90 backdrop-blur-xl border border-white/12 rounded-3xl p-6 sm:p-8 shadow-2xl">
          {isOwner && <ProfileParticlesOverlay effectKind={profileEffectKind} />}
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <CreatorHeaderIdentity
              profile={profile}
              isOwner={isOwner}
              accentColor={accentColor}
              gamesCount={games.length}
            />

            <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-black text-zinc-200">
                <Users className="w-3.5 h-3.5 text-sky-400" />
                <span>{followerCount.toLocaleString('de-DE')}</span>
                <span className="text-zinc-400 font-semibold">
                  {followerCount === 1 ? 'Follower' : 'Follower'}
                </span>
              </div>

              {!isOwner && (
                <>
                  <button
                    type="button"
                    disabled={togglingFollow}
                    onClick={handleToggleFollow}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer disabled:opacity-60 ${
                      isFollowing
                        ? 'bg-emerald-500/20 hover:bg-red-500/20 border border-emerald-400/40 hover:border-red-400/40 text-emerald-200 hover:text-red-200'
                        : 'bg-[#fa5c5c] hover:bg-[#e04848] text-white shadow-lg shadow-[#fa5c5c]/25'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Gefolgt</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Folgen</span>
                      </>
                    )}
                  </button>

                  {viewerId && (
                    <>
                      <button
                        type="button"
                        disabled={
                          togglingFriend ||
                          friendship?.status === 'accepted' ||
                          (friendship?.status === 'pending' && friendship.requester_id === viewerId)
                        }
                        onClick={handleFriendAction}
                        className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black border transition-all ${
                          friendship?.status === 'accepted'
                            ? 'bg-sky-500/20 border-sky-400/40 text-sky-200 cursor-default'
                            : friendship?.status === 'pending' && friendship.addressee_id === viewerId
                            ? 'bg-amber-400 text-black border-amber-300 cursor-pointer'
                            : friendship?.status === 'pending'
                            ? 'bg-white/5 border-white/10 text-zinc-400 cursor-default'
                            : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/35 text-sky-200 cursor-pointer'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>
                          {friendship?.status === 'accepted'
                            ? 'Freunde ✓'
                            : friendship?.status === 'pending' && friendship.addressee_id === viewerId
                            ? 'Anfrage annehmen'
                            : friendship?.status === 'pending'
                            ? 'Angefragt'
                            : '+ Freund'}
                        </span>
                      </button>

                      <Link
                        href={`/gift?to=${encodeURIComponent(profile.username)}`}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/35 text-pink-200 text-xs font-black transition-all"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>Geschenk</span>
                      </Link>
                    </>
                  )}
                </>
              )}

              {isOwner && (
                <>
                  <Link
                    href="/dashboard/upload"
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-[#fa5c5c] hover:bg-[#e04848] px-4 py-2.5 rounded-xl text-xs font-black text-white shadow-lg shadow-[#fa5c5c]/20 transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>+ Spiel hochladen</span>
                  </Link>
                  <Link
                    href="/shop"
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 px-4 py-2.5 rounded-xl text-xs font-extrabold text-amber-300 transition-all"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Shop</span>
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2.5 rounded-xl text-xs font-bold text-white transition-all"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Einstellungen</span>
                  </Link>
                </>
              )}
            </div>
          </div>

          {(profile.bio ||
            profile.website ||
            profile.twitter_url ||
            profile.github_url ||
            profile.discord_url) && (
            <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {profile.bio && (
                <div className="lg:col-span-8">
                  <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                    {profile.bio}
                  </p>
                </div>
              )}

              {(profile.website ||
                profile.twitter_url ||
                profile.github_url ||
                profile.discord_url) && (
                <div
                  className={`${
                    profile.bio ? 'lg:col-span-4' : 'lg:col-span-12'
                  } flex flex-wrap gap-2 lg:justify-end`}
                >
                  {profile.website && (
                    <a
                      href={
                        profile.website.startsWith('http')
                          ? profile.website
                          : `https://${profile.website}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5 text-[#fa5c5c]" />
                      <span>Website</span>
                    </a>
                  )}
                  {profile.twitter_url && (
                    <a
                      href={profile.twitter_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5 text-sky-400" />
                      <span>X / Twitter</span>
                    </a>
                  )}
                  {profile.github_url && (
                    <a
                      href={profile.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                    >
                      <Code2 className="w-3.5 h-3.5 text-zinc-300" />
                      <span>GitHub</span>
                    </a>
                  )}
                  {profile.discord_url && (
                    <a
                      href={profile.discord_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Discord</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <ProfileTrophyShowcase accentColor={accentColor} isOwner={isOwner} />

        <div className="bg-[#13131f]/80 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="text-xl font-black text-white flex items-center gap-2.5">
              <Gamepad2 className="w-5 h-5" style={{ color: accentColor }} />
              <span>Spiele von {profile.display_name || profile.username}</span>
            </h2>
            <span className="text-xs font-bold text-zinc-300 bg-white/[0.05] border border-white/10 px-3 py-1 rounded-full">
              {games.length} {games.length === 1 ? 'Release' : 'Releases'}
            </span>
          </div>

          {games.length === 0 ? (
            <div className="text-center py-14 bg-[#0e0e18]/60 border border-white/10 rounded-2xl">
              <Gamepad2 className="w-12 h-12 mx-auto text-zinc-600 mb-3" />
              <h3 className="text-base font-bold text-white">Noch keine Spiele veröffentlicht</h3>
              <p className="text-xs text-zinc-400 mt-1">
                {isOwner
                  ? 'Du hast noch kein Spiel hochgeladen. Starte jetzt im Entwickler-Studio!'
                  : 'Dieser Creator hat noch keine öffentlichen Spiele veröffentlicht.'}
              </p>
              {isOwner && (
                <Link
                  href="/dashboard/upload"
                  className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-[#fa5c5c] text-white text-xs font-bold shadow hover:bg-[#e04848] transition-colors"
                >
                  Erstes Spiel hochladen
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {games.map((game) => (
                <div key={game.id} className="flex flex-col gap-2">
                  <GameCard game={game} />
                  {isOwner && (
                    <Link
                      href={`/dashboard/edit/${game.id}`}
                      className="w-full text-center py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-300 hover:text-white transition-all flex items-center justify-center gap-1.5"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#fa5c5c]" />
                      <span>Spiel bearbeiten & updaten</span>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
