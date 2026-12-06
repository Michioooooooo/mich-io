'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { RARITY_CONFIG } from '@/lib/achievements';
import {
  SHOP_ITEMS,
  ShopItem,
  getCoinsBalance,
  getOwnedItemIds,
  getEquippedCosmetics,
  isXpBoostActive,
  openMysteryBox,
  buyShopItem,
  equipShopItem,
  canClaimDailyCoins,
  claimDailyCoins,
  boostGame,
  getBoostedGameSlugs,
  addCoins,
  playCoinSound,
  addExtraGameSlots,
  getExtraGameSlots,
  grantVipBoxReward,
  grantMythicFrameReward,
  grantSpotlightBoostPaid,
  canClaimMonthlyProLoot,
  claimMonthlyProLoot,
} from '@/lib/coinsStore';
import { COIN_PACKS, CoinPack } from '@/lib/coinPacks';
import { REAL_MONEY_ITEMS, RealMoneyShopItem } from '@/lib/realMoneyItems';
import { isPremiumUser } from '@/lib/premiumStore';
import { STRIPE_PAYMENT_LINKS } from '@/lib/stripePaymentLinks';
import { getWinterEventState } from '@/lib/winterEventStore';
import { recordCreatorPurchaseSupport } from '@/lib/creatorCodeStore';
import SupportCreatorBar from '@/components/SupportCreatorBar';
import { Snowflake } from 'lucide-react';
import {
  Coins,
  Gift,
  Sparkles,
  Check,
  ShoppingBag,
  Rocket,
  Crown,
  User,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Loader2,
  Zap,
  Tv,
  Wand2,
  PackageOpen,
} from 'lucide-react';

interface SimpleGame {
  id: string;
  title: string;
  slug: string;
  genre: string;
}

