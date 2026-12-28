'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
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
import {
  isDoomsdayEventExpired,
  recordCreatorPurchaseSupport,
} from '@/lib/creatorCodeStore';
import {
  GameBundle,
  fetchAllBundles,
  ownsAllGamesInBundle,
  purchaseBundleWithCoins,
} from '@/lib/bundlesStore';
import SupportCreatorBar from '@/components/SupportCreatorBar';
import ShopEventCountdowns from '@/components/ShopEventCountdowns';
import WinterfestVaultSection from '@/components/WinterfestVaultSection';
import MineblockWave3ShopSection from '@/components/MineblockWave3ShopSection';
import { isSilvesterShopActive } from '@/lib/silvesterEventStore';
import {
  BANK_VIP_TIERS,
  getBankState,
} from '@/lib/bankStore';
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
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  Tv,
  Wand2,
  PackageOpen,
  Volume2,
  Search,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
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
  const [vaultBalance, setVaultBalance] = useState(0);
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
  const [featuredIndex, setFeaturedIndex] = useState(0);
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
    setVaultBalance(getBankState().vaultBalance);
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
    window.addEventListener('mich-bank-updated', handleUpdate);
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
          showToast('success', `Zahlung erfolgreich! +${totalCoinsAdded} MichCoins gutgeschrieben!`);
          refreshState();
        }
      } else if (realItemParam === 'rm-vip-box') {
        const { rewardText } = grantVipBoxReward();
        showToast('success', `VIP-Glücks-Truhe geöffnet: ${rewardText}!`);
        refreshState();
      } else if (realItemParam === 'rm-mythic-frame') {
        grantMythicFrameReward();
        showToast('success', 'Diamant-Mythic-Rahmen freigeschaltet & ausgerüstet (+150 Coins)!');
        refreshState();
      } else if (realItemParam === 'rm-game-slot') {
        const totalExtra = addExtraGameSlots(1);
        showToast('success', `+1 Entwickler Game-Slot freigeschaltet (Extra-Slots: ${totalExtra})!`);
        refreshState();
      } else if (realItemParam === 'rm-spotlight-boost') {
        const slugToBoost = localStorage.getItem('mich_pending_spotlight_slug') || '';
        if (slugToBoost) grantSpotlightBoostPaid(slugToBoost);
        showToast('success', 'Startseiten-Spotlight aktiviert!');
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
      window.removeEventListener('mich-bank-updated', handleUpdate);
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
    showToast('success', `100 % Reopening-Rabatt! +${pack.coins} MichCoins gratis erhalten!`);
    recordCreatorPurchaseSupport(supabase, pack.coins);
    refreshState();
  };

  const handleClaimDaily = () => {
    const res = claimDailyCoins();
    if (res.success) {
      showToast('success', `Täglicher Bonus abgeholt! +${res.amount} MichCoins erhalten!`);
      refreshState();
    } else {
      showToast('error', 'Du hast deinen täglichen Bonus heute schon abgeholt!');
    }
  };

  const getMissingBankTier = (item: ShopItem) => {
    if (!item.requiredBankTier) return null;
    const req = BANK_VIP_TIERS.find((t) => t.id === item.requiredBankTier);
    if (!req) return null;
    return vaultBalance >= req.minVault ? null : req;
  };

  const handleBuy = (item: ShopItem) => {
    const missingTier = getMissingBankTier(item);
    if (missingTier) {
      showToast(
        'error',
        `🔒 Für "${item.name}" brauchst du die ${missingTier.name} (${missingTier.minVault.toLocaleString('de-DE')} 🪙 im /bank Tresor)!`
      );
      return;
    }
    if (item.type === 'boost') {
      if (!selectedBoostSlug) {
        showToast('error', 'Bitte wähle zuerst ein Spiel zum Boosten aus!');
        return;
      }
      const effectivePrice = getEffectiveShopPrice(item);
      const res = boostGame(selectedBoostSlug);
      if (res.success) {
        const gTitle = gamesList.find((g) => g.slug === selectedBoostSlug)?.title || selectedBoostSlug;
        showToast('success', `"${gTitle}" ist jetzt für 24h geboostet!`);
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
      showToast('success', `"${item.name}" freigeschaltet!`);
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
          `Bundle "${bundle.title}" gekauft! ${res.unlockedCount ?? bundle.gameIds.length} Spiel(e) freigeschaltet!`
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
    showToast('success', `"${item.name}" ausgerüstet!`);
    refreshState();
  };

  const toggleCartItem = (itemId: string) => {
    const targetItem = SHOP_ITEMS.find((i) => i.id === itemId);
    if (targetItem) {
      const missingTier = getMissingBankTier(targetItem);
      if (missingTier) {
        showToast(
          'error',
          `🔒 ${missingTier.name} nötig (${missingTier.minVault.toLocaleString('de-DE')} 🪙 in /bank)!`
        );
        return;
      }
    }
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
          ? `${res.count} Items gekauft! (${res.discountAmount} MichCoins Bundle-Rabatt gespart!)`
          : `${res.count} Item(s) erfolgreich gekauft!`
      );
    } else {
      showToast('error', res.error || 'Warenkorb-Kauf fehlgeschlagen.');
    }
  };

  const handleOpenBox = () => {
    if (isOpeningBox) return;
    const boxPrice = getEffectiveMysteryBoxPrice();
    if (balance < boxPrice) {
      showToast('error', `Du brauchst mindestens ${boxPrice} MichCoins für die Glücks-Truhe!`);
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
  const doomExpired = isDoomsdayEventExpired();
  const silvesterShopActive = isSilvesterShopActive();
  const catalogItems = SHOP_ITEMS.filter(
    (i) =>
      !i.realMoneyOnly &&
      !i.exclusiveFor &&
      !i.limitedXmasOnly &&
      !i.isWinterfestVault &&
      !i.isMineblockWave3 &&
      (!i.isDoomEvent || !doomExpired) &&
      (!i.isSilvesterEvent || silvesterShopActive)
  );
  const featuredItems = [
    ...secretDropItems,
    ...catalogItems.filter((i) =>
      ['theme-tokyo-neon', 'frame-glitch-rgb', 'theme-marvel', 'glow-aurora', 'title-og-2026'].includes(i.id)
    ),
  ].slice(0, 5);
  const activeFeatured = featuredItems[featuredIndex % Math.max(1, featuredItems.length)] || catalogItems[0];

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

  if (isShopFrozen) {
    return (
      <div className="min-h-screen bg-[#1b2838] flex items-center justify-center px-4 py-20">
        <div className="max-w-lg w-full bg-[#16202d] border border-[#66c0f4]/40 p-10 text-center space-y-5 shadow-2xl">
          <Snowflake className="w-12 h-12 text-[#66c0f4] mx-auto animate-spin" />
          <h1 className="text-3xl font-black text-white">SHOP GESCHLOSSEN</h1>
          <p className="text-sm font-bold text-[#66c0f4]">GRUND: EINGEFROREN</p>
          <Link href="/" className="inline-block px-5 py-2.5 bg-[#2a475e] hover:bg-[#3d6c8e] text-white font-bold text-xs">
            Zur Startseite
          </Link>
        </div>
      </div>
    );
  }

  const renderItemPreview = (item: ShopItem, large = false) => {
    const h = large ? 'h-56 sm:h-64' : 'h-28';
    return (
      <div className={`${h} w-full bg-[#0f1722] border border-[#2a475e] flex items-center justify-center p-4 overflow-hidden relative`}>
        {item.type === 'frame' && (
          <div className={`${large ? 'w-28 h-28 text-5xl' : 'w-16 h-16 text-2xl'} rounded-full bg-[#1b2838] flex items-center justify-center ${item.frameClass}`}>
            {item.icon}
          </div>
        )}
        {item.type === 'name_glow' && (
          <span className={`${large ? 'text-3xl sm:text-4xl' : 'text-lg'} font-black ${item.glowClass || 'text-white'}`}>
            @DeinName
          </span>
        )}
        {item.type === 'title' && (
          <span
            style={{
              color: item.badgeColor || '#fff',
              borderColor: `${item.badgeColor || '#fff'}60`,
              backgroundColor: `${item.badgeColor || '#fff'}1a`,
            }}
            className={`${large ? 'px-6 py-2.5 text-lg' : 'px-3 py-1 text-xs'} border font-extrabold flex items-center gap-2`}
          >
            <span>{item.icon}</span>
            <span>{item.name}</span>
          </span>
        )}
        {item.type === 'game_theme' && (
          <div
            style={{
              backgroundColor: item.previewBg || '#12121d',
              borderColor: item.previewAccent || '#66c0f4',
            }}
            className="w-full h-full border-2 flex flex-col items-center justify-center gap-1.5 px-3"
          >
            <span className={large ? 'text-5xl' : 'text-2xl'}>{item.icon}</span>
            <span style={{ color: item.previewAccent || '#fff' }} className={`${large ? 'text-sm' : 'text-[10px]'} font-black uppercase tracking-wider`}>
              Spiel-Theme
            </span>
          </div>
        )}
        {item.type === 'gadget' && (
          <span className={large ? 'text-6xl' : 'text-3xl'}>{item.icon}</span>
        )}
        {item.type === 'boost' && (
          <span className={`${large ? 'px-5 py-2 text-base' : 'px-3 py-1 text-[10px]'} bg-[#4c6b22] text-[#a4d007] font-black uppercase tracking-wider`}>
            24h Spotlight
          </span>
        )}
        {item.type === 'profile_effect' && (
          <div className="relative w-full h-full bg-[#111923] flex items-center justify-center overflow-hidden">
            <ProfileParticlesOverlay effectKind={item.effectKind} />
            <span className="relative z-10 text-xs font-black text-white px-3 py-1 bg-black/60 border border-white/15">
              {item.icon} LIVE-PARTIKEL
            </span>
          </div>
        )}
        {item.type === 'sound_pack' && (
          <button
            type="button"
            onClick={() => playCoinSound(item.soundPackId)}
            className="px-4 py-2 bg-[#2a475e] hover:bg-[#3d6c8e] border border-[#66c0f4]/40 text-[#c7d5e0] font-bold text-xs flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Volume2 className="w-4 h-4 text-[#66c0f4]" />
            <span>{item.icon} Vorschau abspielen</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#1b2838] text-[#c7d5e0] pb-24" style={{ backgroundImage: 'radial-gradient(circle at 50% 0%, #2a475e 0%, #1b2838 55%, #171a21 100%)' }}>
      {/* Toast Notification */}
      {feedback && (
        <div
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 shadow-2xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#4c6b22] border-[#a4d007] text-[#e6f5b0]'
              : 'bg-[#5c1e1e] border-[#f47174] text-white'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* STEAM STORE SUB-NAV BAR */}
      <div className="bg-[#171a21]/90 border-b border-[#2a475e]/70 sticky top-16 z-30 backdrop-blur-md">
        <div className="max-w-[1200px] mx-auto px-4 h-12 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'all' as const, label: 'Dein Shop' },
              { id: 'cosmetics' as const, label: 'Punkte-Shop' },
              { id: 'coins' as const, label: 'MichCoins' },
              { id: 'mystery' as const, label: 'Glücks-Truhe' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSectionTab(t.id)}
                className={`px-3.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  sectionTab === t.id
                    ? 'bg-[#2a475e] text-white border-b-2 border-[#66c0f4]'
                    : 'text-[#c7d5e0] hover:text-white hover:bg-[#2a475e]/50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center bg-[#316282]/50 border border-[#000]/40 px-2.5 py-1">
              <input
                type="text"
                value={shopSearch}
                onChange={(e) => {
                  setShopSearch(e.target.value);
                  setSectionTab('cosmetics');
                }}
                placeholder="Shop durchsuchen"
                className="bg-transparent outline-none text-xs text-white placeholder:text-[#8fa3b0] w-36"
              />
              <Search className="w-3.5 h-3.5 text-[#66c0f4]" />
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#5c7e10] hover:bg-[#739d14] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Warenkorb ({cartPricing.items.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* MAIN STEAM STORE LAYOUT: Sidebar + Content */}
      <div className="max-w-[1200px] mx-auto px-4 pt-6 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-6 items-start">
        {/* LEFT STEAM SIDEBAR */}
        <aside className="hidden lg:block space-y-5 text-xs sticky top-32">
          {/* Wallet Card */}
          <div className="bg-[#16202d] border border-[#2a475e] p-3.5 space-y-2.5 shadow-lg">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#66c0f4]">
              Dein Guthaben
            </div>
            <div className="text-xl font-black text-white tabular-nums">
              {balance.toLocaleString('de-DE')} <span className="text-amber-300 text-base">🪙</span>
            </div>
            {xpBoostActive && (
              <div className="text-[10px] font-bold text-[#a4d007]">⚡ 2× XP-Booster aktiv</div>
            )}
            <button
              type="button"
              onClick={handleClaimDaily}
              disabled={!canClaimDaily}
              className={`w-full py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                canClaimDaily
                  ? 'bg-[#4c6b22] hover:bg-[#5c8129] text-[#beee11]'
                  : 'bg-[#1b2838] text-[#556772] cursor-not-allowed'
              }`}
            >
              {canClaimDaily ? 'Tages-Bonus abholen' : 'Bonus heute abgeholt ✓'}
            </button>
          </div>

          {/* Categories */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#536f86] px-2 pb-1">
              Nach Kategorie stöbern
            </div>
            {[
              { id: 'all' as const, label: 'Alle Items' },
              { id: 'frame' as const, label: 'Avatar-Rahmen' },
              { id: 'name_glow' as const, label: 'Leuchtende Namen' },
              { id: 'title' as const, label: 'Gamer-Titel' },
              { id: 'profile_effect' as const, label: 'Profil-Effekte' },
              { id: 'sound_pack' as const, label: 'Sound-Packs' },
              { id: 'game_theme' as const, label: 'Spiel-Themes' },
              { id: 'gadget' as const, label: 'Player & XP-Gadgets' },
              { id: 'boost' as const, label: 'Game-Boosts' },
            ].map((cat) => {
              const count =
                cat.id === 'all'
                  ? catalogItems.length
                  : catalogItems.filter((i) => i.type === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setFilter(cat.id);
                    setSectionTab('cosmetics');
                  }}
                  className={`w-full text-left px-2.5 py-1.5 flex items-center justify-between cursor-pointer transition-colors ${
                    filter === cat.id && sectionTab === 'cosmetics'
                      ? 'bg-[#2a475e] text-white font-bold'
                      : 'text-[#66c0f4] hover:text-white hover:bg-[#2a475e]/40'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span className="text-[10px] text-[#8fa3b0]">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Rarity Filter */}
          <div className="space-y-1 pt-2 border-t border-[#2a475e]/60">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#536f86] px-2 pb-1">
              Seltenheit
            </div>
            {(['all', 'bronze', 'silver', 'gold', 'platinum'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRarityFilter(r);
                  setSectionTab('cosmetics');
                }}
                className={`w-full text-left px-2.5 py-1 capitalize cursor-pointer ${
                  rarityFilter === r
                    ? 'text-white font-bold bg-[#2a475e]/60'
                    : 'text-[#8fa3b0] hover:text-white'
                }`}
              >
                {r === 'all' ? 'Alle Stufen' : r}
              </button>
            ))}
          </div>

          {/* Quick Filters */}
          <div className="space-y-2 pt-2 border-t border-[#2a475e]/60 px-2">
            <label className="flex items-center gap-2 cursor-pointer text-[#c7d5e0] hover:text-white">
              <input
                type="checkbox"
                checked={onlyAffordable}
                onChange={(e) => setOnlyAffordable(e.target.checked)}
                className="accent-[#66c0f4]"
              />
              <span>Nur bezahlbar</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-[#c7d5e0] hover:text-white">
              <input
                type="checkbox"
                checked={onlyUnowned}
                onChange={(e) => setOnlyUnowned(e.target.checked)}
                className="accent-[#66c0f4]"
              />
              <span>Nicht im Besitz</span>
            </label>
          </div>

          {/* Quick Links */}
          <div className="space-y-1 pt-2 border-t border-[#2a475e]/60">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#536f86] px-2 pb-1">
              Schnellzugriff
            </div>
            <Link href="/bank" className="block px-2.5 py-1 text-[#beee11] hover:text-white font-bold">
              🏦 MichCoins-Bank (+300 % Flash)
            </Link>
            <Link href="/library" className="block px-2.5 py-1 text-[#66c0f4] hover:text-white">
              📚 Spiele-Bibliothek
            </Link>
            <Link href="/pass" className="block px-2.5 py-1 text-[#66c0f4] hover:text-white">
              🏅 Season 1 Pass
            </Link>
            <Link href="/replay" className="block px-2.5 py-1 text-[#66c0f4] hover:text-white">
              📊 Replay 2026
            </Link>
          </div>
        </aside>

        {/* RIGHT MAIN STORE CONTENT */}
        <main className="space-y-8 min-w-0">
          {/* Creator Support Bar */}
          <SupportCreatorBar />

          {/* Live Event Countdowns (DOOM & IRON) */}
          <ShopEventCountdowns />

          {/* 60-Minute Winterfest Comeback Vault */}
          <MineblockWave3ShopSection onChanged={refreshState} />
        <WinterfestVaultSection onChanged={refreshState} />

          {/* Optional Active Sale Event Banner */}
          {(xmasActive || saleEvent.enabled) && (
            <div className="bg-gradient-to-r from-[#4c6b22] via-[#2a475e] to-[#1b2838] border border-[#a4d007]/60 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-[#beee11]">
                  {xmasActive ? `SAISONALER SALE · -${XMAS_DISCOUNT_PERCENT}%` : saleEvent.title}
                </div>
                <div className="text-base sm:text-lg font-black text-white">
                  {xmasActive
                    ? 'Weihnachts-Sale: 50 % Rabatt im gesamten Shop!'
                    : `${saleEvent.discountPercent}% Rabatt aktiv!`}
                </div>
              </div>
              {xmasActive && (
                <div className="bg-black/40 border border-[#a4d007]/40 px-3 py-1.5 font-mono text-sm font-black text-[#beee11]">
                  Endet in {xmasCountdown || '--:--:--'}
                </div>
              )}
            </div>
          )}

          {/* 1. STEAM FEATURED & RECOMMENDED CAROUSEL */}
          {sectionTab === 'all' && activeFeatured && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-white">
                  Ausgewählt und empfohlen
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setFeaturedIndex((i) => (i - 1 + featuredItems.length) % featuredItems.length)
                    }
                    className="p-1 bg-[#16202d] hover:bg-[#2a475e] text-white cursor-pointer"
                    aria-label="Zurück"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeaturedIndex((i) => (i + 1) % featuredItems.length)}
                    className="p-1 bg-[#16202d] hover:bg-[#2a475e] text-white cursor-pointer"
                    aria-label="Weiter"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {(() => {
                const feat = activeFeatured;
                const effectivePrice = getEffectiveShopPrice(feat);
                const owned = ownedIds.includes(feat.id);
                const canAfford = balance >= effectivePrice;
                const rarity = RARITY_CONFIG[feat.rarity];
                const hasDiscount = xmasActive || Boolean(feat.discountBadge);
                return (
                  <div className="bg-[#0f1922] border border-[#2a475e] shadow-2xl grid grid-cols-1 md:grid-cols-12 overflow-hidden">
                    <div className="md:col-span-7">{renderItemPreview(feat, true)}</div>
                    <div className="md:col-span-5 p-5 flex flex-col justify-between gap-4 bg-gradient-to-b from-[#1a2939] to-[#0f1922]">
                      <div className="space-y-2.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#66c0f4]">
                          {feat.limitedXmasOnly ? 'Exklusives Highlight' : 'Empfohlenes Item'}
                        </div>
                        <h3 className="text-2xl font-bold text-white leading-tight">{feat.name}</h3>
                        <p className="text-xs text-[#b8c7d4] leading-relaxed">{feat.description}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {feat.isDoomEvent && (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-emerald-500 text-black border border-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.65)]">
                              💚 DOOM
                            </span>
                          )}
                          {feat.isIronManEvent && (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-gradient-to-r from-red-600 to-amber-400 text-black border border-amber-200 shadow-[0_0_12px_rgba(239,68,68,0.65)]">
                              🦾 IRON
                            </span>
                          )}
                          {feat.isMinecraftEvent && (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-gradient-to-r from-[#55ff55] to-[#2e7d32] text-black border border-lime-200 shadow-[0_0_12px_rgba(85,255,85,0.65)]">
                              ⛏️ MC
                            </span>
                          )}
                          <span
                            style={{ color: rarity.color }}
                            className="text-[10px] font-bold uppercase px-2 py-0.5 bg-[#2a475e]/70 text-white"
                          >
                            {rarity.label}
                          </span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-[#2a475e]/70 text-[#66c0f4]">
                            {feat.type.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex items-center gap-0.5 w-fit">
                          {hasDiscount && (
                            <span className="bg-[#4c6b22] text-[#beee11] font-black text-sm px-2 py-1">
                              -{XMAS_DISCOUNT_PERCENT}%
                            </span>
                          )}
                          <div className="bg-[#111923] px-2.5 py-1 flex items-center gap-2 font-mono text-xs">
                            {xmasActive && (
                              <span className="line-through text-[#738895]">{feat.price}</span>
                            )}
                            <span className="font-bold text-white">{effectivePrice} 🪙</span>
                          </div>
                        </div>

                        {!owned ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleBuy(feat)}
                              disabled={!canAfford}
                              className="flex-1 py-2 bg-[#5c7e10] hover:bg-[#75a114] disabled:bg-[#2a475e]/50 disabled:text-[#667887] text-white font-bold text-xs cursor-pointer transition-colors"
                            >
                              {canAfford ? `Kaufen · ${effectivePrice} 🪙` : `Zu wenig Coins`}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCartItem(feat.id)}
                              className="px-3 py-2 bg-[#2a475e] hover:bg-[#3d6c8e] text-white font-bold text-xs cursor-pointer"
                              title="In den Warenkorb"
                            >
                              {cartIds.includes(feat.id) ? '✓' : '+ 🛒'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEquip(feat)}
                            className="w-full py-2 bg-[#2a475e] hover:bg-[#3d6c8e] text-white font-bold text-xs cursor-pointer"
                          >
                            Ausrüsten
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Carousel Dots */}
              <div className="flex justify-center gap-1.5 pt-1">
                {featuredItems.map((it, idx) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setFeaturedIndex(idx)}
                    className={`h-2 w-4 cursor-pointer transition-colors ${
                      idx === featuredIndex % featuredItems.length
                        ? 'bg-[#66c0f4]'
                        : 'bg-[#2a475e] hover:bg-[#417a9b]'
                    }`}
                    aria-label={it.name}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 2. CREATOR BUNDLES (Steam "SPECIAL OFFERS / BUNDLES") */}
          {bundles.length > 0 && (sectionTab === 'all' || sectionTab === 'cosmetics') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-white">
                  Creator-Bundles &amp; Sonderangebote
                </h2>
                <Link
                  href="/dashboard?tab=bundles"
                  className="text-xs font-bold text-[#66c0f4] hover:text-white"
                >
                  + Eigenes Bundle erstellen →
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {bundles.map((b) => {
                  const ownedAll = ownsAllGamesInBundle(b);
                  const canAfford = balance >= b.priceCoins;
                  const titles = b.gameIds
                    .map((id) => gamesList.find((g) => g.id === id)?.title)
                    .filter(Boolean)
                    .join(', ');
                  return (
                    <div
                      key={b.id}
                      className="bg-[#16202d] border border-[#2a475e] hover:border-[#66c0f4]/60 p-4 flex flex-col justify-between gap-4 transition-colors shadow-lg"
                    >
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase text-[#66c0f4]">
                          {b.gameIds.length} Spiele · von @{b.creatorUsername}
                        </div>
                        <h3 className="text-base font-bold text-white">{b.title}</h3>
                        <p className="text-xs text-[#8fa3b0] line-clamp-2">{b.description}</p>
                        {titles && (
                          <div className="text-[11px] text-[#c7d5e0] truncate">
                            Enthalten: {titles}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#2a475e]/70">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-0.5">
                            <span className="bg-[#4c6b22] text-[#beee11] font-black text-xs px-1.5 py-0.5">
                              -{b.discountPercent}%
                            </span>
                            <span className="bg-[#111923] text-[#738895] line-through text-[11px] px-2 py-0.5 font-mono">
                              {b.originalPriceCoins}
                            </span>
                            <span className="bg-[#111923] text-white text-xs font-bold px-2 py-0.5 font-mono">
                              {b.priceCoins} 🪙
                            </span>
                          </div>
                        </div>
                        {ownedAll ? (
                          <div className="py-1.5 text-center text-xs font-bold bg-[#2a475e]/50 text-[#beee11]">
                            In deiner Bibliothek ✓
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleBuyBundle(b)}
                            disabled={!canAfford || buyingBundleId === b.id}
                            className="w-full py-2 bg-[#5c7e10] hover:bg-[#75a114] disabled:bg-[#2a475e]/40 disabled:text-[#667887] text-white font-bold text-xs cursor-pointer"
                          >
                            {buyingBundleId === b.id ? 'Wird freigeschaltet...' : 'Bundle kaufen'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3. GLÜCKS-TRUHE (Steam Mystery Box Banner) */}
          {(sectionTab === 'all' || sectionTab === 'mystery') && (
            <section className="bg-gradient-to-r from-[#16202d] via-[#1f2e40] to-[#16202d] border border-[#66c0f4]/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#66c0f4]">
                  <PackageOpen className="w-3.5 h-3.5" />
                  <span>Mystery Loot</span>
                </div>
                <h2 className="text-xl font-bold text-white">
                  Die Glücks-Truhe{' '}
                  {xmasActive ? (
                    <span className="font-mono text-sm">
                      <span className="line-through text-[#738895] mr-1.5">100</span>
                      <span className="text-[#beee11]">50 🪙</span>
                    </span>
                  ) : (
                    <span className="text-sm text-[#66c0f4]">(100 🪙)</span>
                  )}
                </h2>
                <p className="text-xs text-[#b8c7d4]">
                  Gewinne zufällige Cosmetics oder den +500 🪙 Mega-Jackpot!
                </p>
                {boxResult && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#4c6b22]/50 border border-[#a4d007]/50 text-[#beee11] text-xs font-bold">
                    <span>{boxResult.rewardIcon}</span>
                    <span>{boxResult.rewardTitle}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleOpenBox}
                disabled={isOpeningBox || balance < mysteryBoxPrice}
                className="px-6 py-3 bg-[#5c7e10] hover:bg-[#75a114] disabled:bg-[#2a475e]/40 disabled:text-[#667887] text-white font-bold text-xs uppercase tracking-wider shrink-0 flex items-center gap-2 cursor-pointer"
              >
                <Gift className="w-4 h-4" />
                <span>{isOpeningBox ? 'Öffne...' : `Truhe öffnen (${mysteryBoxPrice} 🪙)`}</span>
              </button>
            </section>
          )}

          {/* 4. MICHCOINS PAKETE */}
          {(sectionTab === 'all' || sectionTab === 'coins') && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-white">
                MichCoins-Pakete
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {COIN_PACKS.map((pack) => {
                  const isBuying = buyingPackId === pack.id;
                  const totalDisplay = pack.priceDisplay;
                  return (
                    <div
                      key={pack.id}
                      className="bg-[#16202d] border border-[#2a475e] hover:border-[#66c0f4]/60 p-4 flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold uppercase text-[#66c0f4]">
                          Coin-Bundle
                        </div>
                        <h3 className="text-sm font-bold text-white">{pack.name}</h3>
                        <div className="text-2xl font-black text-amber-300 font-mono">
                          {pack.coins.toLocaleString('de-DE')} 🪙
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBuyCoinPack(pack)}
                        disabled={!!buyingPackId}
                        className="w-full py-2 bg-[#5c7e10] hover:bg-[#75a114] disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {isBuying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                        <span>Kaufen ({totalDisplay})</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 5. STEAM POINTS SHOP (ITEMS CATALOG) */}
          {(sectionTab === 'all' || sectionTab === 'cosmetics') && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a475e] pb-2.5">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-white">
                    Punkte-Shop Katalog
                  </h2>
                  <p className="text-xs text-[#8fa3b0]">
                    Ab {CART_BUNDLE_MIN_ITEMS} Items im Warenkorb gibt es automatisch -{CART_BUNDLE_DISCOUNT_PERCENT} % Extra-Rabatt.
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#66c0f4]">
                  {filteredItems.length} / {catalogItems.length} Items
                </span>
              </div>

              {/* Mobile Category Tabs */}
              <div className="lg:hidden flex gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: 'all' as const, label: 'Alle' },
                  { id: 'frame' as const, label: 'Rahmen' },
                  { id: 'name_glow' as const, label: 'Namen' },
                  { id: 'title' as const, label: 'Titel' },
                  { id: 'profile_effect' as const, label: 'Partikel' },
                  { id: 'sound_pack' as const, label: 'Sounds' },
                  { id: 'game_theme' as const, label: 'Themes' },
                  { id: 'gadget' as const, label: 'Gadgets' },
                  { id: 'boost' as const, label: 'Boosts' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setFilter(c.id)}
                    className={`px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                      filter === c.id
                        ? 'bg-[#66c0f4] text-[#0e141b]'
                        : 'bg-[#16202d] text-[#c7d5e0]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {filteredItems.length === 0 ? (
                <div className="bg-[#16202d] border border-[#2a475e] p-10 text-center space-y-3">
                  <p className="text-sm text-white font-bold">Keine Items gefunden.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter('all');
                      setRarityFilter('all');
                      setShopSearch('');
                      setOnlyAffordable(false);
                      setOnlyUnowned(false);
                    }}
                    className="px-4 py-2 bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-xs font-bold cursor-pointer"
                  >
                    Filter zurücksetzen
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                    const inCart = cartIds.includes(item.id);

                    return (
                      <div
                        key={item.id}
                        className={`bg-[#16202d] border hover:border-[#66c0f4] flex flex-col justify-between transition-all shadow-md ${
                          isEquipped
                            ? 'border-[#a4d007]'
                            : item.isMinecraftEvent
                            ? 'border-[#55ff55]/80 shadow-[0_0_20px_rgba(85,255,85,0.28)]'
                            : item.isIronManEvent
                            ? 'border-red-500/80 shadow-[0_0_20px_rgba(239,68,68,0.28)]'
                            : item.isDoomEvent
                            ? 'border-emerald-400/75 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                            : 'border-[#2a475e]'
                        }`}
                      >
                        <div>
                          {renderItemPreview(item)}
                          <div className="p-3.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {item.isMinecraftEvent && (
                                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-gradient-to-r from-[#55ff55] to-emerald-500 text-black border border-lime-200 shadow-[0_0_10px_rgba(85,255,85,0.6)]">
                                    MC
                                  </span>
                                )}
                                {item.isSilvesterEvent && (
                                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-gradient-to-r from-amber-300 via-fuchsia-400 to-cyan-300 text-black border border-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.6)]">
                                    2027
                                  </span>
                                )}
                                {item.isIronManEvent && (
                                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-gradient-to-r from-red-600 to-amber-400 text-black border border-amber-200 shadow-[0_0_10px_rgba(239,68,68,0.6)]">
                                    IRON
                                  </span>
                                )}
                                {item.isDoomEvent && (
                                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-emerald-500 text-black border border-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.6)]">
                                    DOOM
                                  </span>
                                )}
                                {item.requiredBankTier && (() => {
                                  const req = BANK_VIP_TIERS.find((t) => t.id === item.requiredBankTier);
                                  const locked = Boolean(req && vaultBalance < req.minVault);
                                  if (!req) return null;
                                  return (
                                    <span
                                      className={`text-[9px] font-black uppercase px-1.5 py-0.5 border ${
                                        locked
                                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/60'
                                          : 'bg-[#5c7e10]/30 text-[#beee11] border-[#a4d007]/60'
                                      }`}
                                    >
                                      {locked ? '🔒 ' : '✓ '}
                                      {req.name.replace(' Card', '')}
                                    </span>
                                  );
                                })()}
                                <span
                                  style={{ color: rarity.color }}
                                  className="text-[10px] font-bold uppercase"
                                >
                                  {rarity.label}
                                </span>
                              </div>
                              {xmasActive && (
                                <span className="bg-[#4c6b22] text-[#beee11] text-[10px] font-black px-1.5 py-0.5">
                                  -50%
                                </span>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-white leading-snug">
                              {item.name}
                            </h3>
                            <p className="text-[11px] text-[#8fa3b0] line-clamp-2">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        <div className="px-3.5 pb-3.5 pt-2 border-t border-[#2a475e]/60 space-y-2">
                          {item.type === 'boost' ? (
                            <>
                              <select
                                value={selectedBoostSlug}
                                onChange={(e) => setSelectedBoostSlug(e.target.value)}
                                className="w-full bg-[#0f1722] border border-[#2a475e] px-2 py-1.5 text-xs text-white"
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
                                className="w-full py-2 bg-[#5c7e10] hover:bg-[#75a114] disabled:bg-[#2a475e]/40 text-white font-bold text-xs cursor-pointer"
                              >
                                {boostedSlugs.includes(selectedBoostSlug)
                                  ? 'Bereits geboostet ✓'
                                  : `Boosten · ${effectivePrice} 🪙`}
                              </button>
                            </>
                          ) : !isOwned ? (() => {
                            const missingTier = getMissingBankTier(item);
                            if (missingTier) {
                              return (
                                <Link
                                  href="/bank"
                                  className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-[#0f1722] border border-amber-400/60 hover:border-amber-300 text-amber-300 text-[11px] font-bold"
                                >
                                  <span>🔒 {missingTier.name} nötig</span>
                                </Link>
                              );
                            }
                            return (
                            <div className="flex items-center justify-between gap-2">
                              <div className="bg-[#111923] px-2 py-1 font-mono text-xs flex items-center gap-1.5">
                                {xmasActive && (
                                  <span className="line-through text-[#738895] text-[10px]">
                                    {item.price}
                                  </span>
                                )}
                                <span className="font-bold text-white">{effectivePrice} 🪙</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => toggleCartItem(item.id)}
                                  className={`px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                                    inCart
                                      ? 'bg-[#4c6b22] text-[#beee11]'
                                      : 'bg-[#2a475e] hover:bg-[#3d6c8e] text-white'
                                  }`}
                                  title="In den Warenkorb"
                                >
                                  {inCart ? '✓' : '+🛒'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleBuy(item)}
                                  disabled={!canAfford}
                                  className="px-2.5 py-1.5 bg-[#5c7e10] hover:bg-[#75a114] disabled:bg-[#2a475e]/40 disabled:text-[#667887] text-white font-bold text-[11px] cursor-pointer"
                                >
                                  Kaufen
                                </button>
                              </div>
                            </div>
                            );
                          })() : item.type === 'game_theme' ? (
                            <Link
                              href="/dashboard"
                              className="block py-1.5 text-center text-xs font-bold bg-[#2a475e]/60 text-[#beee11]"
                            >
                              Freigeschaltet · Editor →
                            </Link>
                          ) : item.type === 'gadget' ? (
                            <div className="py-1.5 text-center text-xs font-bold bg-[#2a475e]/60 text-[#beee11]">
                              Freigeschaltet ✓
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEquip(item)}
                              disabled={isEquipped}
                              className={`w-full py-1.5 text-xs font-bold cursor-pointer ${
                                isEquipped
                                  ? 'bg-[#4c6b22]/60 text-[#beee11]'
                                  : 'bg-[#2a475e] hover:bg-[#3d6c8e] text-white'
                              }`}
                            >
                              {isEquipped ? '✓ Ausgerüstet' : 'Ausrüsten'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {/* STEAM CART MODAL */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[#1b2838] border border-[#66c0f4]/50 shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2a475e] pb-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-[#66c0f4]" />
                  <span>Dein Warenkorb ({cartPricing.items.length})</span>
                </h3>
                <p className="text-xs text-[#66c0f4] mt-0.5">
                  {cartPricing.items.length >= CART_BUNDLE_MIN_ITEMS
                    ? `Bundle-Rabatt aktiv! -${CART_BUNDLE_DISCOUNT_PERCENT}% (-${cartPricing.discountAmount} 🪙)`
                    : `Noch ${CART_BUNDLE_MIN_ITEMS - cartPricing.items.length} Item(s) für -${CART_BUNDLE_DISCOUNT_PERCENT}% Extra-Rabatt`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="px-2.5 py-1 bg-[#2a475e] hover:bg-[#3d6c8e] text-white font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            {cartPricing.items.length === 0 ? (
              <p className="text-sm text-[#8fa3b0] text-center py-8">Dein Warenkorb ist leer.</p>
            ) : (
              <>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {cartPricing.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 bg-[#16202d] border border-[#2a475e] p-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl">{item.icon}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{item.name}</div>
                          <div className="text-[11px] text-[#66c0f4] font-mono">
                            {getEffectiveShopPrice(item)} 🪙
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCartItem(item.id)}
                        className="text-xs text-[#8fa3b0] hover:text-white underline cursor-pointer"
                      >
                        Entfernen
                      </button>
                    </div>
                  ))}
                </div>

                <div className="bg-[#16202d] border border-[#2a475e] p-4 space-y-1.5 font-mono text-xs">
                  <div className="flex justify-between text-[#8fa3b0]">
                    <span>Zwischensumme</span>
                    <span>{cartPricing.subtotal} 🪙</span>
                  </div>
                  {cartPricing.discountAmount > 0 && (
                    <div className="flex justify-between text-[#beee11] font-bold">
                      <span>Bundle-Rabatt (-{cartPricing.discountPercent}%)</span>
                      <span>-{cartPricing.discountAmount} 🪙</span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline text-base font-black text-white pt-1.5 border-t border-[#2a475e]">
                    <span>Gesamt</span>
                    <span>{cartPricing.total} 🪙</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={clearCart}
                    className="px-4 py-2.5 bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-xs font-bold cursor-pointer"
                  >
                    Leeren
                  </button>
                  <button
                    type="button"
                    onClick={handleCheckoutCart}
                    disabled={balance < cartPricing.total}
                    className="flex-1 py-2.5 bg-[#5c7e10] hover:bg-[#75a114] disabled:bg-[#2a475e]/40 disabled:text-[#667887] text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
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
