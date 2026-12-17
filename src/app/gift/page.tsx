'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import type { Game, Profile } from '@/types/database';
import {
  Gift,
  Copy,
  Check,
  Sparkles,
  Crown,
  Gamepad2,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Ticket,
  Send,
  Inbox,
  Users,
  Coins,
  Palette,
} from 'lucide-react';
import {
  encodeGiftCode,
  decodeGiftCode,
  isGiftRedeemed,
  markGiftRedeemed,
  GiftPayload,
} from '@/lib/giftStore';
import { markGamePurchased } from '@/lib/gamePurchasesStore';
import { activatePremium } from '@/lib/premiumStore';
import { getCoinsBalance, playCoinSound, SHOP_ITEMS } from '@/lib/coinsStore';
import {
  claimDirectGift,
  fetchFriendsOverview,
  fetchMyDirectGifts,
  PRO_WEEK_GIFT_COST_COINS,
  sendDirectGift,
  type DirectGift,
  type DirectGiftType,
  type FriendEntry,
  type GiftWrapStyle,
} from '@/lib/friendsStore';

type GiftTab = 'inbox' | 'send' | 'codes';

const WRAP_STYLES: { id: GiftWrapStyle; label: string; cardClass: string; emoji: string }[] = [
  {
    id: 'classic',
    label: 'Klassisch Pink',
    cardClass: 'from-pink-500/20 via-[#1a1326] to-rose-500/15 border-pink-400/45',
    emoji: '🎁',
  },
  {
    id: 'xmas',
    label: 'Weihnachtlich',
    cardClass: 'from-red-500/25 via-[#1e1218] to-emerald-500/20 border-amber-300/55',
    emoji: '🎄',
  },
  {
    id: 'gold',
    label: 'Luxus Gold',
    cardClass: 'from-amber-400/25 via-[#211a10] to-yellow-500/15 border-amber-400/60',
    emoji: '👑',
  },
  {
    id: 'cyber',
    label: 'Cyber Neon',
    cardClass: 'from-cyan-500/20 via-[#101829] to-indigo-500/20 border-cyan-400/45',
    emoji: '⚡',
  },
];