export default function MichShopPage() {
  const supabase = createClient();
  const [balance, setBalance] = useState(0);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [equipped, setEquipped] = useState<{
    frameId: string | null;
    titleId: string | null;
    nameGlowId: string | null;
  }>({
    frameId: null,
    titleId: null,
    nameGlowId: null,
  });
  const [xpBoostActive, setXpBoostActive] = useState(false);
  const [canClaimDaily, setCanClaimDaily] = useState(false);
  const [filter, setFilter] = useState<
    'all' | 'frame' | 'title' | 'name_glow' | 'gadget' | 'boost'
  >('all');
  const [sectionTab, setSectionTab] = useState<
    'all' | 'coins' | 'upgrades' | 'mystery' | 'cosmetics'
  >('all');
  const [gamesList, setGamesList] = useState<SimpleGame[]>([]);
  const [selectedBoostSlug, setSelectedBoostSlug] = useState('');
  const [boostedSlugs, setBoostedSlugs] = useState<string[]>([]);
  const [isOpeningBox, setIsOpeningBox] = useState(false);
  const [boxResult, setBoxResult] = useState<{
    rewardTitle: string;
    rewardIcon: string;
  } | null>(null);

  const [buyingPackId, setBuyingPackId] = useState<string | null>(null);
  const [packQuantities, setPackQuantities] = useState<Record<string, number>>({});
  const [buyingRealItemId, setBuyingRealItemId] = useState<string | null>(null);
  const [isPro, setIsPro] = useState(false);
  const [canClaimProLoot, setCanClaimProLoot] = useState(false);
  const [isShopFrozen, setIsShopFrozen] = useState(false);
  const [claimedFreePackIds, setClaimedFreePackIds] = useState<string[]>([]);
  const [pendingPackClaim, setPendingPackClaim] = useState<{
    packId: string;
    name: string;
    coins: number;
    qty: number;
  } | null>(null);
  const [extraSlots, setExtraSlots] = useState(0);
  const [stripeMissingKey, setStripeMissingKey] = useState(false);
  const [saleEvent, setSaleEvent] = useState<{
    enabled: boolean;
    title: string;
    discountPercent: number;
  }>({ enabled: false, title: '', discountPercent: 0 });

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const refreshState = () => {
    setBalance(getCoinsBalance());
    setOwnedIds(getOwnedItemIds());
    setEquipped(getEquippedCosmetics());
    setXpBoostActive(isXpBoostActive());
    setCanClaimDaily(canClaimDailyCoins());
    setBoostedSlugs(getBoostedGameSlugs());
    setIsPro(isPremiumUser());
    setCanClaimProLoot(canClaimMonthlyProLoot());
    setExtraSlots(getExtraGameSlots());
    try {
      const claimedRaw = localStorage.getItem('mich_reopening_free_packs_v1');
      setClaimedFreePackIds(claimedRaw ? JSON.parse(claimedRaw) : []);
      const pId = localStorage.getItem('mich_pending_pack_id');
      const pQty = Math.max(1, Math.min(100, Number(localStorage.getItem('mich_pending_pack_qty') || '1')));
      if (pId) {
        const found = COIN_PACKS.find((p) => p.id === pId);
        if (found) {
          setPendingPackClaim({ packId: found.id, name: found.name, coins: found.coins * pQty, qty: pQty });
        }
      } else {
        setPendingPackClaim(null);
      }
    } catch {}
  };

  useEffect(() => {
    const syncFrozen = () => {
      setIsShopFrozen(getWinterEventState().phase === 'frozen');
    };
    syncFrozen();
    window.addEventListener('mich-winter-event-updated', syncFrozen);

    refreshState();
    const handleUpdate = () => refreshState();
    window.addEventListener('mich-coins-updated', handleUpdate);
    window.addEventListener('focus', handleUpdate);

    // Check Stripe Checkout redirect params
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment');
    const shopPaymentStatus = params.get('shop_payment');
    const statusParam = params.get('status');
    const checkoutMode = params.get('checkout');
    const packParam = params.get('pack');
    const realItemParam = params.get('real_item');
    const sessionId = params.get('session_id');

    if (statusParam === 'success' && (checkoutMode === 'payment_link' || packParam || realItemParam)) {
      if (packParam) {
        const pack = COIN_PACKS.find((p) => p.id === packParam);
        if (pack) {
          let pendingQty = 1;
          try {
            pendingQty = Math.max(
              1,
              Math.min(100, Number(localStorage.getItem('mich_pending_pack_qty') || '1'))
            );
            localStorage.removeItem('mich_pending_pack_qty');
          } catch {}
          const totalCoinsAdded = pack.coins * pendingQty;
          addCoins(totalCoinsAdded);
          try {
            localStorage.removeItem('mich_pending_pack_id');
          } catch {}
          playCoinSound();
          showToast(
            'success',
            `🎉 Zahlung erfolgreich! +${totalCoinsAdded} 🪙 MichCoins (${pendingQty}x ${pack.name}) gutgeschrieben!`
          );
          refreshState();
        }
      } else if (realItemParam) {
        if (realItemParam === 'rm-vip-box') {
          const { rewardText } = grantVipBoxReward();
          showToast('success', `👑 VIP-Glücks-Truhe geöffnet: ${rewardText}!`);
        } else if (realItemParam === 'rm-mythic-frame') {
          grantMythicFrameReward();
          showToast('success', '💎 Diamant-Mythic-Rahmen freigeschaltet & ausgerüstet (+150 🪙)!');
        } else if (realItemParam === 'rm-game-slot') {
          const totalExtra = addExtraGameSlots(1);
          showToast('success', `🎮 +1 Entwickler Game-Slot freigeschaltet (Extra-Slots: ${totalExtra})!`);
        } else if (realItemParam === 'rm-spotlight-boost') {
          const slugToBoost = localStorage.getItem('mich_pending_spotlight_slug') || '';
          if (slugToBoost) grantSpotlightBoostPaid(slugToBoost);
          showToast('success', '🚀 Startseiten-Spotlight aktiviert!');
        }
        refreshState();
      }
      window.history.replaceState({}, '', '/mich-io/shop/');
    } else if ((paymentStatus === 'success' || shopPaymentStatus === 'success') && sessionId) {
      // Prevent double-crediting the same Stripe session
      const claimedKey = 'mich_claimed_stripe_sessions_v1';
      let claimed: string[] = [];
      try {
        claimed = JSON.parse(localStorage.getItem(claimedKey) || '[]');
      } catch {}

      if (!claimed.includes(sessionId)) {
        fetch('/api/stripe/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        })
          .then((r) => r.json())
          .then((res) => {
            if (res.paid && res.isShopItem) {
              claimed.push(sessionId);
              localStorage.setItem(claimedKey, JSON.stringify(claimed));
              if (res.itemId === 'rm-vip-box') {
                const { rewardText } = grantVipBoxReward();
                showToast('success', `👑 VIP-Glücks-Truhe geöffnet: ${rewardText}!`);
              } else if (res.itemId === 'rm-mythic-frame') {
                grantMythicFrameReward();
                showToast('success', '💎 Diamant-Mythic-Rahmen freigeschaltet & ausgerüstet (+150 🪙)!');
              } else if (res.itemId === 'rm-game-slot') {
                const totalExtra = addExtraGameSlots(1);
                showToast('success', `🎮 +1 Entwickler Game-Slot freigeschaltet (Extra-Slots: ${totalExtra})!`);
              } else if (res.itemId === 'rm-spotlight-boost') {
                grantSpotlightBoostPaid(res.gameSlug || '');
                showToast('success', `🚀 Startseiten-Spotlight für "${res.gameSlug}" aktiviert!`);
              }
              refreshState();
            } else if (res.paid && res.coins > 0) {
              addCoins(res.coins);
              playCoinSound();
              claimed.push(sessionId);
              localStorage.setItem(claimedKey, JSON.stringify(claimed));
              showToast(
                'success',
                `🎉 Zahlung erfolgreich! +${res.coins} 🪙 MichCoins wurden deinem Konto gutgeschrieben!`
              );
              refreshState();
            } else {
              showToast('error', res.error || 'Zahlung konnte nicht bestätigt werden.');
            }
          })
          .catch(() => {
            showToast('error', 'Fehler beim Überprüfen der Stripe-Zahlung.');
          });
      }
      window.history.replaceState({}, '', '/shop');
    } else if (paymentStatus === 'cancelled' || shopPaymentStatus === 'cancelled') {
      showToast('error', 'Zahlung abgebrochen. Es wurde nichts berechnet.');
      window.history.replaceState({}, '', '/shop');
    }

    // Load active Admin Sale Event
    fetch('/api/admin/site-config', { cache: 'no-store' })
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg?.saleEvent) setSaleEvent(cfg.saleEvent);
      })
      .catch(() => {});

    // Load published games for the Game Boost selector
    supabase
      .from('games')
      .select('id, title, slug, genre')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setGamesList(data as SimpleGame[]);
          setSelectedBoostSlug(data[0].slug);
        }
      });

    return () => window.removeEventListener('mich-coins-updated', handleUpdate);
  }, [supabase]);

  const handleBuyCoinPack = async (pack: CoinPack) => {
    const qty = Math.max(1, Math.min(100, packQuantities[pack.id] || 1));
    const paymentLink = STRIPE_PAYMENT_LINKS.coinPacks[pack.id];
    if (paymentLink && paymentLink.startsWith('http')) {
      try {
        localStorage.setItem('mich_pending_pack_id', pack.id);
        localStorage.setItem('mich_pending_pack_qty', String(qty));
      } catch {}
      window.location.href = paymentLink;
      return;
    }
    setBuyingPackId(pack.id);
    setStripeMissingKey(false);

    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId: pack.id, quantity: qty }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.error === 'STRIPE_NOT_CONFIGURED') {
          setStripeMissingKey(true);
        }
        showToast('error', data.message || 'Stripe Checkout konnte nicht gestartet werden.');
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      showToast('error', 'Verbindungsfehler beim Starten von Stripe Checkout.');
    } finally {
      setBuyingPackId(null);
    }
  };

  const handleClaimFreePack = (pack: CoinPack) => {
    if (claimedFreePackIds.includes(pack.id)) return;
    addCoins(pack.coins);
    playCoinSound();
    const next = [...claimedFreePackIds, pack.id];
    setClaimedFreePackIds(next);
    try {
      localStorage.setItem('mich_reopening_free_packs_v1', JSON.stringify(next));
    } catch {}
    showToast('success', `🎁 100 % Reopening-Rabatt! +${pack.coins} 🪙 MichCoins gratis erhalten!`);
    recordCreatorPurchaseSupport(supabase, pack.coins);
    refreshState();
  };

  const handleBuyRealMoneyItem = async (item: RealMoneyShopItem) => {
    if (item.kind === 'spotlight_boost' && !selectedBoostSlug) {
      showToast('error', 'Bitte wähle zuerst ein Spiel für das Spotlight aus.');
      return;
    }
    const paymentLink = STRIPE_PAYMENT_LINKS.realItems[item.id];
    if (paymentLink && paymentLink.startsWith('http')) {
      if (item.kind === 'spotlight_boost' && selectedBoostSlug) {
        try {
          localStorage.setItem('mich_pending_spotlight_slug', selectedBoostSlug);
        } catch {}
      }
      window.location.href = paymentLink;
      return;
    }
    setBuyingRealItemId(item.id);
    setStripeMissingKey(false);
    try {
      const res = await fetch('/api/stripe/shop-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: item.id,
          gameSlug: item.kind === 'spotlight_boost' ? selectedBoostSlug : '',
          returnPath: '/shop',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === 'STRIPE_NOT_CONFIGURED') setStripeMissingKey(true);
        showToast('error', data.message || 'Stripe Checkout konnte nicht gestartet werden.');
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      showToast('error', 'Verbindungsfehler zum Stripe-Server.');
    } finally {
      setBuyingRealItemId(null);
    }
  };

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleClaimDaily = () => {
    const res = claimDailyCoins();
    if (res.success) {
      showToast('success', `🎉 Täglicher Bonus abgeholt! +${res.amount} 🪙 MichCoins erhalten!`);
      refreshState();
    }
  };

  const handleBuy = (item: ShopItem) => {
    const res = buyShopItem(item.id);
    if (res.success) {
      showToast('success', `✨ "${item.name}" gekauft und direkt ausgerüstet!`);
      refreshState();
    } else {
      showToast('error', res.error || 'Kauf fehlgeschlagen.');
    }
  };

  const handleEquip = (item: ShopItem) => {
    equipShopItem(item.id);
    refreshState();
  };

  const handleBoostGame = () => {
    if (!selectedBoostSlug) {
      showToast('error', 'Bitte wähle zuerst ein Spiel aus.');
      return;
    }
    const res = boostGame(selectedBoostSlug);
    if (res.success) {
      const gameName = gamesList.find((g) => g.slug === selectedBoostSlug)?.title || selectedBoostSlug;
      showToast('success', `🚀 "${gameName}" wurde erfolgreich geboostet und leuchtet jetzt auf der Startseite!`);
      refreshState();
    } else {
      showToast('error', res.error || 'Boost fehlgeschlagen.');
    }
  };

  const handleOpenMysteryBox = () => {
    if (isOpeningBox) return;
    if (balance < 100) {
      showToast('error', 'Du brauchst mindestens 100 🪙 für die Glücks-Truhe!');
      return;
    }
    setIsOpeningBox(true);
    setBoxResult(null);
    setTimeout(() => {
      const res = openMysteryBox();
      setIsOpeningBox(false);
      if (res.success && res.rewardTitle) {
        setBoxResult({
          rewardTitle: res.rewardTitle,
          rewardIcon: res.rewardIcon || '🎁',
        });
        showToast('success', `🎉 Glücks-Truhe geöffnet: ${res.rewardTitle}`);
        refreshState();
      } else {
        showToast('error', res.error || 'Truhe konnte nicht geöffnet werden.');
      }
    }, 650);
  };

  const filteredItems = SHOP_ITEMS.filter((item) => {
    if (item.realMoneyOnly && !ownedIds.includes(item.id)) return false;
    if (filter === 'all') return true;
    return item.type === filter;
  });

  const activeFrame = SHOP_ITEMS.find((i) => i.id === equipped.frameId);
  const activeTitle = SHOP_ITEMS.find((i) => i.id === equipped.titleId);
  const activeGlow = SHOP_ITEMS.find((i) => i.id === equipped.nameGlowId);

  if (isShopFrozen) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 pb-28">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#081d33] via-[#0b1526] to-[#061120] border-2 border-sky-300/45 p-8 sm:p-12 text-center shadow-[0_0_80px_rgba(56,189,248,0.28)] space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-sky-400/15 border-2 border-sky-300/40 text-sky-200 flex items-center justify-center mx-auto shadow-xl">
            <Snowflake className="w-10 h-10 animate-spin" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-sky-400 text-black text-xs font-black uppercase tracking-wider">
              💧 EIS SCHMILZT · 50 % AUFGETAUT
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight pt-1">
              <span className="line-through opacity-75">SHOP</span> GESCHLOSSEN
            </h1>
            <p className="text-lg sm:text-xl font-black text-sky-300 tracking-wide">
              GRUND: NOCH ZU 50 % EINGEFROREN
            </p>
          </div>

          <div className="max-w-sm mx-auto space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-black text-sky-200">
              <span>❄️ Auftau-Fortschritt</span>
              <span>50 % geschmolzen</span>
            </div>
            <div className="w-full h-3 rounded-full bg-white/10 border border-sky-300/30 overflow-hidden">
              <div className="h-full w-1/2 bg-gradient-to-r from-sky-400 to-cyan-300 rounded-full" />
            </div>
          </div>

          <p className="text-xs sm:text-sm text-sky-100/80 max-w-md mx-auto leading-relaxed">
            Das Eis von <strong>THE WINTER FRACTURE</strong> ist bereits zu <strong>50 % geschmolzen</strong>! Der <span className="line-through opacity-75">Shop</span> &amp; das Coin-System bleiben solange pausiert – sobald er wieder öffnet, gibt es <strong>100 % Rabatt auf alle Echtgeld-Bundles</strong>!
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/event"
              className="px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-black font-black text-xs shadow-lg"
            >
              ❄️ Zurück zum Live-Event
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs"
            >
              Zur Startseite
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-24 space-y-8">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Zurück zum Marktplatz</span>
        </Link>

        <Link
          href="/dashboard/profile"
          className="text-xs font-bold text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 px-3.5 py-1.5 rounded-xl border border-white/10 transition-colors"
        >
          Mein Profil ansehen →
        </Link>
      </div>

      {/* NEW BENTO SHOP HERO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Main Shop Title & Quick Shortcuts */}
        <div className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#231538] via-[#151524] to-[#0f172a] border border-white/15 p-6 sm:p-9 shadow-2xl flex flex-col justify-between gap-6">
          <div className="absolute -right-12 -top-12 w-56 h-56 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-black uppercase tracking-wider">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>MichCoins Storefront</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              Rüste dein Profil auf &amp; pushe Indie-Games!
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-lg">
              Verdiene <strong className="text-amber-300">🪙 MichCoins</strong> mit Trophäen (10–125 🪙, PRO 2x), im Adventskalender oder lade dein Konto direkt per Stripe auf.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5">
            <Link
              href="/advent"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-400/35 text-xs font-extrabold text-red-200 transition-all"
            >
              <span>🎄 Adventskalender</span>
            </Link>
            <Link
              href="/gift"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/35 text-xs font-extrabold text-pink-200 transition-all"
            >
              <span>🎁 Geschenk-Code einlösen</span>
            </Link>
            <Link
              href="/premium"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-xs font-extrabold text-amber-200 transition-all"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>mich.io PRO</span>
            </Link>
          </div>
        </div>

        {/* Right: Bento Wallet + Live Look Stack */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          {/* Wallet & Daily Bonus */}
          <div className="rounded-3xl bg-[#131320]/95 border border-amber-400/30 p-5 flex flex-col justify-between shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                  Dein Guthaben
                </span>
                <span className="text-3xl font-black text-amber-300 flex items-center gap-1.5 mt-0.5">
                  <span>🪙</span>
                  <span>{balance}</span>
                </span>
              </div>
              <button
                onClick={handleClaimDaily}
                disabled={!canClaimDaily}
                className={`py-2.5 px-4 rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition-all ${
                  canClaimDaily
                    ? 'bg-amber-400 hover:bg-amber-300 text-black shadow-lg shadow-amber-400/25 cursor-pointer hover:scale-[1.02]'
                    : 'bg-white/5 text-zinc-400 border border-white/10 cursor-not-allowed'
                }`}
              >
                <Gift className="w-3.5 h-3.5" />
                <span>
                  {canClaimDaily
                    ? isPro
                      ? '+50 🪙 PRO Bonus'
                      : '+10 🪙 Daily'
                    : 'Abgeholt ✓'}
                </span>
              </button>
            </div>

            {isPro && (
              <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                <div className="text-[11px] text-amber-200 font-bold">
                  🎁 Monatlicher PRO-Loot-Drop (+250 🪙 + Item)
                </div>
                <button
                  type="button"
                  disabled={!canClaimProLoot}
                  onClick={() => {
                    const res = claimMonthlyProLoot();
                    if (res.success) {
                      showToast(
                        'success',
                        `🎁 PRO-Loot-Drop: +${res.coinsAdded} 🪙${res.itemName ? ` & ${res.itemName}` : ''}!`
                      );
                      refreshState();
                    } else {
                      showToast('error', res.error || 'Bereits abgeholt.');
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all ${
                    canClaimProLoot
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black cursor-pointer hover:brightness-110'
                      : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                  }`}
                >
                  {canClaimProLoot ? 'Jetzt abholen' : 'Diesen Monat ✓'}
                </button>
              </div>
            )}
          </div>

          {/* Live Equipped Preview */}
          <div className="rounded-3xl bg-[#131320]/95 border border-white/10 p-5 flex items-center gap-4 shadow-xl">
            <div
              className={`w-14 h-14 rounded-full bg-[#222234] flex items-center justify-center text-white font-black text-lg shrink-0 ${
                activeFrame?.frameClass || 'border border-white/20'
              }`}
            >
              <User className="w-6 h-6 text-zinc-300" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold block">
                Aktueller Look
              </span>
              <span className={`text-sm font-black block truncate ${activeGlow?.glowClass || 'text-white'}`}>
                {activeFrame ? `${activeFrame.icon} ${activeFrame.name}` : 'Standard-Rahmen'}
              </span>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {activeTitle ? (
                  <span
                    style={{ color: activeTitle.badgeColor || '#fbbf24' }}
                    className="text-[11px] font-extrabold"
                  >
                    {activeTitle.icon} {activeTitle.name}
                  </span>
                ) : (
                  <span className="text-[10px] text-zinc-500">Kein Titel</span>
                )}
                {xpBoostActive && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 rounded-full">
                    <Zap className="w-2.5 h-2.5" /> 2x XP
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Stripe Payment Claim Banner */}
      <SupportCreatorBar />

      {pendingPackClaim && (
        <div className="p-5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="space-y-0.5">
            <div className="text-sm font-black text-emerald-200">
              ✅ Stripe-Zahlung für {pendingPackClaim.qty}x {pendingPackClaim.name} abgeschlossen?
            </div>
            <div className="text-xs text-zinc-300">
              Falls Stripe dich nicht automatisch zurückgeleitet hat, kannst du deine Coins hier direkt abholen.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              addCoins(pendingPackClaim.coins);
              playCoinSound();
              try {
                localStorage.removeItem('mich_pending_pack_id');
                localStorage.removeItem('mich_pending_pack_qty');
              } catch {}
              showToast('success', `🎉 +${pendingPackClaim.coins} 🪙 MichCoins gutgeschrieben!`);
              refreshState();
            }}
            className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs cursor-pointer shrink-0"
          >
            🪙 +{pendingPackClaim.coins} Coins abholen
          </button>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm font-bold flex items-center gap-3 animate-in fade-in ${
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

      {/* Stripe Setup Notice (if STRIPE_SECRET_KEY is not configured yet) */}
      {stripeMissingKey && (
        <div className="p-5 rounded-2xl bg-[#191625] border border-indigo-500/40 text-xs text-zinc-300 space-y-2 shadow-xl">
          <div className="flex items-center gap-2 font-extrabold text-indigo-300 text-sm">
            <CreditCard className="w-4 h-4" />
            <span>Stripe Checkout einrichten (nur 1 Schritt)</span>
          </div>
          <p className="leading-relaxed">
            Die Stripe-Bezahlfunktion ist bereits fertig programmiert! Damit echte Zahlungen (oder Test-Zahlungen) starten können, trage deinen Stripe Secret Key in deiner{' '}
            <code className="text-amber-300 bg-black/40 px-1.5 py-0.5 rounded">.env.local</code> (und bei Netlify unter <em>Environment Variables</em>) ein:
          </p>
          <pre className="bg-black/60 border border-white/10 rounded-xl p-3 font-mono text-[11px] text-emerald-300 overflow-x-auto">
STRIPE_SECRET_KEY=sk_test_dein_stripe_key_hier
          </pre>
        </div>
      )}

      {/* Active Admin Sale Event Banner */}
      {saleEvent.enabled && saleEvent.discountPercent > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-[#2b1024] via-[#1c1330] to-[#13182b] border border-fuchsia-500/40 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-lg">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-black text-white">
            <span className="px-2.5 py-0.5 rounded-full bg-fuchsia-500 text-white text-[10px] uppercase tracking-wider">
              🏷️ {saleEvent.title || 'EVENT SALE'}
            </span>
            <span>-{saleEvent.discountPercent} % auf alle Echtgeld Coin-Pakete & Shop-Upgrades!</span>
          </div>
          <span className="text-xs font-bold text-emerald-300">Im Checkout automatisch aktiv ✓</span>
        </div>
      )}

      {/* Moderne Shop-Übersicht Navigation */}
      <div className="bg-[#12121c]/90 backdrop-blur-md border border-white/10 rounded-2xl p-2 flex items-center gap-2 overflow-x-auto shadow-lg">
        {[
          { id: 'all' as const, label: '✨ Komplett-Übersicht' },
          { id: 'coins' as const, label: `💳 Coin-Pakete (${COIN_PACKS.length})` },
          { id: 'upgrades' as const, label: `💎 Echtgeld-Upgrades (${REAL_MONEY_ITEMS.length})` },
          { id: 'mystery' as const, label: '🎁 Glücks-Truhe' },
          { id: 'cosmetics' as const, label: '🎨 Cosmetics & Gadgets' },
        ].map((tab) => {
          const active = sectionTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSectionTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#fa5c5c] to-amber-500 text-white shadow-lg shadow-[#fa5c5c]/20'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Real-Money Coin Packs via Stripe (5 Angebote) */}
      {(sectionTab === 'all' || sectionTab === 'coins') && (
      <div className="bg-[#141420]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="rounded-2xl bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-amber-500/20 border border-emerald-400/40 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-lg">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-black text-white">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-black text-[10px] uppercase tracking-wider">
              🎁 -100 % REOPENING
            </span>
            <span>Das Eis ist komplett weg! Alle 5 Echtgeld-Bundles gibt es jetzt 1× mit 100 % Rabatt gratis!</span>
          </div>
          <span className="text-[11px] font-bold text-emerald-200 shrink-0">
            {claimedFreePackIds.length} / {COIN_PACKS.length} abgeholt
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-indigo-400" />
              <span>MichCoins mit Echtgeld aufladen</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              5 Pakete von 0,99 € bis 19,99 € – sichere Bezahlung per Karte, Apple Pay oder Google Pay über Stripe.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full self-start sm:self-auto">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Powered by Stripe</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {COIN_PACKS.map((pack) => {
            const isBuying = buyingPackId === pack.id;
            const isMega = pack.id === 'pack-emperor';
            const isPopular = pack.id === 'pack-chest';
            const canClaimFree = !claimedFreePackIds.includes(pack.id);
            const qty = Math.max(1, Math.min(100, packQuantities[pack.id] || 1));
            const eventActive = saleEvent.enabled && saleEvent.discountPercent > 0;
            const finalCents = eventActive
              ? Math.max(50, Math.round(pack.priceCents * (1 - saleEvent.discountPercent / 100)))
              : pack.priceCents;
            const totalCents = finalCents * qty;
            const totalDisplay = `${(totalCents / 100).toFixed(2).replace('.', ',')} €`;
            const totalCoins = canClaimFree ? pack.coins : pack.coins * qty;
            return (
              <div
                key={pack.id}
                className={`relative rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all hover:-translate-y-1 ${
                  isMega
                    ? 'bg-gradient-to-b from-[#2b1a3d] to-[#141422] border-fuchsia-400/50 shadow-lg shadow-fuchsia-500/15'
                    : isPopular
                    ? 'bg-gradient-to-b from-[#231d36] to-[#151522] border-indigo-400/50 shadow-lg shadow-indigo-500/15'
                    : 'bg-black/35 border-white/10 hover:border-white/25'
                }`}
              >
                {pack.badge && (
                  <span
                    className={`absolute -top-2.5 right-3 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-md ${
                      isMega
                        ? 'bg-gradient-to-r from-fuchsia-500 to-amber-500'
                        : 'bg-gradient-to-r from-indigo-500 to-purple-500'
                    }`}
                  >
                    {pack.badge}
                  </span>
                )}

                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{pack.icon}</span>
                    <div className="text-right">
                      {canClaimFree ? (
                        <>
                          <span className="text-[11px] font-bold text-zinc-500 line-through block leading-none">
                            {pack.priceDisplay}
                          </span>
                          <span className="text-lg font-black text-emerald-300">0,00 €</span>
                        </>
                      ) : (
                        <>
                          {eventActive && (
                            <span className="text-[11px] font-bold text-zinc-500 line-through block leading-none">
                              {pack.priceDisplay}
                            </span>
                          )}
                          <span className="text-lg font-black text-white">{totalDisplay}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-white text-sm">{pack.name}</h3>
                    <div className="text-base font-black text-amber-300 flex items-center gap-1 mt-0.5">
                      <span>{totalCoins.toLocaleString('de-DE')}</span>
                      <span className="text-xs">🪙 Coins</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-400 leading-relaxed">{pack.description}</p>
                </div>

                {/* Free Reopening Claim OR Quantity Selector + Stripe */}
                {canClaimFree ? (
                  <button
                    type="button"
                    onClick={() => handleClaimFreePack(pack)}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-black font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>Gratis abholen (0,00 €)</span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPackQuantities((prev) => ({
                            ...prev,
                            [pack.id]: Math.max(1, (prev[pack.id] || 1) - 1),
                          }))
                        }
                        className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={qty}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(100, Math.round(Number(e.target.value) || 1)));
                          setPackQuantities((prev) => ({
                            ...prev,
                            [pack.id]: val,
                          }));
                        }}
                        className="w-16 bg-transparent text-center text-xs font-black text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPackQuantities((prev) => ({
                            ...prev,
                            [pack.id]: Math.min(100, (prev[pack.id] || 1) + 1),
                          }))
                        }
                        className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => handleBuyCoinPack(pack)}
                      disabled={!!buyingPackId}
                      className={`w-full py-2.5 px-3 rounded-xl text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50 ${
                        isMega
                          ? 'bg-gradient-to-r from-fuchsia-500 to-indigo-500 hover:from-fuchsia-400 hover:to-indigo-400 shadow-fuchsia-500/20'
                          : 'bg-indigo-500 hover:bg-indigo-400 shadow-indigo-500/25'
                      }`}
                    >
                      {isBuying ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Stripe...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Kaufen ({totalDisplay})</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* Exklusive Echtgeld-Items via Stripe */}
      {(sectionTab === 'all' || sectionTab === 'upgrades') && (
      <div className="bg-gradient-to-br from-[#19162b] via-[#151522] to-[#12121b] border border-cyan-400/25 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-cyan-300" />
              <span>Exklusive Echtgeld-Items & Creator-Upgrades</span>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/35">
                COMING SOON
              </span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Direktkauf per Stripe – inklusive exklusivem Diamant-Rahmen, VIP-Truhe, Extra Game-Slots ({extraSlots} extra) & Startseiten-Spotlight.
            </p>
          </div>
          <Link
            href="/news"
            className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 bg-cyan-500/10 border border-cyan-400/25 px-3 py-1.5 rounded-full self-start sm:self-auto"
          >
            📰 Mehr in den News →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {REAL_MONEY_ITEMS.map((rm) => {
            const isBuying = buyingRealItemId === rm.id;
            const alreadyOwnedMythic =
              rm.kind === 'mythic_frame' && ownedIds.includes('frame-diamond-mythic');

            return (
              <div
                key={rm.id}
                className="relative rounded-2xl bg-black/40 border border-white/10 hover:border-cyan-400/40 p-5 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30">
                      {rm.badge}
                    </span>
                    <div className="text-right">
                      {rm.originalPriceEur && (
                        <span className="text-[10px] font-bold text-zinc-500 line-through mr-1.5">
                          {rm.originalPriceEur}
                        </span>
                      )}
                      <span className="text-base font-black text-emerald-300">{rm.priceEur}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <span className="text-2xl">{rm.icon}</span>
                    <h3 className="font-extrabold text-sm text-white leading-tight">{rm.name}</h3>
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed">{rm.description}</p>

                  {rm.kind === 'spotlight_boost' && (
                    <select
                      value={selectedBoostSlug}
                      onChange={(e) => setSelectedBoostSlug(e.target.value)}
                      className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                    >
                      {gamesList.length === 0 ? (
                        <option value="">Spiele werden geladen...</option>
                      ) : (
                        gamesList.map((g) => (
                          <option key={g.id} value={g.slug}>
                            {g.title}
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </div>

                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 bg-white/5 text-amber-300 border border-amber-400/30 cursor-not-allowed"
                >
                  <span>⏳ COMING SOON</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* Mystery Box / Glücks-Truhe */}
      {(sectionTab === 'all' || sectionTab === 'mystery') && (
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#23153c] via-[#1c162e] to-[#171828] border border-fuchsia-500/30 p-6 sm:p-8 shadow-2xl">
        <div className="absolute -right-12 -bottom-12 w-56 h-56 bg-fuchsia-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/30 text-fuchsia-300 text-[11px] font-black uppercase tracking-wider">
              <PackageOpen className="w-3.5 h-3.5" />
              <span>NEU · Mystery Loot</span>
            </div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2">
              <span>🎁 Glücks-Truhe öffnen</span>
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Ziehe für <strong className="text-amber-300">100 🪙</strong> ein zufälliges Item (Rahmen, Leucht-Name, Titel oder CRT-Filter)
              oder gewinne bis zu <strong className="text-fuchsia-300">250 🪙 Jackpot-Coins</strong>!
            </p>
            {boxResult && (
              <div className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-black/50 border border-fuchsia-400/40 text-sm font-black text-white animate-in fade-in">
                <span className="text-xl">{boxResult.rewardIcon}</span>
                <span>Gezogen: {boxResult.rewardTitle}</span>
              </div>
            )}
          </div>

          <button
            onClick={handleOpenMysteryBox}
            disabled={isOpeningBox || balance < 100}
            className={`shrink-0 px-6 py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2.5 transition-all shadow-xl ${
              isOpeningBox
                ? 'bg-fuchsia-500/40 text-white cursor-wait animate-pulse'
                : balance >= 100
                ? 'bg-gradient-to-r from-fuchsia-500 to-purple-600 hover:from-fuchsia-400 hover:to-purple-500 text-white shadow-fuchsia-500/25 cursor-pointer hover:scale-[1.03]'
                : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
            }`}
          >
            {isOpeningBox ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Truhe öffnet sich...</span>
              </>
            ) : (
              <>
                <Gift className="w-5 h-5" />
                <span>Truhe öffnen (100 🪙)</span>
              </>
            )}
          </button>
        </div>
      </div>
      )}

      {/* Filter Tabs & Cosmetics Grid */}
      {(sectionTab === 'all' || sectionTab === 'cosmetics') && (
      <>
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all' as const, label: 'Alle Items', icon: Sparkles },
          { id: 'frame' as const, label: 'Avatar-Rahmen', icon: Crown },
          { id: 'name_glow' as const, label: 'Leuchtende Namen', icon: Wand2 },
          { id: 'title' as const, label: 'Gamer-Titel', icon: Coins },
          { id: 'gadget' as const, label: 'Player & XP-Gadgets', icon: Tv },
          { id: 'boost' as const, label: 'Game-Boosts', icon: Rocket },
        ].map((t) => {
          const Icon = t.icon;
          const active = filter === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#fa5c5c] border-[#fa5c5c] text-white shadow-lg shadow-[#fa5c5c]/25'
                  : 'bg-[#181826] border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Shop Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => {
          const isOwned = ownedIds.includes(item.id);
          const isEquipped =
            (item.type === 'frame' && equipped.frameId === item.id) ||
            (item.type === 'title' && equipped.titleId === item.id) ||
            (item.type === 'name_glow' && equipped.nameGlowId === item.id);
          const rarity = RARITY_CONFIG[item.rarity];
          const canAfford = balance >= item.price;

          return (
            <div
              key={item.id}
              className={`relative rounded-3xl bg-[#181826] border p-6 flex flex-col justify-between gap-5 transition-all shadow-xl ${
                isEquipped
                  ? 'border-emerald-400/60 shadow-emerald-500/10'
                  : item.discountBadge
                  ? 'border-rose-500/40 hover:border-rose-400/70'
                  : 'border-white/10 hover:border-white/20'
              }`}
            >
              {item.discountBadge && (
                <div className="absolute -top-3 left-5 px-3 py-0.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white text-[10px] font-black tracking-wider shadow-lg">
                  {item.discountBadge}
                </div>
              )}

              <div className="space-y-4">
                {/* Item Header & Rarity */}
                <div className="flex items-center justify-between">
                  <span
                    style={{ color: rarity.color }}
                    className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${rarity.bg} ${rarity.border}`}
                  >
                    {rarity.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {item.originalPrice && (
                      <span className="text-[11px] font-bold text-zinc-500 line-through">
                        {item.originalPrice} 🪙
                      </span>
                    )}
                    <span className="text-xs font-black text-amber-300 bg-amber-400/10 border border-amber-400/20 px-2.5 py-0.5 rounded-full">
                      {item.price} 🪙
                    </span>
                  </div>
                </div>

                {/* Visual Preview Area */}
                <div className="h-24 rounded-2xl bg-black/40 border border-white/5 flex items-center justify-center p-4 overflow-hidden relative">
                  {item.type === 'frame' && (
                    <div
                      className={`w-16 h-16 rounded-full bg-[#222234] flex items-center justify-center text-2xl ${item.frameClass}`}
                    >
                      {item.icon}
                    </div>
                  )}

                  {item.type === 'name_glow' && (
                    <span className={`text-xl font-black tracking-tight ${item.glowClass || 'text-white'}`}>
                      @DeinName
                    </span>
                  )}

                  {item.type === 'title' && (
                    <span
                      style={{
                        color: item.badgeColor || '#fff',
                        borderColor: `${item.badgeColor || '#fff'}50`,
                        backgroundColor: `${item.badgeColor || '#fff'}15`,
                      }}
                      className="px-4 py-1.5 rounded-full border font-extrabold text-sm flex items-center gap-2 shadow-md"
                    >
                      <span>{item.icon}</span>
                      <span>{item.name}</span>
                    </span>
                  )}

                  {item.type === 'gadget' && item.id === 'gadget-crt' && (
                    <div className="relative w-full h-full rounded-xl bg-[#101820] border border-emerald-500/30 flex items-center justify-center overflow-hidden">
                      <div className="crt-scanlines absolute inset-0 opacity-80" />
                      <span className="relative z-10 font-mono text-xs font-black text-emerald-300 tracking-widest">
                        CRT SCANLINES ON
                      </span>
                    </div>
                  )}

                  {item.type === 'gadget' && item.id === 'gadget-2xp' && (
                    <div className="flex flex-col items-center gap-1">
                      <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-black font-black text-xs flex items-center gap-1.5 shadow-lg">
                        <Zap className="w-3.5 h-3.5" />
                        <span>2x XP · 24 STUNDEN</span>
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {xpBoostActive ? 'Aktuell aktiv!' : 'Für alle Trophäen'}
                      </span>
                    </div>
                  )}

                  {item.type === 'boost' && (
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black text-xs flex items-center gap-1.5 shadow-lg animate-pulse">
                        <Rocket className="w-3.5 h-3.5" />
                        <span>COMMUNITY BOOSTED</span>
                      </span>
                      <span className="text-[10px] text-zinc-400">Leuchtet auf der Startseite</span>
                    </div>
                  )}
                </div>

                {/* Title & Description */}
                <div>
                  <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <span>{item.icon}</span>
                    <span>{item.name}</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              {/* Action Area */}
              {item.type === 'boost' ? (
                <div className="space-y-2.5 pt-2 border-t border-white/10">
                  <select
                    value={selectedBoostSlug}
                    onChange={(e) => setSelectedBoostSlug(e.target.value)}
                    className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  >
                    {gamesList.length === 0 ? (
                      <option value="">Spiele werden geladen...</option>
                    ) : (
                      gamesList.map((g) => (
                        <option key={g.id} value={g.slug}>
                          {g.title} {boostedSlugs.includes(g.slug) ? '(Bereits geboostet ✓)' : ''}
                        </option>
                      ))
                    )}
                  </select>

                  <button
                    onClick={handleBoostGame}
                    disabled={!canAfford || !selectedBoostSlug || boostedSlugs.includes(selectedBoostSlug)}
                    className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all ${
                      boostedSlugs.includes(selectedBoostSlug)
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                        : canAfford
                        ? 'bg-amber-400 hover:bg-amber-300 text-black shadow-lg cursor-pointer hover:scale-[1.02]'
                        : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    <Rocket className="w-4 h-4" />
                    <span>
                      {boostedSlugs.includes(selectedBoostSlug)
                        ? 'Bereits geboostet ✓'
                        : `Spiel boosten (${item.price} 🪙)`}
                    </span>
                  </button>
                </div>
              ) : item.id === 'gadget-2xp' ? (
                <div className="pt-2 border-t border-white/10">
                  <button
                    onClick={() => handleBuy(item)}
                    disabled={!canAfford}
                    className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all ${
                      canAfford
                        ? 'bg-amber-400 hover:bg-amber-300 text-black shadow-lg cursor-pointer hover:scale-[1.02]'
                        : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    <Zap className="w-4 h-4" />
                    <span>
                      {xpBoostActive
                        ? `Um 24h verlängern (${item.price} 🪙)`
                        : canAfford
                        ? `Aktivieren für ${item.price} 🪙`
                        : `Zu wenig Coins (${item.price} 🪙)`}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t border-white/10">
                  {!isOwned ? (
                    <button
                      onClick={() => handleBuy(item)}
                      disabled={!canAfford}
                      className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all ${
                        canAfford
                          ? 'bg-[#fa5c5c] hover:bg-[#e04848] text-white shadow-lg shadow-[#fa5c5c]/20 cursor-pointer hover:scale-[1.02]'
                          : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                      }`}
                    >
                      <span>{canAfford ? `Kaufen für ${item.price} 🪙` : `Zu wenig Coins (${item.price} 🪙)`}</span>
                    </button>
                  ) : item.type === 'gadget' ? (
                    <div className="w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      <Check className="w-4 h-4" />
                      <span>Freigeschaltet (Im Web-Player aktivierbar)</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleEquip(item)}
                      className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        isEquipped
                          ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Ausgerüstet (Klicken zum Ablegen)</span>
                        </>
                      ) : (
                        <span>Jetzt ausrüsten</span>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      </>
      )}
    </div>
  );
}
