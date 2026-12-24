'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ScrambleText from '@/components/ScrambleText';
import { createClient } from '@/lib/supabase/client';
import { fetchSiteConfigClient } from '@/lib/siteConfigClient';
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
  grantVipBoxReward,
  grantMythicFrameReward,
  grantSpotlightBoostPaid,
  canClaimMonthlyProLoot,
  claimMonthlyProLoot,
  isXmasSaleActive,
  getEffectiveShopPrice,
  getEffectiveMysteryBoxPrice,
  XMAS_SALE_END_MS,
  XMAS_DISCOUNT_PERCENT,
  CART_BUNDLE_MIN_ITEMS,
  CART_BUNDLE_DISCOUNT_PERCENT,
  calculateCartPricing,
  purchaseCartItems,
} from '@/lib/coinsStore';
import { COIN_PACKS, CoinPack } from '@/lib/coinPacks';
import { isPremiumUser } from '@/lib/premiumStore';
import { STRIPE_PAYMENT_LINKS } from '@/lib/stripePaymentLinks';
import { getWinterEventState } from '@/lib/winterEventStore';
import { recordCreatorPurchaseSupport } from '@/lib/creatorCodeStore';
import {
  GameBundle,
  fetchAllBundles,
  ownsAllGamesInBundle,
  purchaseBundleWithCoins,
} from '@/lib/bundlesStore';
import SupportCreatorBar from '@/components/SupportCreatorBar';
import ProfileParticlesOverlay from '@/components/ProfileParticlesOverlay';
import {
  Snowflake,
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
  Volume2,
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
    profileEffectId: string | null;
    soundPackId: string | null;
  }>({
    frameId: null,
    titleId: null,
    nameGlowId: null,
    profileEffectId: null,
    soundPackId: null,
  });
  const [xpBoostActive, setXpBoostActive] = useState(false);
  const [canClaimDaily, setCanClaimDaily] = useState(false);
  const [filter, setFilter] = useState<
    | 'all'
    | 'frame'
    | 'title'
    | 'name_glow'
    | 'profile_effect'
    | 'sound_pack'
    | 'game_theme'
    | 'gadget'
    | 'boost'
  >('all');
  const [sectionTab, setSectionTab] = useState<'all' | 'coins' | 'mystery' | 'cosmetics'>('all');
  const [gamesList, setGamesList] = useState<SimpleGame[]>([]);
  const [selectedBoostSlug, setSelectedBoostSlug] = useState('');
  const [boostedSlugs, setBoostedSlugs] = useState<string[]>([]);
  const [isOpeningBox, setIsOpeningBox] = useState(false);
  const [boxResult, setBoxResult] = useState<{ rewardTitle: string; rewardIcon: string } | null>(null);
  const [buyingPackId, setBuyingPackId] = useState<string | null>(null);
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
  const [saleEvent, setSaleEvent] = useState<{
    enabled: boolean;
    title: string;
    discountPercent: number;
  }>({ enabled: false, title: '', discountPercent: 0 });
  const [xmasActive, setXmasActive] = useState(false);
  const [xmasCountdown, setXmasCountdown] = useState('');
  const [bundles, setBundles] = useState<GameBundle[]>([]);
  const [buyingBundleId, setBuyingBundleId] = useState<string | null>(null);
  const [cartIds, setCartIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [shopSearch, setShopSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'all' | 'bronze' | 'silver' | 'gold' | 'platinum'>('all');
  const [onlyAffordable, setOnlyAffordable] = useState(false);
  const [onlyUnowned, setOnlyUnowned] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const refreshState = () => {
    setBalance(getCoinsBalance());
    setOwnedIds(getOwnedItemIds());
    setEquipped(getEquippedCosmetics());
    setXpBoostActive(isXpBoostActive());
    setCanClaimDaily(canClaimDailyCoins());
    setBoostedSlugs(getBoostedGameSlugs());
    setIsPro(isPremiumUser());
    setCanClaimProLoot(canClaimMonthlyProLoot());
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
    const syncFrozen = () => setIsShopFrozen(getWinterEventState().phase === 'frozen');
    syncFrozen();
    window.addEventListener('mich-winter-event-updated', syncFrozen);

    const updateXmasTimer = () => {
      const active = isXmasSaleActive();
      setXmasActive(active);
      if (active) {
        const diff = Math.max(0, XMAS_SALE_END_MS - Date.now());
        const hrs = String(Math.floor(diff / 3_600_000)).padStart(2, '0');
        const mins = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, '0');
        const secs = String(Math.floor((diff % 60_000) / 1000)).padStart(2, '0');
        setXmasCountdown(`${hrs}:${mins}:${secs}`);
      }
    };
    updateXmasTimer();
    const xmasInterval = window.setInterval(updateXmasTimer, 1000);

    refreshState();
    try {
      const savedCart = localStorage.getItem('mich_shop_cart_v1');
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCartIds(parsed);
      }
    } catch {}
    const handleUpdate = () => refreshState();
    window.addEventListener('mich-coins-updated', handleUpdate);
    window.addEventListener('focus', handleUpdate);

    const params = new URLSearchParams(window.location.search);
    const statusParam = params.get('status');
    const checkoutMode = params.get('checkout');
    const packParam = params.get('pack');
    const realItemParam = params.get('real_item');

    if (statusParam === 'success' && (checkoutMode === 'payment_link' || packParam || realItemParam)) {
      if (packParam) {
        const pack = COIN_PACKS.find((p) => p.id === packParam);
        if (pack) {
          let pendingQty = 1;
          try {
            pendingQty = Math.max(1, Math.min(100, Number(localStorage.getItem('mich_pending_pack_qty') || '1')));
            localStorage.removeItem('mich_pending_pack_qty');
            localStorage.removeItem('mich_pending_pack_id');
          } catch {}
          const totalCoinsAdded = pack.coins * pendingQty;
          addCoins(totalCoinsAdded);
          playCoinSound();
          showToast('success', `🎉 Zahlung erfolgreich! +${totalCoinsAdded} 🪙 MichCoins (${pendingQty}x ${pack.name}) gutgeschrieben!`);
          refreshState();
        }
      } else if (realItemParam === 'rm-vip-box') {
        const { rewardText } = grantVipBoxReward();
        showToast('success', `👑 VIP-Glücks-Truhe geöffnet: ${rewardText}!`);
        refreshState();
      } else if (realItemParam === 'rm-mythic-frame') {
        grantMythicFrameReward();
        showToast('success', '💎 Diamant-Mythic-Rahmen freigeschaltet & ausgerüstet (+150 🪙)!');
        refreshState();
      } else if (realItemParam === 'rm-game-slot') {
        const totalExtra = addExtraGameSlots(1);
        showToast('success', `🎮 +1 Entwickler Game-Slot freigeschaltet (Extra-Slots: ${totalExtra})!`);
        refreshState();
      } else if (realItemParam === 'rm-spotlight-boost') {
        const slugToBoost = localStorage.getItem('mich_pending_spotlight_slug') || '';
        if (slugToBoost) grantSpotlightBoostPaid(slugToBoost);
        showToast('success', '🚀 Startseiten-Spotlight aktiviert!');
        refreshState();
      }
      window.history.replaceState({}, '', '/mich-io/shop/');
    }

    fetchSiteConfigClient(supabase).then((cfg) => {
      if (cfg?.saleEvent) setSaleEvent(cfg.saleEvent);
    });
    if (!process.env.NEXT_PUBLIC_BASE_PATH && !window.location.hostname.includes('github.io')) {
      fetch('/api/admin/site-config', { cache: 'no-store' })
        .then((r) => r.json())
        .then((cfg) => {
          if (cfg?.saleEvent) setSaleEvent(cfg.saleEvent);
        })
        .catch(() => {});
    }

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

    fetchAllBundles(supabase).then((list) => {
      setBundles(list.filter((b) => b.isActive));
    });

    return () => {
      window.clearInterval(xmasInterval);
      window.removeEventListener('mich-winter-event-updated', syncFrozen);
      window.removeEventListener('mich-coins-updated', handleUpdate);
      window.removeEventListener('focus', handleUpdate);
    };
  }, [supabase]);

  const handleBuyCoinPack = async (pack: CoinPack) => {
    const paymentLink = STRIPE_PAYMENT_LINKS.coinPacks[pack.id];
    if (paymentLink && paymentLink.startsWith('http')) {
      try {
        localStorage.setItem('mich_pending_pack_id', pack.id);
        localStorage.setItem('mich_pending_pack_qty', '1');
      } catch {}
      window.location.href = paymentLink;
      return;
    }
    setBuyingPackId(pack.id);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId: pack.id, quantity: 1 }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
      } else {
        showToast('error', data.message || 'Stripe Checkout konnte nicht gestartet werden.');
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

  const handleClaimDaily = () => {
    const res = claimDailyCoins();
    if (res.success) {
      showToast('success', `🎉 Täglicher Bonus abgeholt! +${res.amount} 🪙 MichCoins erhalten!`);
      refreshState();
    } else {
      showToast('error', 'Du hast deinen täglichen Bonus heute schon abgeholt!');
    }
  };

  const handleBuy = (item: ShopItem) => {
    if (item.type === 'boost') {
      if (!selectedBoostSlug) {
        showToast('error', 'Bitte wähle zuerst ein Spiel zum Boosten aus!');
        return;
      }
      const effectivePrice = getEffectiveShopPrice(item);
      const res = boostGame(selectedBoostSlug);
      if (res.success) {
        const gTitle = gamesList.find((g) => g.slug === selectedBoostSlug)?.title || selectedBoostSlug;
        showToast('success', `🚀 "${gTitle}" ist jetzt für 24h geboostet!`);
        recordCreatorPurchaseSupport(supabase, effectivePrice);
        refreshState();
      } else {
        showToast('error', res.error || 'Boost fehlgeschlagen.');
      }
      return;
    }

    const effectivePrice = getEffectiveShopPrice(item);
    const res = buyShopItem(item.id);
    if (res.success) {
      showToast('success', `🎉 "${item.name}" freigeschaltet!`);
      recordCreatorPurchaseSupport(supabase, effectivePrice);
      refreshState();
    } else {
      showToast('error', res.error || 'Nicht genug MichCoins!');
    }
  };

  const handleBuyBundle = async (bundle: GameBundle) => {
    setBuyingBundleId(bundle.id);
    try {
      const res = await purchaseBundleWithCoins(supabase, bundle);
      if (res.success) {
        showToast(
          'success',
          `💳 Bundle "${bundle.title}" gekauft! ${res.unlockedCount ?? bundle.gameIds.length} Spiel(e) freigeschaltet!`
        );
        refreshState();
      } else {
        showToast('error', res.error || 'Bundle-Kauf fehlgeschlagen.');
      }
    } finally {
      setBuyingBundleId(null);
    }
  };

  const handleEquip = (item: ShopItem) => {
    equipShopItem(item.id);
    showToast('success', `✨ "${item.name}" ausgerüstet!`);
    refreshState();
  };

  const toggleCartItem = (itemId: string) => {
    setCartIds((prev) => {
      const next = prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      try {
        localStorage.setItem('mich_shop_cart_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearCart = () => {
    setCartIds([]);
    try {
      localStorage.removeItem('mich_shop_cart_v1');
    } catch {}
  };

  const cartPricing = calculateCartPricing(cartIds);

  const handleCheckoutCart = () => {
    const res = purchaseCartItems(cartIds);
    if (res.success) {
      recordCreatorPurchaseSupport(supabase, res.total);
      clearCart();
      setCartOpen(false);
      refreshState();
      showToast(
        'success',
        res.discountAmount > 0
          ? `🛒 ${res.count} Items gekauft! (${res.discountAmount} 🪙 Bundle-Rabatt gespart!)`
          : `🛒 ${res.count} Item(s) erfolgreich gekauft!`
      );
    } else {
      showToast('error', res.error || 'Warenkorb-Kauf fehlgeschlagen.');
    }
  };

  const handleOpenBox = () => {
    if (isOpeningBox) return;
    const boxPrice = getEffectiveMysteryBoxPrice();
    if (balance < boxPrice) {
      showToast('error', `Du brauchst mindestens ${boxPrice} 🪙 für die Glücks-Truhe!`);
      return;
    }
    setIsOpeningBox(true);
    setBoxResult(null);
    setTimeout(() => {
      const res = openMysteryBox();
      setIsOpeningBox(false);
      if (res.success) {
        setBoxResult({
          rewardTitle: res.rewardTitle || 'Gewinn!',
          rewardIcon: res.rewardIcon || '🎁',
        });
        showToast('success', res.rewardTitle || 'Glücks-Truhe geöffnet!');
        recordCreatorPurchaseSupport(supabase, boxPrice);
        refreshState();
      } else {
        showToast('error', res.error || 'Fehler bei der Glücks-Truhe.');
      }
    }, 650);
  };

  const secretDropItems = SHOP_ITEMS.filter((i) => i.limitedXmasOnly);
  const mysteryBoxPrice = xmasActive ? 50 : 100;
  const catalogItems = SHOP_ITEMS.filter((i) => !i.realMoneyOnly && !i.limitedXmasOnly);
  const filteredItems = catalogItems
    .filter((i) => (filter === 'all' ? true : i.type === filter))
    .filter((i) => (rarityFilter === 'all' ? true : i.rarity === rarityFilter))
    .filter((i) => (onlyAffordable ? balance >= getEffectiveShopPrice(i) : true))
    .filter((i) => (onlyUnowned ? !ownedIds.includes(i.id) : true))
    .filter((i) => {
      const q = shopSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.type.toLowerCase().includes(q)
      );
    });
  const activeFrame = SHOP_ITEMS.find((i) => i.id === equipped.frameId);
  const activeTitle = SHOP_ITEMS.find((i) => i.id === equipped.titleId);
  const activeGlow = SHOP_ITEMS.find((i) => i.id === equipped.nameGlowId);
  const activeEffect = SHOP_ITEMS.find((i) => i.id === equipped.profileEffectId);
  const activeSoundPack = SHOP_ITEMS.find((i) => i.id === equipped.soundPackId);

  if (isShopFrozen) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 pb-28">
        <div className="rounded-3xl bg-gradient-to-br from-[#081d33] via-[#0b1526] to-[#061120] border-2 border-sky-300/45 p-8 sm:p-12 text-center shadow-2xl space-y-6">
          <Snowflake className="w-14 h-14 text-sky-300 mx-auto animate-spin" />
          <h1 className="text-3xl sm:text-5xl font-black text-white">SHOP GESCHLOSSEN</h1>
          <p className="text-lg font-black text-sky-300">GRUND: EINGEFROHEN</p>
          <Link href="/" className="inline-block px-5 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs">
            Zur Startseite
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mich-arcade-shop max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-7 bg-[#060608] bg-[radial-gradient(#ffffff16_1px,transparent_1px)] [background-size:20px_20px]">
      <style>{`
        .mich-arcade-shop .rounded-3xl,
        .mich-arcade-shop .rounded-2xl,
        .mich-arcade-shop .rounded-xl,
        .mich-arcade-shop .rounded-lg,
        .mich-arcade-shop .rounded-full {
          border-radius: 2px !important;
        }
      `}</style>

      {/* 24h Heiligabend 50% Rabatt Banner */}
      {xmasActive && (
        <div className="relative overflow-hidden bg-gradient-to-r from-[#7f1d1d] via-[#991b1b] to-[#14532d] border-[3px] border-[#facc15] shadow-[8px_8px_0_0_#facc15] p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#facc15] text-black border-2 border-black text-[11px] font-black uppercase tracking-widest">
                <span>🎅 SANTA&apos;S SECRET DROP</span>
                <span>·</span>
                <span>-{XMAS_DISCOUNT_PERCENT}% AUF ALLES</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
                🎄 Frohe Weihnachten! 50 % Rabatt im gesamten Shop!
              </h2>
              <p className="text-xs sm:text-sm font-bold text-amber-100">
                Alle Cosmetics, Themes, Sound-Packs, Boosts &amp; die Glücks-Truhe kosten heute nur die Hälfte + 3 exklusive 24h-Items!
              </p>
            </div>

            <div className="shrink-0 bg-black border-2 border-[#facc15] px-4 py-3 text-center shadow-[4px_4px_0_0_#facc15]">
              <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                Endet in (23:59 Uhr)
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-black text-white tracking-wider">
                {xmasCountdown || '--:--:--'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Hero Command Center (Neo-Brutalist Arcade Store) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 overflow-hidden bg-[#0b0b0f] border-[3px] border-white shadow-[8px_8px_0_0_#facc15] flex flex-col justify-between">
          <div className="h-3 w-full bg-[repeating-linear-gradient(45deg,#facc15,#facc15_12px,#09090b_12px,#09090b_24px)] border-b-2 border-white" />
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-5 flex-1">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-black bg-[#facc15] hover:bg-white border-2 border-white px-3 py-1.5 shadow-[3px_3px_0_0_#fff]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>INDEX</span>
                </Link>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#fa5c5c] border-2 border-white text-white text-[11px] font-black uppercase tracking-widest">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>// COIN_MARKET</span>
                </span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter text-white leading-none">
                <ScrambleText text="MICH.IO" /> <span className="text-[#facc15]"><ScrambleText text="SHOP" speedMs={36} /></span>
              </h1>
              <p className="font-mono text-xs sm:text-sm text-zinc-300 border-l-4 border-[#facc15] pl-3 max-w-2xl leading-relaxed">
                Avatar-Rahmen, Leucht-Namen, Titel, <strong>Profil-Partikel</strong>, <strong>Sound-Packs</strong>, <strong>Marvel &amp; Spiel-Themes</strong> &amp; 100 % Reopening-Bundles!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3 border-t-2 border-white/15 font-mono">
              <div className="px-4 py-2 bg-black border-2 border-[#facc15] shadow-[3px_3px_0_0_#facc15] flex items-center gap-2">
                <span className="text-xl">🪙</span>
                <div>
                  <div className="text-[10px] font-black uppercase text-zinc-400">WALLET</div>
                  <div className="text-lg font-black text-[#facc15] leading-none">{balance.toLocaleString('de-DE')}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClaimDaily}
                disabled={!canClaimDaily}
                className={`px-4 py-2.5 text-xs font-black uppercase flex items-center gap-2 border-2 border-white transition-all ${
                  canClaimDaily
                    ? 'bg-[#4ade80] hover:bg-white text-black shadow-[4px_4px_0_0_#fff] cursor-pointer'
                    : 'bg-zinc-900 text-zinc-500 border-zinc-700 cursor-not-allowed'
                }`}
            >
              <Gift className="w-4 h-4" />
              <span>{canClaimDaily ? `Daily Bonus (+${isPro ? 50 : 10} 🪙)` : 'Daily abgeholt ✓'}</span>
            </button>

            {isPro && (
              <button
                type="button"
                disabled={!canClaimProLoot}
                onClick={() => {
                  const res = claimMonthlyProLoot();
                  if (res.success) {
                    showToast('success', `🎁 PRO Monats-Loot: +${res.coinsAdded} 🪙${res.itemName ? ` & ${res.itemName}` : ''}!`);
                    refreshState();
                  }
                }}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 transition-all ${
                  canClaimProLoot
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black cursor-pointer'
                    : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>{canClaimProLoot ? 'PRO Monats-Loot' : 'PRO-Loot ✓'}</span>
              </button>
            )}
          </div>
          </div>
        </div>

        {/* Right Live Equipped Look Preview */}
        <div className="relative overflow-hidden lg:col-span-4 bg-[#0b0b0f] border-[3px] border-white p-6 shadow-[8px_8px_0_0_#22d3ee] flex flex-col justify-between gap-4">
          <ProfileParticlesOverlay effectKind={activeEffect?.effectKind} />
          <div className="relative z-10 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-zinc-400">
              Dein aktueller Look
            </span>
            <Link href="/dashboard/profile" className="text-xs font-bold text-amber-300 hover:underline">
              Profil →
            </Link>
          </div>

          <div className="relative z-10 flex items-center gap-4 bg-black/35 border border-white/10 rounded-2xl p-4">
            <div
              className={`w-16 h-16 rounded-full bg-[#222234] flex items-center justify-center text-white shrink-0 ${
                activeFrame?.frameClass || 'border border-white/20'
              }`}
            >
              <User className="w-7 h-7 text-zinc-300" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className={`text-base font-black truncate ${activeGlow?.glowClass || 'text-white'}`}>
                {activeFrame ? `${activeFrame.icon} ${activeFrame.name}` : 'Standard-Look'}
              </div>
              <div className="text-xs font-bold text-amber-300 truncate">
                {activeTitle ? `${activeTitle.icon} ${activeTitle.name}` : 'Noch kein Titel'}
              </div>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {activeEffect && (
                  <span className="text-[10px] font-bold text-sky-200 bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 rounded-full">
                    {activeEffect.icon} {activeEffect.name}
                  </span>
                )}
                {activeSoundPack && (
                  <span className="text-[10px] font-bold text-purple-200 bg-purple-500/15 border border-purple-400/30 px-2 py-0.5 rounded-full">
                    {activeSoundPack.icon} {activeSoundPack.name}
                  </span>
                )}
                {xpBoostActive && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 rounded-full">
                    <Zap className="w-2.5 h-2.5" /> 2x XP aktiv
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link
            href="/premium"
            className="relative z-10 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400/15 to-cyan-400/15 hover:from-amber-400/25 hover:to-cyan-400/25 border border-amber-400/30 text-xs font-black text-amber-200 text-center transition-all"
          >
            👑 mich.io PRO &amp; 💎 TEAM VIP ansehen →
          </Link>
        </div>
      </div>

      {/* Support-a-Creator Bar */}
      <SupportCreatorBar />

      {/* Pending Stripe Payment Claim Banner */}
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

      {/* Toast Feedback */}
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

      {/* Section Navigation (Neo-Brutalist Folder Tabs) */}
      <div className="flex flex-wrap items-center gap-2.5 border-b-[3px] border-white pb-3 font-mono">
        {[
          { id: 'all' as const, label: 'ALLES' },
          { id: 'coins' as const, label: `COIN_PACKS [${COIN_PACKS.length}]` },
          { id: 'mystery' as const, label: 'MYSTERY_BOX' },
          { id: 'cosmetics' as const, label: `ITEMS [${filteredItems.length}]` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSectionTab(tab.id)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              sectionTab === tab.id
                ? 'bg-gradient-to-r from-[#fa5c5c] to-amber-500 text-white shadow-lg'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. Coin Bundles */}
      {(sectionTab === 'all' || sectionTab === 'coins') && (
        <section className="bg-[#141420]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl">
          <div className="rounded-2xl bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-amber-500/20 border border-emerald-400/40 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-black text-white">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-black text-[10px] uppercase">
                🎁 -100 % REOPENING
              </span>
              <span>Alle 5 Echtgeld-Bundles gibt es jetzt 1× mit 100 % Rabatt gratis!</span>
            </div>
            <span className="text-[11px] font-bold text-emerald-200 shrink-0">
              {claimedFreePackIds.length} / {COIN_PACKS.length} abgeholt
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-indigo-400" />
                <span>MichCoins aufladen</span>
              </h2>
              <p className="text-xs text-zinc-400">
                5 Pakete von 1,14 € bis 22,99 € – sichere Bezahlung über Stripe.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full self-start">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Powered by Stripe</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {COIN_PACKS.map((pack) => {
              const isBuying = buyingPackId === pack.id;
              const canClaimFree = !claimedFreePackIds.includes(pack.id);
              const eventActive = saleEvent.enabled && saleEvent.discountPercent > 0;
              const finalCents = eventActive
                ? Math.max(50, Math.round(pack.priceCents * (1 - saleEvent.discountPercent / 100)))
                : pack.priceCents;
              const totalDisplay = `${(finalCents / 100).toFixed(2).replace('.', ',')} €`;
              const totalCoins = pack.coins;

              return (
                <div
                  key={pack.id}
                  className="relative rounded-2xl border border-white/10 bg-black/35 p-4 flex flex-col justify-between gap-4 hover:border-white/25 transition-all"
                >
                  {pack.badge && (
                    <span className="absolute -top-2.5 right-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full">
                      {pack.badge}
                    </span>
                  )}

                  <div className="space-y-2 pt-1">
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
                          <span className="text-lg font-black text-white">{totalDisplay}</span>
                        )}
                      </div>
                    </div>
                    <h3 className="font-extrabold text-white text-sm">{pack.name}</h3>
                    <div className="text-base font-black text-amber-300">
                      {totalCoins.toLocaleString('de-DE')} 🪙
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{pack.description}</p>
                  </div>

                  {canClaimFree ? (
                    <button
                      type="button"
                      onClick={() => handleClaimFreePack(pack)}
                      className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-black font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Gratis abholen (0,00 €)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBuyCoinPack(pack)}
                      disabled={!!buyingPackId}
                      className="w-full py-2.5 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isBuying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                      <span>Kaufen ({totalDisplay})</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 1B. Santa's Secret Drop (24h Exclusive) */}
      {xmasActive && secretDropItems.length > 0 && (
        <section className="relative overflow-hidden bg-gradient-to-br from-[#2b0c0c] via-[#17121b] to-[#0b2217] border-[3px] border-[#facc15] p-6 sm:p-8 shadow-[8px_8px_0_0_#ef4444] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#facc15]/30 pb-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-red-600 text-white border-2 border-[#facc15] text-[10px] font-black uppercase tracking-widest">
                <span>🔥 NUR HEUTE · 24.12.2026</span>
                <span>·</span>
                <span>LIMITIERT</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-black uppercase text-white tracking-tight">
                🎅 Santa&apos;s Secret Drop (3 exklusive Items)
              </h2>
              <p className="text-xs sm:text-sm text-amber-100/90">
                Diese 3 Heiligabend-Items verschwinden heute um <strong>23:59 Uhr</strong> — und sind direkt mit <strong>-50 % Rabatt</strong>!
              </p>
            </div>
            <div className="font-mono text-xs font-black px-3.5 py-2 bg-black border-2 border-[#facc15] text-[#facc15] shrink-0">
              ⏰ {xmasCountdown || '24H ONLY'}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {secretDropItems.map((item) => {
              const effectivePrice = getEffectiveShopPrice(item);
              const isOwned = ownedIds.includes(item.id);
              const isEquipped =
                (item.type === 'frame' && equipped.frameId === item.id) ||
                (item.type === 'profile_effect' && equipped.profileEffectId === item.id) ||
                (item.type === 'sound_pack' && equipped.soundPackId === item.id);
              const canAfford = balance >= effectivePrice;

              return (
                <div
                  key={item.id}
                  className={`relative bg-[#0f0c14] border-2 p-5 flex flex-col justify-between gap-4 shadow-[5px_5px_0_0_#facc15] ${
                    isEquipped ? 'border-emerald-400' : 'border-[#facc15]'
                  }`}
                >
                  <div className="absolute -top-3 left-4 px-2.5 py-0.5 bg-red-600 border-2 border-[#facc15] text-white text-[10px] font-black uppercase tracking-wider">
                    🎅 NUR HEUTE · -50%
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-amber-400/20 border border-amber-400/50 text-amber-300">
                        HEILIGABEND 2026
                      </span>
                      <div className="flex items-center gap-1.5 font-mono">
                        <span className="text-xs text-zinc-500 line-through">{item.price}</span>
                        <span className="text-xs font-black text-black bg-[#facc15] px-2 py-0.5 border border-black">
                          {effectivePrice} 🪙
                        </span>
                      </div>
                    </div>

                    <div className="h-24 bg-black/50 border border-white/10 flex items-center justify-center p-4 overflow-hidden relative">
                      {item.type === 'frame' && (
                        <div className={`w-16 h-16 rounded-full bg-[#222234] flex items-center justify-center text-3xl ${item.frameClass}`}>
                          {item.icon}
                        </div>
                      )}
                      {item.type === 'profile_effect' && (
                        <div className="relative w-full h-full bg-[#0d111a] border border-amber-300/30 flex items-center justify-center overflow-hidden">
                          <ProfileParticlesOverlay effectKind={item.effectKind} />
                          <span className="relative z-10 text-xs font-black text-amber-200 px-3 py-1 bg-black/70 border border-amber-300/40">
                            {item.icon} LIVE-EFFEKTE
                          </span>
                        </div>
                      )}
                      {item.type === 'sound_pack' && (
                        <button
                          type="button"
                          onClick={() => playCoinSound(item.soundPackId)}
                          className="px-4 py-2 bg-red-600/30 hover:bg-red-600/50 border-2 border-[#facc15] text-amber-100 font-black text-xs flex items-center gap-2 cursor-pointer transition-all"
                        >
                          <Volume2 className="w-4 h-4 text-[#facc15]" />
                          <span>{item.icon} Glöckchen anhören</span>
                        </button>
                      )}
                    </div>

                    <div>
                      <h3 className="font-black text-white text-base">{item.name}</h3>
                      <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{item.description}</p>
                    </div>
                  </div>

                  {!isOwned ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleBuy(item)}
                        disabled={!canAfford}
                        className={`flex-1 py-2.5 font-black uppercase tracking-wider text-xs border-2 cursor-pointer transition-all ${
                          canAfford
                            ? 'bg-[#facc15] hover:bg-amber-300 text-black border-black shadow-[3px_3px_0_0_#ef4444]'
                            : 'bg-white/5 text-zinc-500 border-white/10 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? `Jetzt · ${effectivePrice} 🪙` : `Zu wenig (${effectivePrice} 🪙)`}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCartItem(item.id)}
                        title="In den Warenkorb (ab 3 Items -15 %)"
                        className={`px-3 py-2.5 font-black text-xs border-2 cursor-pointer shrink-0 ${
                          cartIds.includes(item.id)
                            ? 'bg-emerald-500 text-black border-black'
                            : 'bg-black text-white border-[#facc15] hover:bg-[#facc15] hover:text-black'
                        }`}
                      >
                        {cartIds.includes(item.id) ? '✓' : '+ 🛒'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleEquip(item)}
                      disabled={isEquipped}
                      className={`w-full py-2.5 font-black uppercase tracking-wider text-xs border-2 cursor-pointer ${
                        isEquipped
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400'
                          : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                      }`}
                    >
                      {isEquipped ? '✓ Ausgerüstet' : 'Ausrüsten'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 1C. Public Creator Bundles */}
      {bundles.length > 0 && (sectionTab === 'all' || sectionTab === 'cosmetics') && (
        <section className="rounded-2xl bg-[#131320] border-[3px] border-[#38bdf8] p-6 sm:p-8 shadow-[8px_8px_0_0_#38bdf8] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/10 pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#38bdf8] text-black text-[10px] font-black uppercase tracking-widest border border-black mb-1">
                💳 CREATOR-BUNDLES
              </span>
              <h2 className="text-2xl font-black text-white uppercase tracking-tight">
                Spiele-Pakete zum Rabattpreis
              </h2>
            </div>
            <Link
              href="/dashboard?tab=bundles"
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 border-2 border-white/20 text-xs font-black text-white"
            >
              + Eigenes Bundle erstellen
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {bundles.map((b) => {
              const ownedAll = ownsAllGamesInBundle(b);
              const canAfford = balance >= b.priceCoins;
              const titles = b.gameIds
                .map((id) => gamesList.find((g) => g.id === id)?.title)
                .filter(Boolean)
                .join(' · ');

              return (
                <div
                  key={b.id}
                  className="bg-[#0b0b14] border-2 border-white/20 p-5 flex flex-col justify-between gap-4 shadow-[4px_4px_0_0_#38bdf8]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-sky-500/20 text-sky-300 border border-sky-400/40">
                        {b.gameIds.length} SPIELE · -{b.discountPercent}%
                      </span>
                      <span className="text-[11px] font-bold text-zinc-400">
                        von @{b.creatorUsername}
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-white">{b.title}</h3>
                    <p className="text-xs text-zinc-300 leading-relaxed">{b.description}</p>
                    {titles && (
                      <div className="text-[11px] font-bold text-sky-200/90 pt-1">
                        Enthalten: {titles}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-white/10">
                    <div className="flex items-baseline justify-between font-mono">
                      <span className="text-xs text-zinc-500 line-through">
                        {b.originalPriceCoins.toLocaleString('de-DE')} 🪙
                      </span>
                      <span className="text-lg font-black text-[#facc15]">
                        {b.priceCoins.toLocaleString('de-DE')} 🪙
                      </span>
                    </div>
                    {ownedAll ? (
                      <div className="w-full py-2.5 text-center text-xs font-black bg-emerald-500/20 text-emerald-300 border-2 border-emerald-400/50">
                        ✓ Alle Spiele im Besitz
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBuyBundle(b)}
                        disabled={!canAfford || buyingBundleId === b.id}
                        className={`w-full py-2.5 font-black uppercase tracking-wider text-xs border-2 cursor-pointer ${
                          canAfford
                            ? 'bg-[#38bdf8] hover:bg-sky-300 text-black border-black'
                            : 'bg-white/5 text-zinc-500 border-white/10 cursor-not-allowed'
                        }`}
                      >
                        {buyingBundleId === b.id
                          ? 'Wird freigeschaltet...'
                          : canAfford
                          ? `Bundle kaufen (${b.priceCoins.toLocaleString('de-DE')} 🪙)`
                          : `Zu wenig Coins (${b.priceCoins.toLocaleString('de-DE')} 🪙)`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Mystery Box */}
      {(sectionTab === 'all' || sectionTab === 'mystery') && (
        <section className="rounded-3xl bg-gradient-to-r from-[#23153c] via-[#1c162e] to-[#171828] border border-fuchsia-500/30 p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/30 text-fuchsia-300 text-[11px] font-black uppercase">
              <PackageOpen className="w-3.5 h-3.5" />
              <span>{xmasActive ? 'Mystery Loot · -50% XMAS' : 'Mystery Loot'}</span>
            </span>
            <h2 className="text-2xl font-black text-white">
              🎁 Die Glücks-Truhe ({xmasActive ? <><span className="line-through text-zinc-500 text-lg mr-1.5">100</span><span className="text-[#facc15]">50 🪙</span></> : '100 🪙'})
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300">
              Gewinne zufällige Cosmetics oder den +500 🪙 Mega-Jackpot!
            </p>
            {boxResult && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-xs font-black">
                <span>{boxResult.rewardIcon}</span>
                <span>{boxResult.rewardTitle}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleOpenBox}
            disabled={isOpeningBox || balance < mysteryBoxPrice}
            className={`px-6 py-3.5 rounded-2xl font-black text-sm shrink-0 flex items-center gap-2 transition-all ${
              balance >= mysteryBoxPrice
                ? 'bg-gradient-to-r from-fuchsia-500 to-amber-500 hover:brightness-110 text-white shadow-xl cursor-pointer'
                : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
            }`}
          >
            <Gift className="w-5 h-5" />
            <span>{isOpeningBox ? 'Öffne...' : `Truhe öffnen (${mysteryBoxPrice} 🪙)`}</span>
          </button>
        </section>
      )}

      {/* 3. Neue Shop Items Übersicht (Suche, Filter & Katalog) */}
      {(sectionTab === 'all' || sectionTab === 'cosmetics') && (
        <section className="space-y-5">
          {/* Command Filter Box */}
          <div className="bg-[#0e0e18] border-[3px] border-white shadow-[7px_7px_0_0_#facc15] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-black uppercase text-white tracking-tight">
                  🛍️ Shop-Katalog Übersicht
                </h2>
                <p className="text-xs text-zinc-400">
                  Lege 3+ Items in den Warenkorb für automatisch <strong className="text-[#facc15]">-15 % Extra-Rabatt</strong>!
                </p>
              </div>
              <span className="font-mono text-xs font-black px-3 py-1 bg-[#facc15] text-black border-2 border-black">
                {filteredItems.length} / {catalogItems.length} ITEMS
              </span>
            </div>

            {/* Search + Quick Toggles */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
              <input
                type="text"
                value={shopSearch}
                onChange={(e) => setShopSearch(e.target.value)}
                placeholder="🔍 Suche nach Rahmen, Theme, Titel, Sound..."
                className="lg:col-span-5 px-4 py-2.5 bg-black border-2 border-white/25 focus:border-[#facc15] outline-none text-sm text-white font-semibold"
              />

              <div className="lg:col-span-4 flex flex-wrap gap-1.5 font-mono">
                {(['all', 'bronze', 'silver', 'gold', 'platinum'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRarityFilter(r)}
                    className={`px-2.5 py-2 text-[10px] font-black uppercase border-2 cursor-pointer ${
                      rarityFilter === r
                        ? 'bg-white text-black border-black'
                        : 'bg-black text-zinc-300 border-white/20 hover:border-white'
                    }`}
                  >
                    {r === 'all' ? 'Alle' : r}
                  </button>
                ))}
              </div>

              <div className="lg:col-span-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setOnlyAffordable((v) => !v)}
                  className={`px-2.5 py-2 text-[10px] font-black uppercase border-2 cursor-pointer ${
                    onlyAffordable
                      ? 'bg-emerald-500 text-black border-black'
                      : 'bg-black text-zinc-300 border-white/20 hover:border-white'
                  }`}
                >
                  {onlyAffordable ? '✓ Bezahlbar' : 'Bezahlbar'}
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyUnowned((v) => !v)}
                  className={`px-2.5 py-2 text-[10px] font-black uppercase border-2 cursor-pointer ${
                    onlyUnowned
                      ? 'bg-sky-400 text-black border-black'
                      : 'bg-black text-zinc-300 border-white/20 hover:border-white'
                  }`}
                >
                  {onlyUnowned ? '✓ Offen' : 'Nicht im Besitz'}
                </button>
              </div>
            </div>

            {/* Category Tabs with Live Counts */}
            <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t-2 border-white/10 pb-1">
              {[
                { id: 'all' as const, label: 'Alle Items', icon: Sparkles },
                { id: 'frame' as const, label: 'Avatar-Rahmen', icon: Crown },
                { id: 'name_glow' as const, label: 'Leucht-Namen', icon: Wand2 },
                { id: 'title' as const, label: 'Titel', icon: Coins },
                { id: 'profile_effect' as const, label: 'Partikel', icon: Sparkles },
                { id: 'sound_pack' as const, label: 'Sounds', icon: Volume2 },
                { id: 'game_theme' as const, label: 'Spiel-Themes', icon: ShoppingBag },
                { id: 'gadget' as const, label: 'Gadgets', icon: Tv },
                { id: 'boost' as const, label: 'Boosts', icon: Rocket },
              ].map((t) => {
                const Icon = t.icon;
                const count =
                  t.id === 'all'
                    ? catalogItems.length
                    : catalogItems.filter((i) => i.type === t.id).length;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilter(t.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-black uppercase border-2 whitespace-nowrap cursor-pointer transition-all ${
                      filter === t.id
                        ? 'bg-[#fa5c5c] border-white text-white shadow-[3px_3px_0_0_#fff]'
                        : 'bg-black border-white/20 text-zinc-300 hover:border-white hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                    <span className={`font-mono text-[10px] px-1.5 py-0.5 ${filter === t.id ? 'bg-black/30' : 'bg-white/10'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="bg-[#0e0e18] border-2 border-white/20 p-10 text-center space-y-3">
              <p className="text-sm font-black text-white">Keine Shop-Items für diese Filter gefunden.</p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setRarityFilter('all');
                  setShopSearch('');
                  setOnlyAffordable(false);
                  setOnlyUnowned(false);
                }}
                className="px-4 py-2 bg-[#facc15] text-black font-black text-xs uppercase border-2 border-black cursor-pointer"
              >
                Alle Filter zurücksetzen
              </button>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredItems.map((item) => {
              const isOwned = ownedIds.includes(item.id);
              const isEquipped =
                (item.type === 'frame' && equipped.frameId === item.id) ||
                (item.type === 'title' && equipped.titleId === item.id) ||
                (item.type === 'name_glow' && equipped.nameGlowId === item.id) ||
                (item.type === 'profile_effect' && equipped.profileEffectId === item.id) ||
                (item.type === 'sound_pack' && equipped.soundPackId === item.id);
              const rarity = RARITY_CONFIG[item.rarity];
              const effectivePrice = getEffectiveShopPrice(item);
              const canAfford = balance >= effectivePrice;

              return (
                <div
                  key={item.id}
                  className={`relative rounded-3xl bg-[#181826] border p-6 flex flex-col justify-between gap-5 shadow-xl ${
                    isEquipped
                      ? 'border-emerald-400/60'
                      : xmasActive
                      ? 'border-red-500/50'
                      : item.discountBadge
                      ? 'border-rose-500/40'
                      : 'border-white/10'
                  }`}
                >
                  {(xmasActive || item.discountBadge) && (
                    <div className="absolute -top-3 left-5 px-3 py-0.5 rounded-full bg-gradient-to-r from-red-600 to-amber-500 text-white text-[10px] font-black">
                      {xmasActive ? '🎄 XMAS -50%' : item.discountBadge}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span
                        style={{ color: rarity.color }}
                        className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${rarity.bg} ${rarity.border}`}
                      >
                        {rarity.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {xmasActive && (
                          <span className="text-[11px] font-bold text-zinc-500 line-through">
                            {item.price}
                          </span>
                        )}
                        <span className="text-xs font-black text-amber-300 bg-amber-400/10 border border-amber-400/20 px-2.5 py-0.5 rounded-full">
                          {effectivePrice} 🪙
                        </span>
                      </div>
                    </div>

                    <div className="h-24 rounded-2xl bg-black/40 border border-white/5 flex items-center justify-center p-4 overflow-hidden">
                      {item.type === 'frame' && (
                        <div className={`w-16 h-16 rounded-full bg-[#222234] flex items-center justify-center text-2xl ${item.frameClass}`}>
                          {item.icon}
                        </div>
                      )}
                      {item.type === 'name_glow' && (
                        <span className={`text-xl font-black ${item.glowClass || 'text-white'}`}>@DeinName</span>
                      )}
                      {item.type === 'title' && (
                        <span
                          style={{
                            color: item.badgeColor || '#fff',
                            borderColor: `${item.badgeColor || '#fff'}50`,
                            backgroundColor: `${item.badgeColor || '#fff'}15`,
                          }}
                          className="px-4 py-1.5 rounded-full border font-extrabold text-sm flex items-center gap-2"
                        >
                          <span>{item.icon}</span>
                          <span>{item.name}</span>
                        </span>
                      )}
                      {item.type === 'game_theme' && (
                        <div
                          style={{
                            backgroundColor: item.previewBg || '#12121d',
                            borderColor: item.previewAccent || '#38bdf8',
                          }}
                          className="w-full h-full rounded-xl border-2 flex items-center justify-center gap-2 px-3"
                        >
                          <span className="text-xl">{item.icon}</span>
                          <span style={{ color: item.previewAccent || '#fff' }} className="text-xs font-black">
                            SPIEL-HINTERGRUND
                          </span>
                        </div>
                      )}
                      {item.type === 'gadget' && (
                        <span className="text-2xl">{item.icon}</span>
                      )}
                      {item.type === 'boost' && (
                        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black text-xs">
                          🚀 24h SPOTLIGHT
                        </span>
                      )}
                      {item.type === 'profile_effect' && (
                        <div className="relative w-full h-full rounded-xl bg-[#11111e] border border-white/10 flex items-center justify-center overflow-hidden">
                          <ProfileParticlesOverlay effectKind={item.effectKind} />
                          <span className="relative z-10 text-xs font-black text-white px-3 py-1 rounded-full bg-black/55 border border-white/15">
                            {item.icon} LIVE-PARTIKEL
                          </span>
                        </div>
                      )}
                      {item.type === 'sound_pack' && (
                        <button
                          type="button"
                          onClick={() => playCoinSound(item.soundPackId)}
                          className="px-4 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/35 text-purple-100 font-black text-xs flex items-center gap-2 cursor-pointer transition-all"
                        >
                          <Volume2 className="w-4 h-4 text-purple-300" />
                          <span>{item.icon} Sound anhören</span>
                        </button>
                      )}
                    </div>

                    <div>
                      <h3 className="font-black text-white text-base">{item.name}</h3>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{item.description}</p>
                    </div>
                  </div>

                  {item.type === 'boost' ? (
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <select
                        value={selectedBoostSlug}
                        onChange={(e) => setSelectedBoostSlug(e.target.value)}
                        className="w-full bg-[#11111a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                      >
                        {gamesList.map((g) => (
                          <option key={g.id} value={g.slug}>
                            {g.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleBuy(item)}
                        disabled={!canAfford || boostedSlugs.includes(selectedBoostSlug)}
                        className="w-full py-2.5 rounded-xl font-black text-xs bg-amber-400 hover:bg-amber-300 text-black cursor-pointer disabled:opacity-40"
                      >
                        {boostedSlugs.includes(selectedBoostSlug) ? 'Bereits geboostet ✓' : `Spiel boosten (${effectivePrice} 🪙)`}
                      </button>
                    </div>
                  ) : !isOwned ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleBuy(item)}
                        disabled={!canAfford}
                        className={`flex-1 py-2.5 rounded-xl font-extrabold text-xs cursor-pointer ${
                          canAfford
                            ? 'bg-[#fa5c5c] hover:bg-[#e04848] text-white'
                            : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? `Kaufen · ${effectivePrice} 🪙` : `Zu wenig (${effectivePrice} 🪙)`}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCartItem(item.id)}
                        title="In den Warenkorb (ab 3 Items -15 % Extra-Rabatt)"
                        className={`px-3 py-2.5 rounded-xl font-black text-xs border-2 cursor-pointer shrink-0 transition-all ${
                          cartIds.includes(item.id)
                            ? 'bg-emerald-500 text-black border-emerald-300'
                            : 'bg-black/60 text-zinc-200 border-white/20 hover:border-[#facc15] hover:text-[#facc15]'
                        }`}
                      >
                        {cartIds.includes(item.id) ? '✓ Korb' : '+ 🛒'}
                      </button>
                    </div>
                  ) : item.type === 'game_theme' ? (
                    <Link
                      href="/dashboard"
                      className="w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    >
                      <Check className="w-4 h-4" />
                      <span>Freigeschaltet · Im Editor nutzen →</span>
                    </Link>
                  ) : item.type === 'gadget' ? (
                    <div className="w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      <Check className="w-4 h-4" />
                      <span>Freigeschaltet ✓</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleEquip(item)}
                      disabled={isEquipped}
                      className={`w-full py-2.5 rounded-xl font-extrabold text-xs cursor-pointer ${
                        isEquipped
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-white/10 hover:bg-white/20 text-white'
                      }`}
                    >
                      {isEquipped ? '✓ Ausgerüstet' : 'Ausrüsten'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Floating Cart Button */}
      {cartPricing.items.length > 0 && (
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 px-5 py-3.5 bg-[#facc15] hover:bg-amber-300 text-black border-[3px] border-black shadow-[6px_6px_0_0_#fa5c5c] font-black uppercase tracking-wider text-xs cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Warenkorb ({cartPricing.items.length})</span>
          <span className="font-mono bg-black text-[#facc15] px-2 py-0.5">
            {cartPricing.total} 🪙
          </span>
          {cartPricing.discountPercent > 0 && (
            <span className="bg-red-600 text-white px-2 py-0.5 text-[10px]">
              -{cartPricing.discountPercent}%
            </span>
          )}
        </button>
      )}

      {/* Shopping Cart Drawer / Modal */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[#0f0f1a] border-[3px] border-[#facc15] shadow-[10px_10px_0_0_#fa5c5c] p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-white/15 pb-3">
              <div>
                <h3 className="text-xl font-black uppercase text-white flex items-center gap-2">
                  <span>🛒 Warenkorb</span>
                  <span className="text-xs px-2 py-0.5 bg-[#facc15] text-black">
                    {cartPricing.items.length}
                  </span>
                </h3>
                <p className="text-[11px] font-bold text-amber-300 mt-0.5">
                  {cartPricing.items.length >= CART_BUNDLE_MIN_ITEMS
                    ? `✓ Bundle-Rabatt aktiv! Du sparst -${CART_BUNDLE_DISCOUNT_PERCENT} % (-${cartPricing.discountAmount} 🪙)!`
                    : `Noch ${CART_BUNDLE_MIN_ITEMS - cartPricing.items.length} Item(s) hinzufügen für -${CART_BUNDLE_DISCOUNT_PERCENT} % Extra-Rabatt!`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white font-black text-sm border border-white/20 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Discount Progress Bar */}
            <div className="w-full h-2.5 bg-black border border-white/20 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#fa5c5c] to-emerald-400 transition-all"
                style={{
                  width: `${Math.min(100, (cartPricing.items.length / CART_BUNDLE_MIN_ITEMS) * 100)}%`,
                }}
              />
            </div>

            {cartPricing.items.length === 0 ? (
              <p className="text-sm text-zinc-400 text-center py-6">Dein Warenkorb ist leer.</p>
            ) : (
              <>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {cartPricing.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 bg-black/50 border border-white/15 p-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl">{item.icon}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">{item.name}</div>
                          <div className="text-[10px] text-amber-300 font-mono font-bold">
                            {getEffectiveShopPrice(item)} 🪙
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCartItem(item.id)}
                        className="px-2 py-1 text-xs font-black text-red-300 hover:bg-red-500/20 border border-red-400/30 cursor-pointer"
                      >
                        Entfernen
                      </button>
                    </div>
                  ))}
                </div>

                <div className="border-t-2 border-white/15 pt-3 space-y-1.5 font-mono text-xs">
                  <div className="flex justify-between text-zinc-400">
                    <span>Zwischensumme</span>
                    <span>{cartPricing.subtotal} 🪙</span>
                  </div>
                  {cartPricing.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-300 font-black">
                      <span>Bundle-Rabatt (-{cartPricing.discountPercent}%)</span>
                      <span>-{cartPricing.discountAmount} 🪙</span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline text-base font-black text-white pt-1">
                    <span>Gesamt</span>
                    <span className="text-[#facc15]">{cartPricing.total} 🪙</span>
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Dein Wallet: <strong className={balance >= cartPricing.total ? 'text-emerald-300' : 'text-red-300'}>{balance.toLocaleString('de-DE')} 🪙</strong>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={clearCart}
                    className="px-4 py-3 bg-white/10 hover:bg-white/20 text-zinc-200 font-black text-xs uppercase border-2 border-white/20 cursor-pointer"
                  >
                    Leeren
                  </button>
                  <button
                    type="button"
                    onClick={handleCheckoutCart}
                    disabled={balance < cartPricing.total}
                    className="flex-1 py-3 bg-[#facc15] hover:bg-amber-300 disabled:bg-white/10 disabled:text-zinc-500 text-black font-black uppercase tracking-wider text-xs border-2 border-black shadow-[4px_4px_0_0_#fff] cursor-pointer disabled:cursor-not-allowed"
                  >
                    {balance >= cartPricing.total
                      ? `Alle kaufen · ${cartPricing.total} 🪙`
                      : `Zu wenig Coins (${cartPricing.total} 🪙)`}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