export default function GiftPage() {
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<GiftTab>('inbox');

  // Auth & Wallet
  const [user, setUser] = useState<any>(null);
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [walletCoins, setWalletCoins] = useState(0);

  // Direct Gifts Inbox / Sent
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [receivedGifts, setReceivedGifts] = useState<DirectGift[]>([]);
  const [sentGifts, setSentGifts] = useState<DirectGift[]>([]);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [tableMissing, setTableMissing] = useState(false);

  // Send Direct Gift Form
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [recipientQuery, setRecipientQuery] = useState('');
  const [recipientResults, setRecipientResults] = useState<Profile[]>([]);
  const [selectedRecipient, setSelectedRecipient] = useState<Profile | null>(null);
  const [giftType, setGiftType] = useState<DirectGiftType>('coins');
  const [coinsAmount, setCoinsAmount] = useState(100);
  const [selectedItemId, setSelectedItemId] = useState(SHOP_ITEMS[0]?.id || '');
  const [gamesList, setGamesList] = useState<Game[]>([]);
  const [selectedGameId, setSelectedGameId] = useState('');
  const [wrapStyle, setWrapStyle] = useState<GiftWrapStyle>('xmas');
  const [giftMessage, setGiftMessage] = useState('');
  const [sendingGift, setSendingGift] = useState(false);

  // Legacy Gift Codes
  const [loadingSession, setLoadingSession] = useState(false);
  const [createdGiftCode, setCreatedGiftCode] = useState<string | null>(null);
  const [createdGiftTitle, setCreatedGiftTitle] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [decodedGift, setDecodedGift] = useState<GiftPayload | null>(null);
  const [redeemedSuccess, setRedeemedSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDirectGiftsAndFriends = async (preselectUsername?: string | null) => {
    setLoadingInbox(true);
    try {
      setWalletCoins(getCoinsBalance());
      const [{ data: authData }, { data: sbGames }] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from('games')
          .select('id, title, slug, min_price, pricing_type')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(30),
      ]);

      if (sbGames && sbGames.length > 0) {
        setGamesList(sbGames as Game[]);
        setSelectedGameId((prev) => prev || sbGames[0].id);
      }

      const currentUser = authData?.user || null;
      setUser(currentUser);

      if (!currentUser) {
        setLoadingInbox(false);
        return;
      }

      const [{ data: prof }, giftsRes, friendsRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', currentUser.id).maybeSingle(),
        fetchMyDirectGifts(supabase, currentUser.id),
        fetchFriendsOverview(supabase, currentUser.id),
      ]);

      if (prof) setMyProfile(prof as Profile);
      setReceivedGifts(giftsRes.received);
      setSentGifts(giftsRes.sent);
      setTableMissing(Boolean(giftsRes.tableMissing));
      setFriends(friendsRes.friends);

      if (preselectUsername) {
        setActiveTab('send');
        setRecipientQuery(preselectUsername);
        const { data: targetProf } = await supabase
          .from('profiles')
          .select('*')
          .ilike('username', preselectUsername)
          .maybeSingle();
        if (targetProf && targetProf.id !== currentUser.id) {
          setSelectedRecipient(targetProf as Profile);
        }
      }
    } finally {
      setLoadingInbox(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    const codeParam = params.get('code');
    const toParam = params.get('to');

    loadDirectGiftsAndFriends(toParam);

    const syncWallet = () => setWalletCoins(getCoinsBalance());
    const syncGifts = () => loadDirectGiftsAndFriends(null);
    window.addEventListener('mich-coins-updated', syncWallet);
    window.addEventListener('mich-gifts-updated', syncGifts);

    if (sessionId) {
      setActiveTab('codes');
      setLoadingSession(true);
      fetch('/api/stripe/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => r.json())
        .then((res) => {
          if (res.paid && res.isGift) {
            const generated = encodeGiftCode({
              giftType: res.giftType,
              gameId: res.gameId,
              gameSlug: res.gameSlug,
              gameTitle: res.gameTitle,
              sessionId: res.sessionId || sessionId,
            });
            setCreatedGiftCode(generated);
            setCreatedGiftTitle(
              res.giftType === 'pro' ? '1 Monat mich.io PRO' : res.gameTitle || 'Indie-Spiel'
            );
          } else {
            setError(res.error || 'Geschenk-Zahlung konnte nicht bestätigt werden.');
          }
        })
        .catch(() => setError('Verbindungsfehler beim Prüfen des Geschenks.'))
        .finally(() => setLoadingSession(false));
    } else if (codeParam) {
      setActiveTab('codes');
      setCodeInput(codeParam);
      const parsed = decodeGiftCode(codeParam);
      if (parsed) {
        setDecodedGift(parsed);
      } else {
        setError('Ungültiger Geschenk-Link oder Code.');
      }
    }

    return () => {
      window.removeEventListener('mich-coins-updated', syncWallet);
      window.removeEventListener('mich-gifts-updated', syncGifts);
    };
  }, []);

  const handleSearchRecipients = async (q: string) => {
    setRecipientQuery(q);
    if (!user || q.trim().length < 1) {
      setRecipientResults([]);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, created_at')
      .neq('id', user.id)
      .or(`username.ilike.%${q.trim()}%,display_name.ilike.%${q.trim()}%`)
      .limit(8);
    setRecipientResults((data || []) as Profile[]);
  };

  const handleSendDirectGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedRecipient) {
      setError('Bitte wähle zuerst einen Empfänger aus.');
      return;
    }
    setSendingGift(true);
    setError(null);
    setRedeemedSuccess(null);

    try {
      const selectedGame = gamesList.find((g) => g.id === selectedGameId);
      const gameCoinPrice = selectedGame
        ? Math.max(150, Math.round((Number(selectedGame.min_price) || 1.5) * 100))
        : 150;

      const res = await sendDirectGift(supabase, {
        senderId: user.id,
        senderUsername: myProfile?.username || user.email?.split('@')[0] || 'player',
        senderDisplayName: myProfile?.display_name || myProfile?.username || 'Freund',
        recipientId: selectedRecipient.id,
        recipientUsername: selectedRecipient.username,
        giftType,
        coinsAmount: giftType === 'game' ? gameCoinPrice : coinsAmount,
        itemId: giftType === 'item' ? selectedItemId : undefined,
        gameId: giftType === 'game' ? selectedGame?.id : undefined,
        gameSlug: giftType === 'game' ? selectedGame?.slug : undefined,
        gameTitle: giftType === 'game' ? selectedGame?.title : undefined,
        message: giftMessage,
        wrapStyle,
      });

      if (!res.ok) {
        setError(res.error || 'Geschenk konnte nicht gesendet werden.');
        return;
      }

      setWalletCoins(getCoinsBalance());
      setGiftMessage('');
      setRedeemedSuccess(`🎁 Geschenk erfolgreich an @${selectedRecipient.username} verschickt!`);
      await loadDirectGiftsAndFriends(null);
      setActiveTab('inbox');
    } finally {
      setSendingGift(false);
    }
  };

  const handleClaimDirectGift = async (gift: DirectGift) => {
    setClaimingId(gift.id);
    setError(null);
    setRedeemedSuccess(null);
    try {
      const res = await claimDirectGift(supabase, gift);
      if (!res.ok) {
        setError(res.error || 'Geschenk konnte nicht ausgepackt werden.');
        return;
      }
      setRedeemedSuccess(`🎉 ${res.rewardSummary}`);
      setWalletCoins(getCoinsBalance());
      await loadDirectGiftsAndFriends(null);
    } finally {
      setClaimingId(null);
    }
  };

  const giftShareUrl =
    typeof window !== 'undefined' && createdGiftCode
      ? `${window.location.origin}/gift?code=${encodeURIComponent(createdGiftCode)}`
      : '';

  const handleCopyGiftLink = () => {
    if (!giftShareUrl) return;
    navigator.clipboard.writeText(giftShareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCheckCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRedeemedSuccess(null);
    const parsed = decodeGiftCode(codeInput);
    if (!parsed) {
      setDecodedGift(null);
      setError('Dieser Geschenk-Code ist ungültig.');
      return;
    }
    setDecodedGift(parsed);
  };

  const handleRedeemCode = () => {
    if (!decodedGift) return;
    setError(null);
    if (isGiftRedeemed(decodedGift.sessionId)) {
      setError('Dieses Geschenk wurde auf diesem Gerät bereits eingelöst.');
      return;
    }

    if (decodedGift.giftType === 'pro') {
      activatePremium(`gift-${decodedGift.sessionId}`);
      markGiftRedeemed(decodedGift.sessionId);
      playCoinSound();
      setRedeemedSuccess('👑 Glückwunsch! 1 Monat mich.io PRO wurde für deinen Account aktiviert!');
    } else if (decodedGift.giftType === 'game' && decodedGift.gameId) {
      markGamePurchased(decodedGift.gameId, `gift-${decodedGift.sessionId}`);
      markGiftRedeemed(decodedGift.sessionId);
      playCoinSound();
      setRedeemedSuccess(
        `🎮 Glückwunsch! "${decodedGift.gameTitle || 'Das Spiel'}" wurde für dich freigeschaltet!`
      );
    }
  };

  const unclaimedCount = receivedGifts.filter((g) => !g.is_claimed).length;
  const selectedItem = SHOP_ITEMS.find((i) => i.id === selectedItemId);
  const selectedGame = gamesList.find((g) => g.id === selectedGameId);
  const currentGiftCost =
    giftType === 'coins'
      ? coinsAmount
      : giftType === 'item'
      ? selectedItem?.price || 0
      : giftType === 'pro_week'
      ? PRO_WEEK_GIFT_COST_COINS
      : selectedGame
      ? Math.max(150, Math.round((Number(selectedGame.min_price) || 1.5) * 100))
      : 150;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2b1328] via-[#12121e] to-[#0f1728] border border-pink-400/25 p-6 sm:p-8 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Startseite</span>
            </Link>
            <Link
              href="/friends"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-200 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 px-3 py-1.5 rounded-xl"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Freundesliste</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-400/35 text-pink-200 text-[11px] font-black uppercase tracking-wider">
              <Gift className="w-3.5 h-3.5" />
              <span>Direkt-Geschenke &amp; Codes</span>
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Geschenke senden, auspacken &amp; Codes einlösen
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl">
            Schicke Freunden direkt <strong>MichCoins</strong>, <strong>Shop-Items</strong>, <strong>mich.io PRO</strong> oder ein <strong>Spiel</strong> in ihr Geschenk-Postfach — oder löse klassische Gift-Codes ein.
          </p>
        </div>

        <div className="rounded-2xl bg-black/40 border border-amber-400/30 px-5 py-3.5 shrink-0">
          <div className="text-[11px] font-black uppercase tracking-wider text-zinc-400">Dein Guthaben</div>
          <div className="text-2xl font-black text-amber-300 mt-0.5">
            {walletCoins.toLocaleString('de-DE')} 🪙
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-2 flex flex-wrap items-center gap-2">
        {[
          {
            id: 'inbox' as const,
            label: `🎁 Geschenk-Postfach${unclaimedCount > 0 ? ` (${unclaimedCount} neu)` : ''}`,
            icon: Inbox,
          },
          { id: 'send' as const, label: '💌 Direkt an Freund schenken', icon: Send },
          { id: 'codes' as const, label: '🎟️ Geschenk-Codes', icon: Ticket },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-lg shadow-pink-500/20'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tableMissing && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-bold">
          ⚠️ Hinweis: Führe einmalig <code className="text-white">supabase/full_setup.sql</code> im Supabase SQL Editor aus, um <code className="text-white">direct_gifts</code> und <code className="text-white">friendships</code> anzulegen.
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/15 border border-red-400/35 text-red-200 text-xs sm:text-sm font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {redeemedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{redeemedSuccess}</span>
        </div>
      )}

      {/* TAB 1: INBOX */}
      {activeTab === 'inbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-3xl bg-[#141422]/95 border border-white/10 p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Inbox className="w-5 h-5 text-pink-400" />
              <span>Erhaltene Direkt-Geschenke ({receivedGifts.length})</span>
            </h2>

            {!user ? (
              <div className="p-6 rounded-2xl bg-black/30 border border-white/10 text-center space-y-3">
                <p className="text-xs text-zinc-400">Melde dich an, um deine Direkt-Geschenke von Freunden zu sehen.</p>
                <Link href="/auth" className="inline-block px-5 py-2.5 rounded-xl bg-pink-500 text-white text-xs font-black">
                  Jetzt anmelden
                </Link>
              </div>
            ) : loadingInbox ? (
              <div className="py-10 text-center text-xs text-zinc-400">Lade Postfach...</div>
            ) : receivedGifts.length === 0 ? (
              <div className="p-8 rounded-2xl bg-black/30 border border-white/10 text-center space-y-2">
                <Gift className="w-8 h-8 text-zinc-600 mx-auto" />
                <div className="text-sm font-bold text-zinc-300">Noch keine Direkt-Geschenke erhalten</div>
                <p className="text-xs text-zinc-500">
                  Mache anderen eine Freude im Tab „Direkt an Freund schenken“!
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {receivedGifts.map((g) => {
                  const wrap = WRAP_STYLES.find((w) => w.id === g.wrap_style) || WRAP_STYLES[0];
                  const item = g.item_id ? SHOP_ITEMS.find((i) => i.id === g.item_id) : null;
                  return (
                    <div
                      key={g.id}
                      className={`rounded-2xl border bg-gradient-to-br p-5 space-y-3 ${
                        g.is_claimed
                          ? 'from-black/40 to-black/30 border-white/10 opacity-75'
                          : wrap.cardClass
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{wrap.emoji}</span>
                          <div>
                            <div className="text-xs font-black text-white">
                              Von{' '}
                              <Link href={`/creator/${g.sender_username}`} className="text-pink-300 hover:underline">
                                {g.sender_display_name || `@${g.sender_username}`}
                              </Link>
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              {new Date(g.created_at).toLocaleString('de-DE')}
                            </div>
                          </div>
                        </div>

                        {g.is_claimed ? (
                          <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                            ✓ Ausgepackt
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={claimingId === g.id}
                            onClick={() => handleClaimDirectGift(g)}
                            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow-lg cursor-pointer disabled:opacity-50"
                          >
                            {claimingId === g.id ? 'Wird geöffnet...' : '🎁 Geschenk auspacken'}
                          </button>
                        )}
                      </div>

                      <div className="rounded-xl bg-black/40 border border-white/10 px-3.5 py-2.5 text-xs font-extrabold text-amber-200">
                        {g.gift_type === 'coins' && `🪙 ${g.coins_amount.toLocaleString('de-DE')} MichCoins`}
                        {g.gift_type === 'item' && `${item?.icon || '🎨'} Shop-Item: ${item?.name || g.item_id}`}
                        {g.gift_type === 'pro_week' && '👑 mich.io PRO Geschenk-Mitgliedschaft'}
                        {g.gift_type === 'game' && `🎮 Vollversion: ${g.game_title || 'Indie-Game'}`}
                      </div>

                      {g.message && (
                        <p className="text-xs italic text-zinc-200 bg-black/25 rounded-xl px-3.5 py-2 border border-white/5">
                          „{g.message}“
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 rounded-3xl bg-[#141422]/95 border border-white/10 p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-sky-400" />
              <span>Gesendete Geschenke ({sentGifts.length})</span>
            </h2>

            {sentGifts.length === 0 ? (
              <p className="text-xs text-zinc-500">Du hast noch keine Direkt-Geschenke verschickt.</p>
            ) : (
              <div className="space-y-2.5">
                {sentGifts.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl bg-black/35 border border-white/10 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">An @{g.recipient_username}</div>
                      <div className="text-[11px] text-zinc-400">
                        {g.gift_type === 'coins'
                          ? `${g.coins_amount} 🪙`
                          : g.gift_type === 'pro_week'
                          ? 'mich.io PRO'
                          : g.gift_type === 'game'
                          ? g.game_title
                          : g.item_id}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        g.is_claimed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-400/20 text-amber-300'
                      }`}
                    >
                      {g.is_claimed ? 'Ausgepackt' : 'Unterwegs'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: SEND DIRECT GIFT */}
      {activeTab === 'send' && (
        <section className="rounded-3xl bg-[#141422]/95 border border-pink-400/25 p-6 sm:p-8 shadow-xl">
          {!user ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-sm text-zinc-300">Melde dich an, um direkt Geschenke an Freunde zu senden.</p>
              <Link href="/auth" className="inline-block px-6 py-3 rounded-xl bg-pink-500 text-white text-xs font-black">
                Jetzt anmelden
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSendDirectGift} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 1. Empfänger wählen */}
                <div className="space-y-3">
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-300">
                    1. Empfänger auswählen
                  </label>

                  {friends.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {friends.map((f) => (
                        <button
                          key={f.friend.id}
                          type="button"
                          onClick={() => {
                            setSelectedRecipient(f.friend);
                            setRecipientQuery(f.friend.username);
                            setRecipientResults([]);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                            selectedRecipient?.id === f.friend.id
                              ? 'bg-pink-500 border-pink-400 text-white'
                              : 'bg-black/35 border-white/10 text-zinc-300 hover:text-white'
                          }`}
                        >
                          @{f.friend.username}
                        </button>
                      ))}
                    </div>
                  )}

                  <input
                    type="text"
                    value={recipientQuery}
                    onChange={(e) => handleSearchRecipients(e.target.value)}
                    placeholder="Oder nach @username suchen..."
                    className="w-full bg-[#0b0b14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-pink-400"
                  />

                  {recipientResults.length > 0 && (
                    <div className="rounded-xl bg-[#0b0b14] border border-white/10 divide-y divide-white/5 max-h-44 overflow-y-auto">
                      {recipientResults.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedRecipient(p);
                            setRecipientQuery(p.username);
                            setRecipientResults([]);
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs hover:bg-white/10 flex items-center justify-between cursor-pointer"
                        >
                          <span className="font-bold text-white">{p.display_name || p.username}</span>
                          <span className="text-zinc-400">@{p.username}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {selectedRecipient && (
                    <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs font-bold text-emerald-200 flex items-center justify-between">
                      <span>✓ Empfänger: @{selectedRecipient.username}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedRecipient(null)}
                        className="text-zinc-300 underline cursor-pointer"
                      >
                        Ändern
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Geschenk-Typ */}
                <div className="space-y-3">
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-300">
                    2. Was möchtest du verschenken?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'coins' as const, label: '🪙 MichCoins', sub: 'Freier Betrag' },
                      { id: 'item' as const, label: '🎨 Shop-Item', sub: 'Rahmen / Titel' },
                      { id: 'pro_week' as const, label: '👑 mich.io PRO', sub: `${PRO_WEEK_GIFT_COST_COINS} 🪙` },
                      { id: 'game' as const, label: '🎮 Spiel schenken', sub: 'Ab 150 🪙' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGiftType(opt.id)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          giftType === opt.id
                            ? 'bg-pink-500/20 border-pink-400 text-white'
                            : 'bg-black/35 border-white/10 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-black">{opt.label}</div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">{opt.sub}</div>
                      </button>
                    ))}
                  </div>

                  {giftType === 'coins' && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap gap-2">
                        {[50, 100, 250, 500, 1000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setCoinsAmount(amt)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black border cursor-pointer ${
                              coinsAmount === amt
                                ? 'bg-amber-400 border-amber-300 text-black'
                                : 'bg-black/35 border-white/10 text-amber-200'
                            }`}
                          >
                            {amt} 🪙
                          </button>
                        ))}
                      </div>
                      <input
                        type="number"
                        min={10}
                        max={50000}
                        value={coinsAmount}
                        onChange={(e) => setCoinsAmount(Math.max(10, Number(e.target.value) || 10))}
                        className="w-full bg-[#0b0b14] border border-white/15 rounded-xl px-4 py-2 text-xs text-white"
                      />
                    </div>
                  )}

                  {giftType === 'item' && (
                    <select
                      value={selectedItemId}
                      onChange={(e) => setSelectedItemId(e.target.value)}
                      className="w-full bg-[#0b0b14] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
                    >
                      {SHOP_ITEMS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.icon} {item.name} ({item.price} 🪙)
                        </option>
                      ))}
                    </select>
                  )}

                  {giftType === 'game' && (
                    <select
                      value={selectedGameId}
                      onChange={(e) => setSelectedGameId(e.target.value)}
                      className="w-full bg-[#0b0b14] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
                    >
                      {gamesList.map((g) => (
                        <option key={g.id} value={g.id}>
                          🎮 {g.title} ({Math.max(150, Math.round((Number(g.min_price) || 1.5) * 100))} 🪙)
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* 3. Geschenkpapier & Grußtext */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-white/10">
                <div className="space-y-2">
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-300">
                    <Palette className="w-3.5 h-3.5 inline mr-1" />
                    3. Geschenkpapier wählen
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {WRAP_STYLES.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setWrapStyle(w.id)}
                        className={`p-2.5 rounded-xl border text-center cursor-pointer ${
                          wrapStyle === w.id
                            ? 'border-amber-300 bg-white/10 text-white'
                            : 'border-white/10 bg-black/30 text-zinc-400'
                        }`}
                      >
                        <div className="text-xl">{w.emoji}</div>
                        <div className="text-[10px] font-bold mt-0.5">{w.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-300">
                    4. Persönliche Grußnachricht (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Frohe Weihnachten! Viel Spaß damit 🎄"
                    className="w-full bg-[#0b0b14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="text-xs text-zinc-300">
                  Kosten: <strong className="text-amber-300">{currentGiftCost.toLocaleString('de-DE')} 🪙 MichCoins</strong>
                </div>
                <button
                  type="submit"
                  disabled={sendingGift || !selectedRecipient}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:brightness-110 text-white font-black text-xs sm:text-sm shadow-lg cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{sendingGift ? 'Wird verpackt...' : '🎁 Geschenk direkt senden'}</span>
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* TAB 3: LEGACY GIFT CODES */}
      {activeTab === 'codes' && (
        <div className="space-y-6">
          {loadingSession && (
            <div className="p-6 rounded-3xl bg-[#141422] border border-white/10 flex items-center justify-center gap-2 text-sm text-zinc-300">
              <Loader2 className="w-5 h-5 animate-spin text-pink-400" />
              <span>Erstelle deinen persönlichen Geschenk-Code...</span>
            </div>
          )}

          {createdGiftCode && (
            <div className="rounded-3xl bg-gradient-to-br from-emerald-950/70 via-[#12121e] to-[#1a152a] border border-emerald-400/40 p-6 sm:p-8 space-y-5 shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                    Geschenk bereit zum Teilen!
                  </span>
                  <h2 className="text-xl font-black text-white">{createdGiftTitle}</h2>
                </div>
              </div>

              <div className="bg-black/45 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <code className="text-xs font-mono text-pink-200 break-all">{giftShareUrl}</code>
                <button
                  type="button"
                  onClick={handleCopyGiftLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-pink-500 hover:bg-pink-400 text-white text-xs font-black shrink-0 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Kopiert!' : 'Geschenk-Link kopieren'}</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCheckCode}
              className="lg:col-span-7 rounded-3xl bg-[#141422]/90 border border-white/10 p-6 sm:p-8 space-y-4 shadow-xl"
            >
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-pink-300">
                <Ticket className="w-4 h-4" />
                <span>Code eingeben</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="MICHGIFT-..."
                  className="flex-1 bg-[#0b0b14] border border-white/15 rounded-xl px-4 py-3 text-sm font-mono text-white focus:outline-none focus:border-pink-400"
                />
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-black text-xs cursor-pointer"
                >
                  Code prüfen
                </button>
              </div>

              {decodedGift && (
                <div className="rounded-2xl bg-black/40 border border-pink-400/35 p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    {decodedGift.giftType === 'pro' ? (
                      <Crown className="w-8 h-8 text-amber-300" />
                    ) : (
                      <Gamepad2 className="w-8 h-8 text-[#fa5c5c]" />
                    )}
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-pink-300">
                        Gültiges Geschenk gefunden
                      </div>
                      <div className="text-lg font-black text-white">
                        {decodedGift.giftType === 'pro'
                          ? '1 Monat mich.io PRO'
                          : decodedGift.gameTitle || 'Indie-Spiel Vollversion'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRedeemCode}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-sm cursor-pointer"
                  >
                    🎁 Geschenk jetzt einlösen
                  </button>
                </div>
              )}
            </form>

            <div className="lg:col-span-5 rounded-3xl bg-[#141422]/90 border border-white/10 p-6 sm:p-8 space-y-4 shadow-xl">
              <h2 className="text-lg font-black text-white">So funktioniert’s</h2>
              <ul className="space-y-3 text-xs text-zinc-300 leading-relaxed">
                <li>1. Direkt-Geschenke an Freunde gehen sofort ins <strong>Geschenk-Postfach</strong>.</li>
                <li>2. Klassische <code className="text-pink-300">MICHGIFT-...</code> Codes lassen sich hier direkt einlösen.</li>
                <li>3. Noch keine Freunde? Besuche die <Link href="/friends" className="text-sky-300 underline font-bold">Freundesliste</Link>!</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
