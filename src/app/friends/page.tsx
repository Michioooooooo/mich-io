'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';
import {
  fetchFriendsOverview,
  fetchMyDirectGifts,
  removeFriendship,
  respondFriendRequest,
  sendFriendRequest,
  type FriendEntry,
  type FriendshipRecord,
} from '@/lib/friendsStore';
import {
  Users,
  UserPlus,
  UserCheck,
  UserX,
  Search,
  Gift,
  Gamepad2,
  ArrowLeft,
  Loader2,
  Check,
  X,
  Sparkles,
  Crown,
} from 'lucide-react';

export default function FriendsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<FriendshipRecord[]>([]);
  const [outgoing, setOutgoing] = useState<FriendshipRecord[]>([]);
  const [unclaimedGifts, setUnclaimedGifts] = useState(0);
  const [tableMissing, setTableMissing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user || null;
      setUser(currentUser);

      if (!currentUser) {
        setFriends([]);
        setIncoming([]);
        setOutgoing([]);
        setLoading(false);
        return;
      }

      const [overview, gifts] = await Promise.all([
        fetchFriendsOverview(supabase, currentUser.id),
        fetchMyDirectGifts(supabase, currentUser.id),
      ]);
      setFriends(overview.friends);
      setIncoming(overview.incoming);
      setOutgoing(overview.outgoing);
      setTableMissing(Boolean(overview.tableMissing));
      setUnclaimedGifts(gifts.unclaimedCount);

      // Load initial suggested users
      const { data: recentProfiles } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, is_pro, created_at')
        .neq('id', currentUser.id)
        .order('created_at', { ascending: false })
        .limit(12);
      if (recentProfiles) setSearchResults(recentProfiles as Profile[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const handler = () => loadAll();
    window.addEventListener('mich-friends-updated', handler);
    window.addEventListener('mich-gifts-updated', handler);
    const intervalId = setInterval(() => {
      if (user?.id) {
        fetchFriendsOverview(supabase, user.id).then((ov) => setFriends(ov.friends));
      }
    }, 30_000);
    return () => {
      window.removeEventListener('mich-friends-updated', handler);
      window.removeEventListener('mich-gifts-updated', handler);
      clearInterval(intervalId);
    };
  }, [user?.id]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSearching(true);
    try {
      const q = searchQuery.trim();
      let queryBuilder = supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, is_pro, created_at')
        .neq('id', user.id)
        .limit(20);

      if (q) {
        queryBuilder = queryBuilder.or(`username.ilike.%${q}%,display_name.ilike.%${q}%`);
      }

      const { data } = await queryBuilder;
      setSearchResults((data || []) as Profile[]);
    } finally {
      setSearching(false);
    }
  };

  const getRelationState = (profileId: string): 'friend' | 'incoming' | 'outgoing' | 'none' => {
    if (friends.some((f) => f.friend.id === profileId)) return 'friend';
    if (incoming.some((r) => r.requester_id === profileId)) return 'incoming';
    if (outgoing.some((r) => r.addressee_id === profileId)) return 'outgoing';
    return 'none';
  };

  const handleSendRequest = async (target: Profile) => {
    if (!user) return;
    setBusyId(target.id);
    setNotice(null);
    try {
      const res = await sendFriendRequest(supabase, user.id, target.id);
      if (res.ok) {
        setNotice({
          type: 'success',
          text: `🤝 Freundschaftsanfrage an @${target.username} gesendet!`,
        });
        await loadAll();
      } else {
        setNotice({
          type: 'error',
          text: res.error || 'Anfrage konnte nicht gesendet werden.',
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRespond = async (req: FriendshipRecord, accept: boolean) => {
    setBusyId(req.id);
    setNotice(null);
    try {
      const res = await respondFriendRequest(supabase, req.id, accept);
      if (res.ok) {
        setNotice({
          type: 'success',
          text: accept ? '✅ Neuer Freund hinzugefügt!' : 'Anfrage abgelehnt.',
        });
        await loadAll();
      } else {
        setNotice({ type: 'error', text: res.error || 'Aktion fehlgeschlagen.' });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFriend = async (entry: FriendEntry) => {
    if (!confirm(`@${entry.friend.username} wirklich aus deiner Freundesliste entfernen?`)) return;
    setBusyId(entry.friendshipId);
    try {
      const res = await removeFriendship(supabase, entry.friendshipId);
      if (res.ok) {
        setNotice({ type: 'success', text: `@${entry.friend.username} entfernt.` });
        await loadAll();
      }
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-24 flex flex-col items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
        <span className="text-sm font-bold">Lade Freundesliste...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="rounded-3xl bg-[#12121e]/95 border border-sky-400/25 p-8 space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center mx-auto">
            <Users className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-white">mich.io Freunde &amp; Geschenke</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Melde dich an, um Freunde hinzuzufügen, zu sehen welches Spiel sie gerade zocken und ihnen direkt Coins, Shop-Items oder PRO zu schenken!
          </p>
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white font-black text-xs transition-colors"
          >
            Jetzt anmelden
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#121c33] via-[#131322] to-[#231429] border border-sky-400/25 p-6 sm:p-8 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Startseite</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/35 text-sky-200 text-[11px] font-black uppercase tracking-wider">
              <Users className="w-3.5 h-3.5" />
              <span>Freunde-System</span>
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Freunde &amp; Live-Aktivität
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl">
            Sieh sofort, welche Spiele deine Freunde gerade auf mich.io spielen, nimm Anfragen an und schicke ihnen Direkt-Geschenke ins Postfach.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/gift"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:brightness-110 text-white font-black text-xs shadow-lg shadow-pink-500/25"
          >
            <Gift className="w-4 h-4" />
            <span>
              Geschenk-Postfach
              {unclaimedGifts > 0 ? ` (${unclaimedGifts} neu!)` : ''}
            </span>
          </Link>
          <Link
            href="/advent"
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-amber-200 font-bold text-xs"
          >
            <span>🎄</span>
            <span>Adventskalender</span>
          </Link>
        </div>
      </div>

      {tableMissing && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-bold">
          ⚠️ Hinweis: Bitte führe einmalig das aktualisierte <code className="text-white">supabase/full_setup.sql</code> im Supabase SQL Editor aus, um die Tabellen <code className="text-white">friendships</code> und <code className="text-white">direct_gifts</code> anzulegen.
        </div>
      )}

      {notice && (
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
              : 'bg-red-500/15 border-red-400/35 text-red-200'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Incoming Friend Requests */}
      {incoming.length > 0 && (
        <section className="rounded-3xl bg-[#141424] border border-amber-400/30 p-6 space-y-4 shadow-xl">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-amber-300" />
            <span>Offene Freundschaftsanfragen ({incoming.length})</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {incoming.map((req) => {
              const p = req.requester;
              if (!p) return null;
              return (
                <div
                  key={req.id}
                  className="rounded-2xl bg-black/35 border border-white/10 p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center font-black text-sm text-white overflow-hidden shrink-0">
                      {p.avatar_url ? (
                        <img src={p.avatar_url} alt={p.username} className="w-full h-full object-cover" />
                      ) : (
                        p.username.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/creator/${p.username}`}
                        className="font-extrabold text-sm text-white hover:text-[#fa5c5c] truncate block"
                      >
                        {p.display_name || p.username}
                      </Link>
                      <div className="text-xs text-zinc-400 truncate">@{p.username}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleRespond(req, true)}
                      className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Annehmen</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleRespond(req, false)}
                      className="p-2 rounded-xl bg-white/10 hover:bg-red-500/20 text-zinc-300 hover:text-red-300 cursor-pointer"
                      title="Ablehnen"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main 2-Column Layout: My Friends + Find Players */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: My Friends */}
        <section className="lg:col-span-7 rounded-3xl bg-[#12121e]/95 border border-white/10 p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-400" />
              <span>Meine Freunde ({friends.length})</span>
            </h2>
            <span className="text-[11px] text-zinc-400">Live-Status alle 30s aktualisiert</span>
          </div>

          {friends.length === 0 ? (
            <div className="rounded-2xl bg-black/30 border border-white/10 p-8 text-center space-y-2">
              <Users className="w-8 h-8 text-zinc-600 mx-auto" />
              <div className="text-sm font-bold text-zinc-300">Noch keine Freunde hinzugefügt</div>
              <p className="text-xs text-zinc-500">
                Suche rechts nach anderen Spielern oder klicke auf einem Creator-Profil auf „Freund hinzufügen“.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {friends.map((entry) => {
                const f = entry.friend;
                return (
                  <div
                    key={entry.friendshipId}
                    className="rounded-2xl bg-black/35 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative shrink-0">
                        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center font-black text-base text-white overflow-hidden">
                          {f.avatar_url ? (
                            <img src={f.avatar_url} alt={f.username} className="w-full h-full object-cover" />
                          ) : (
                            f.username.charAt(0).toUpperCase()
                          )}
                        </div>
                        {entry.playingNow && (
                          <span
                            title="Gerade aktiv"
                            className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#12121e]"
                          />
                        )}
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/creator/${f.username}`}
                            className="font-extrabold text-sm text-white hover:text-[#fa5c5c] truncate"
                          >
                            {f.display_name || f.username}
                          </Link>
                          {f.is_pro && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-black inline-flex items-center gap-0.5">
                              <Crown className="w-2.5 h-2.5" /> PRO
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-400">@{f.username}</div>
                        {entry.playingNow ? (
                          <Link
                            href={`/games/${entry.playingNow.gameSlug}`}
                            className="inline-flex items-center gap-1.5 text-[11px] font-black text-emerald-300 hover:underline mt-0.5"
                          >
                            <Gamepad2 className="w-3.5 h-3.5" />
                            <span>Spielt gerade: {entry.playingNow.gameTitle} →</span>
                          </Link>
                        ) : (
                          <span className="text-[11px] text-zinc-500 block">Aktuell in keinem Web-Spiel</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        href={`/gift?to=${encodeURIComponent(f.username)}`}
                        className="px-3.5 py-2 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/35 text-pink-200 text-xs font-black inline-flex items-center gap-1.5"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>Geschenk</span>
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === entry.friendshipId}
                        onClick={() => handleRemoveFriend(entry)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 cursor-pointer"
                        title="Freund entfernen"
                      >
                        <UserX className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Search & Add Players */}
        <section className="lg:col-span-5 rounded-3xl bg-[#12121e]/95 border border-white/10 p-6 space-y-4 shadow-xl">
          <div className="space-y-1 border-b border-white/10 pb-3">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Search className="w-5 h-5 text-sky-400" />
              <span>Spieler &amp; Creator finden</span>
            </h2>
            <p className="text-xs text-zinc-400">
              Suche nach einem Benutzernamen, um eine Freundschaftsanfrage zu senden.
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Username suchen (z. B. tim)..."
              className="flex-1 bg-[#0b0b14] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-black font-black text-xs cursor-pointer"
            >
              {searching ? '...' : 'Suchen'}
            </button>
          </form>

          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {searchResults.map((p) => {
              const rel = getRelationState(p.id);
              return (
                <div
                  key={p.id}
                  className="rounded-2xl bg-black/30 border border-white/10 p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center font-black text-xs text-white overflow-hidden shrink-0">
                      {p.avatar_url ? (
                        <img src={p.avatar_url} alt={p.username} className="w-full h-full object-cover" />
                      ) : (
                        p.username.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/creator/${p.username}`}
                        className="font-bold text-xs text-white hover:text-[#fa5c5c] truncate block"
                      >
                        {p.display_name || p.username}
                      </Link>
                      <span className="text-[11px] text-zinc-500 truncate block">@{p.username}</span>
                    </div>
                  </div>

                  {rel === 'friend' ? (
                    <Link
                      href={`/gift?to=${encodeURIComponent(p.username)}`}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold shrink-0"
                    >
                      Freunde ✓
                    </Link>
                  ) : rel === 'outgoing' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-zinc-400 text-[11px] font-bold shrink-0">
                      Angefragt
                    </span>
                  ) : rel === 'incoming' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-200 text-[11px] font-bold shrink-0">
                      Anfrage offen
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleSendRequest(p)}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#fa5c5c] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Hinzufügen</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
