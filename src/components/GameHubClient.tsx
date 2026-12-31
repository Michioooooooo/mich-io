'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ScrambleText from '@/components/ScrambleText';
import { Game, Devlog, GameFile } from '@/types/database';
import { formatBytes } from '@/lib/utils';
import {
  getGameMediaShowcase,
  toYouTubeEmbedUrl,
  GameMediaShowcase,
  isPremiumUser,
} from '@/lib/premiumStore';
import {
  getShopItemById,
  getEquippedCosmetics,
  getCoinsBalance,
  spendCoins,
  addCoins,
  playCoinSound,
  ShopItem,
} from '@/lib/coinsStore';
import { recordCreatorPurchaseSupport } from '@/lib/creatorCodeStore';
import { getDevStatusConfig } from '@/lib/devStatus';
import { getGameDiscount, calculateDiscountedPrice } from '@/lib/discountStore';
import {
  getGameReleaseAt,
  getCountdownParts,
  getGameDemoOnlyComingSoon,
} from '@/lib/releaseScheduleStore';
import { getGameDemoEnabled, isFileMarkedDemo } from '@/lib/demoUpgradeStore';
import WebGamePlayer from '@/components/WebGamePlayer';
import DevlogSection from '@/components/DevlogSection';
import GameCustomWidgetsView from '@/components/GameCustomWidgetsView';
import GamePatchNotesTimeline from '@/components/GamePatchNotesTimeline';
import {
  GameBuildUpdateRecord,
  fetchGameBuildUpdate,
  formatBuildRelativeTime,
  isBuildFresh,
} from '@/lib/buildUpdateStore';
import { getBankState } from '@/lib/bankStore';
import {
  DEFAULT_VIP_DISCOUNT,
  GameVipDiscountRule,
  evaluateVipCardDiscount,
  fetchGameVipDiscount,
} from '@/lib/vipCardDiscountStore';
import { isOfficialMichTeam } from '@/lib/officialAccounts';
import MichBankExclusiveWidget from '@/components/MichBankExclusiveWidget';
import MineblockWave3GameWidget from '@/components/MineblockWave3GameWidget';
import AgeRatingBadge, { GameAgeRatingStrip } from '@/components/AgeRatingBadge';
import AgeVerificationGate from '@/components/AgeVerificationGate';
import { AgeRatingKey, fetchGameAgeRating, getLocalGameAgeRating } from '@/lib/ageRatingStore';
import MichBankTycoonPage from '@/components/MichBankTycoonPage';
import {
  DEFAULT_GAME_PAGE_LAYOUT,
  GamePageLayoutConfig,
  GamePageSectionId,
  fetchGamePageLayout,
} from '@/lib/gamePageLayoutStore';
import {
  CurrencyPack,
  buyCurrencyPackWithCoins,
  fetchGameCurrencyPacks,
  getEffectiveCurrencyPackPrice,
} from '@/lib/inGameCurrencyStore';
import GameAchievements from '@/components/GameAchievements';
import GameReviewsSection from '@/components/GameReviewsSection';
import {
  Download,
  ExternalLink,
  Monitor,
  Apple,
  Terminal,
  Globe,
  Share2,
  Calendar,
  User,
  Gamepad2,
  CheckCircle2,
  Edit3,
  Wrench,
  Clock,
  AlertTriangle,
  Trophy,
  Newspaper,
  Package,
  LayoutGrid,
  Check,
  Tag,
  Info,
  Sparkles,
  Film,
  X,
  Ban,
  ShieldAlert,
  ArrowLeft,
  Key,
  Lock,
  Unlock,
  CreditCard,
  Heart,
  Loader2,
  ShieldCheck,
  Flag,
  Crown,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { REPORT_REASONS, ReportReason, getLocalGameReports, submitGameReport } from '@/lib/reportsStore';
import {
  evaluateGameAgainstRules,
  getLastAutoModReport,
  type RuleViolation,
} from '@/lib/rulesEngine';
import { getItchIoInfo, isChunkedBuildUrl, triggerSmartBuildDownload } from '@/lib/buildUrlHelper';
import {
  GameDlc,
  DLC_TYPE_LABELS,
  DLC_STATUS_LABELS,
  fetchGameDlcs,
  getOwnedDlcIds,
  buyDlcWithCoins,
  getDlcEffectivePriceCoins,
} from '@/lib/dlcStore';
import {
  getGameBetaConfig,
  hasBetaAccess,
  verifyAndUnlockBetaKey,
  BetaConfig,
} from '@/lib/betaKeysStore';
import {
  hasPurchasedGame,
  markGamePurchased,
  isGameSessionClaimed,
  resellPurchasedGame,
  euroToMichCoins,
  purchaseGameWithCoins,
} from '@/lib/gamePurchasesStore';
import {
  DEFAULT_FREE_WEEKEND,
  FreeWeekendConfig,
  fetchFreeWeekend,
  isFreeWeekendActive,
  formatFreeWeekendRemaining,
} from '@/lib/freeWeekendStore';
import { DevCoupon, redeemGameCoupon } from '@/lib/devCouponsStore';
import {
  DEFAULT_MAINT_LIVE_META,
  GameMaintLiveMeta,
  MAINT_BANNER_TEMPLATES,
  MAINT_PHASES,
  MAINT_REASON_TAGS,
  evaluateGameMaintenance,
  EvaluatedMaintenance,
  fetchGameMaintLiveMeta,
} from '@/lib/maintenanceScheduleStore';
import {
  fetchGameDevBuildConfig,
  isDevBuildUnlocked,
  unlockDevBuildWithPassword,
  GameDevBuildConfig,
} from '@/lib/devBuildStore';
import {
  fetchGamePlaytestBuildConfig,
  isPlaytestBuildUnlocked,
  unlockPlaytestBuildWithPassword,
  GamePlaytestBuildConfig,
} from '@/lib/playtestBuildStore';
import {
  fetchGameWebsiteConfig,
  GameWebsiteConfig,
} from '@/lib/gameWebsiteStore';
import GameWebsiteRenderer from '@/components/GameWebsiteRenderer';
import {
  fetchPublicGameAnalytics,
  formatPublicPlaytime,
  PublicGameAnalytics,
} from '@/lib/publicAnalyticsStore';
import { playAchievementSound } from '@/lib/achievements';

interface GameHubClientProps {
  game: Game;
  devlogs: Devlog[];
  isOwner: boolean;
  accentColor: string;
}

type HubTab = 'overview' | 'achievements' | 'devlogs' | 'downloads';

export default function GameHubClient({
  game,
  devlogs,
  isOwner,
  accentColor,
}: GameHubClientProps) {
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<HubTab>('overview');
  const [websiteConfig, setWebsiteConfig] = useState<GameWebsiteConfig | null>(null);
  const [publicAnalytics, setPublicAnalytics] = useState<PublicGameAnalytics>({
    plays: 0,
    totalSeconds: 0,
    daily: {},
    livePlayers: 0,
    liveBots: 0,
  });
  const [devBuildConfig, setDevBuildConfig] = useState<GameDevBuildConfig | null>(null);
  const [playtestConfig, setPlaytestConfig] = useState<GamePlaytestBuildConfig | null>(null);
  const [playtestUnlocked, setPlaytestUnlocked] = useState(false);
  const [playtestPwInput, setPlaytestPwInput] = useState('');
  const [playtestPwError, setPlaytestPwError] = useState<string | null>(null);
  const [selectedBuildChannel, setSelectedBuildChannel] = useState<'public' | 'playtest' | 'dev'>('public');
  const [devBuildUnlocked, setDevBuildUnlocked] = useState(false);
  const [devPasswordInput, setDevPasswordInput] = useState('');
  const [devPasswordError, setDevPasswordError] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [mediaShowcase, setMediaShowcase] = useState<GameMediaShowcase>({
    trailerUrl: '',
    screenshots: game.screenshots || [],
  });
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [creatorFrame, setCreatorFrame] = useState<ShopItem | null>(
    getShopItemById(game.creator?.equipped_frame)
  );
  const [creatorTitle, setCreatorTitle] = useState<ShopItem | null>(
    getShopItemById(game.creator?.equipped_title)
  );
  const [devStatus, setDevStatus] = useState<string>(game.dev_status || 'released');
  const [betaConfig, setBetaConfig] = useState<BetaConfig>({
    isBetaLocked: !!game.is_beta_locked,
    betaKeys: game.beta_keys || [],
  });
  const [betaUnlocked, setBetaUnlocked] = useState(false);
  const [betaKeyInput, setBetaKeyInput] = useState('');
  const [betaError, setBetaError] = useState<string | null>(null);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [freeWeekendConfig, setFreeWeekendConfig] = useState<FreeWeekendConfig>(
    DEFAULT_FREE_WEEKEND
  );
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<DevCoupon | null>(null);
  const [couponNotice, setCouponNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [purchaseNotice, setPurchaseNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [buyingGame, setBuyingGame] = useState(false);
  const [coinsBalance, setCoinsBalance] = useState(0);
  const [showPwywModal, setShowPwywModal] = useState(false);
  const [pwywAmount, setPwywAmount] = useState(
    String(Math.max(1, Number(game.suggested_price || 2)))
  );
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('malware');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [dlcs, setDlcs] = useState<GameDlc[]>([]);
  const [currencyPacks, setCurrencyPacks] = useState<CurrencyPack[]>([]);
  const [maintLiveMeta, setMaintLiveMeta] = useState<GameMaintLiveMeta>(DEFAULT_MAINT_LIVE_META);
  const [buildUpdate, setBuildUpdate] = useState<GameBuildUpdateRecord | null>(null);
  const [vipDiscountRule, setVipDiscountRule] = useState<GameVipDiscountRule>(DEFAULT_VIP_DISCOUNT);
  const [viewerVaultBalance, setViewerVaultBalance] = useState(0);
  const [currencyNotice, setCurrencyNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pageLayout, setPageLayout] = useState<GamePageLayoutConfig>(DEFAULT_GAME_PAGE_LAYOUT);
  const [ownedDlcIds, setOwnedDlcIds] = useState<string[]>([]);
  const [dlcNotice, setDlcNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [viewerIsPro, setViewerIsPro] = useState(false);
  const [ruleViolations, setRuleViolations] = useState<RuleViolation[]>([]);
  const [lastAutoCheckAt, setLastAutoCheckAt] = useState<string | null>(null);
  const [maintEval, setMaintEval] = useState<EvaluatedMaintenance>(() => ({
    isDowntimeActive: Boolean(game.is_downtime),
    reason: game.downtime_reason || null,
    estimatedEnd: game.downtime_estimated_end || null,
    isScheduledWindow: false,
    warningBeforeStart: false,
    minutesUntilStart: 0,
    bannerTemplate: 'hazard',
    reasonTag: 'update',
  }));

  useEffect(() => {
    const syncRulesStatus = () => {
      const localReports = getLocalGameReports();
      setRuleViolations(evaluateGameAgainstRules(game, localReports));
      const report = getLastAutoModReport();
      if (report?.scannedAt) setLastAutoCheckAt(report.scannedAt);
    };
    syncRulesStatus();
    window.addEventListener('mich-auto-check-updated', syncRulesStatus);
    return () => window.removeEventListener('mich-auto-check-updated', syncRulesStatus);
  }, [game]);

  useEffect(() => {
    const syncMaint = () => {
      setMaintEval(
        evaluateGameMaintenance(
          game.id,
          Boolean(game.is_downtime),
          game.downtime_reason,
          game.downtime_estimated_end
        )
      );
    };
    syncMaint();
    const id = setInterval(syncMaint, 10000);
    window.addEventListener('mich-game-maint-updated', syncMaint);
    return () => {
      clearInterval(id);
      window.removeEventListener('mich-game-maint-updated', syncMaint);
    };
  }, [game.id, game.is_downtime, game.downtime_reason, game.downtime_estimated_end]);

  useEffect(() => {
    try {
      const localStatus = localStorage.getItem(`mich_game_dev_status_${game.id}`);
      if (localStatus) setDevStatus(localStatus);
      setBetaConfig(getGameBetaConfig(game.id, game.is_beta_locked, game.beta_keys));
      setBetaUnlocked(hasBetaAccess(game.id));
      setHasPurchased(hasPurchasedGame(game.id));
      setCoinsBalance(getCoinsBalance());
    } catch {}
    const syncCoins = () => setCoinsBalance(getCoinsBalance());
    window.addEventListener('mich-coins-updated', syncCoins);

    // Handle Stripe game purchase redirect back
    const params = new URLSearchParams(window.location.search);
    const purchaseStatus = params.get('purchase');
    const sessionId = params.get('session_id');

    if (purchaseStatus === 'success' && sessionId) {
      if (!isGameSessionClaimed(sessionId)) {
        fetch('/api/stripe/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        })
          .then((r) => r.json())
          .then((res) => {
            if (res.paid) {
              markGamePurchased(game.id, sessionId);
              setHasPurchased(true);
              playAchievementSound();
              setPurchaseNotice({
                type: 'success',
                text: `🎉 Vielen Dank! Du hast "${game.title}" erfolgreich über Stripe unterstützt / freigeschaltet!`,
              });
            } else {
              setPurchaseNotice({
                type: 'error',
                text: res.error || 'Zahlung konnte nicht bestätigt werden.',
              });
            }
          })
          .catch(() => {
            setPurchaseNotice({
              type: 'error',
              text: 'Fehler beim Überprüfen deiner Stripe-Zahlung.',
            });
          });
      }
      window.history.replaceState({}, '', `/games/${game.slug}`);
    } else if (purchaseStatus === 'cancelled') {
      setPurchaseNotice({
        type: 'error',
        text: 'Zahlung abgebrochen. Es wurde nichts berechnet.',
      });
      window.history.replaceState({}, '', `/games/${game.slug}`);
    }
    // Load creator cosmetics (Supabase -> per-creator cache -> live if owner)
    let fId = game.creator?.equipped_frame || null;
    let tId = game.creator?.equipped_title || null;
    try {
      const cached = localStorage.getItem(`mich_profile_cosmetics_${game.creator_id}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.frameId !== undefined) fId = parsed.frameId;
        if (parsed.titleId !== undefined) tId = parsed.titleId;
      }
    } catch {}
    if (isOwner) {
      const liveEq = getEquippedCosmetics();
      if (liveEq.frameId) fId = liveEq.frameId;
      if (liveEq.titleId) tId = liveEq.titleId;
    }
    setCreatorFrame(getShopItemById(fId));
    setCreatorTitle(getShopItemById(tId));

    const localMedia = getGameMediaShowcase(game.id);
    if (localMedia.trailerUrl || (localMedia.screenshots && localMedia.screenshots.length > 0)) {
      setMediaShowcase({
        trailerUrl: localMedia.trailerUrl || '',
        screenshots:
          localMedia.screenshots && localMedia.screenshots.length > 0
            ? localMedia.screenshots
            : game.screenshots || [],
      });
    }

    const discCfg = getGameDiscount(game.id, (game as any).discount_percent);
    setDiscountPercent(discCfg.discountPercent);
    setReleaseAt(getGameReleaseAt(game.id, (game as any).release_at));
    const syncDemo = () => {
      setAllowDemoPlay(getGameDemoEnabled(game.id, (game as any).allow_demo_play));
      setDemoDuringComingSoon(
        getGameDemoOnlyComingSoon(game.id, (game as any).demo_during_coming_soon)
      );
    };
    syncDemo();
    window.addEventListener('mich-demo-updated', syncDemo);
    window.addEventListener('mich-release-updated', syncDemo);

    const loadDlcs = async () => {
      try {
        const supabase = createClient();
        const list = await fetchGameDlcs(supabase, game.id);
        setDlcs(list);
      } catch {}
      setOwnedDlcIds(getOwnedDlcIds());
    };
    loadDlcs();
    const loadLayout = () => {
      const supabase = createClient();
      fetchGamePageLayout(supabase, game.id).then(setPageLayout);
      fetchGameCurrencyPacks(supabase, game.id).then(setCurrencyPacks);
    };
    loadLayout();
    window.addEventListener('mich-dlc-updated', loadDlcs);
    window.addEventListener('mich-game-layout-updated', loadLayout);
    const syncPro = () => setViewerIsPro(isPremiumUser());
    syncPro();
    window.addEventListener('mich-premium-updated', syncPro);

    setDevBuildUnlocked(isDevBuildUnlocked(game.id));
    fetchGameDevBuildConfig(game.id).then((cfg) => {
      if (cfg) setDevBuildConfig(cfg);
    });
    setPlaytestUnlocked(isPlaytestBuildUnlocked(game.id));
    fetchGamePlaytestBuildConfig(game.id).then((cfg) => {
      if (cfg) setPlaytestConfig(cfg);
    });
    fetchFreeWeekend(createClient(), game.id).then((fw) => setFreeWeekendConfig(fw));
    fetchGameMaintLiveMeta(supabase, game.id).then(setMaintLiveMeta);
    fetchGameBuildUpdate(supabase, game.id).then(setBuildUpdate);
    fetchGameVipDiscount(supabase, game.id).then(setVipDiscountRule);
    setViewerVaultBalance(getBankState().vaultBalance);
    const onFwUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ gameId: string; config: FreeWeekendConfig }>).detail;
      if (detail?.gameId === game.id && detail.config) {
        setFreeWeekendConfig(detail.config);
      }
    };
    window.addEventListener('mich-free-weekend-updated', onFwUpdate);
    fetchGameWebsiteConfig(game.id).then((wCfg) => {
      if (wCfg) setWebsiteConfig(wCfg);
    });
    const loadStats = () => {
      fetchPublicGameAnalytics(game.slug || game.title).then((stats) => {
        setPublicAnalytics(stats);
      });
    };
    loadStats();
    window.addEventListener('mich-public-analytics-updated', loadStats);

    return () => {
      window.removeEventListener('mich-public-analytics-updated', loadStats);
      window.removeEventListener('mich-demo-updated', syncDemo);
      window.removeEventListener('mich-release-updated', syncDemo);
      window.removeEventListener('mich-dlc-updated', loadDlcs);
      window.removeEventListener('mich-game-layout-updated', loadLayout);
      window.removeEventListener('mich-premium-updated', syncPro);
      window.removeEventListener('mich-coins-updated', syncCoins);
      window.removeEventListener('mich-free-weekend-updated', onFwUpdate);
    };
  }, [game.id, game.screenshots, game.creator_id, game.creator, isOwner]);

  const [allowDemoPlay, setAllowDemoPlay] = useState<boolean>(
    Boolean((game as any).allow_demo_play)
  );
  const [demoDuringComingSoon, setDemoDuringComingSoon] = useState<boolean>(
    Boolean((game as any).demo_during_coming_soon)
  );
  const [showDemoUpgradeModal, setShowDemoUpgradeModal] = useState(false);

  const [discountPercent, setDiscountPercent] = useState<number>(
    Math.max(0, Math.min(90, Math.round((game as any).discount_percent || 0)))
  );
  const [releaseAt, setReleaseAt] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const countdown = getCountdownParts(releaseAt, nowMs);

  useEffect(() => {
    if (!releaseAt || countdown.isLive) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [releaseAt, countdown.isLive]);

  const isComingSoon = !countdown.isLive;
  const isDemoOnlyComingSoon = isComingSoon && demoDuringComingSoon;
  const isLockedBySchedule = isComingSoon && !isOwner && !demoDuringComingSoon;
  const isDownloadsLockedBySchedule = isComingSoon && !isOwner;
  const embedTrailerUrl = toYouTubeEmbedUrl(mediaShowcase.trailerUrl);
  const statusConfig = getDevStatusConfig(devStatus);
  const hasDiscount = game.pricing_type === 'paid' && discountPercent > 0;
  const basePriceEur = Number(game.min_price) || 0;
  const discountedEur = hasDiscount
    ? calculateDiscountedPrice(basePriceEur, discountPercent)
    : basePriceEur;
  const vipDiscountEval = evaluateVipCardDiscount(vipDiscountRule, viewerVaultBalance);
  const priceAfterPro =
    game.pricing_type === 'paid' && viewerIsPro
      ? Math.max(0.5, Number((discountedEur * 0.9).toFixed(2)))
      : discountedEur;
  const finalPriceBeforeCoupon =
    game.pricing_type === 'paid' && vipDiscountEval.eligible
      ? Math.max(0.5, calculateDiscountedPrice(priceAfterPro, vipDiscountEval.discountPercent))
      : priceAfterPro;
  const finalPriceEur = appliedCoupon
    ? appliedCoupon.discountPercent >= 100
      ? 0
      : Math.max(0.5, calculateDiscountedPrice(finalPriceBeforeCoupon, appliedCoupon.discountPercent))
    : finalPriceBeforeCoupon;
  const finalPriceCoins = euroToMichCoins(finalPriceEur);

  const handleRedeemCoupon = () => {
    const res = redeemGameCoupon(game.id, couponCodeInput);
    if (!res.success || !res.coupon) {
      setCouponNotice({ type: 'error', text: res.error || 'Code ungültig.' });
      return;
    }
    setAppliedCoupon(res.coupon);
    setCouponCodeInput('');
    if (res.unlockedFree) {
      setHasPurchased(true);
      playAchievementSound();
      setCouponNotice({
        type: 'success',
        text: `🎁 Code "${res.coupon.code}" eingelöst (100 % Rabatt) – Spiel freigeschaltet!`,
      });
    } else {
      playCoinSound();
      setCouponNotice({
        type: 'success',
        text: `🎟️ Code "${res.coupon.code}" aktiv (-${res.coupon.discountPercent} % Rabatt)!`,
      });
    }
  };
  const freeWeekendActive =
    game.pricing_type === 'paid' && isFreeWeekendActive(freeWeekendConfig);
  const requiresBetaKey = betaConfig.isBetaLocked && !betaUnlocked && !isOwner;
  const requiresPurchase = game.pricing_type === 'paid' && !hasPurchased && !freeWeekendActive;
  const requiresPurchaseHeroGate = requiresPurchase && !allowDemoPlay && !isDemoOnlyComingSoon;
  const resaleCoinsValue = Math.max(50, Math.round(finalPriceEur * 80));

  const handleResellGame = () => {
    if (!hasPurchased) return;
    if (
      !confirm(
        `Möchtest du "${game.title}" wirklich für +${resaleCoinsValue} 🪙 MichCoins weiterverkaufen? Dein Vollzugriff wird dabei wieder entfernt.`
      )
    ) {
      return;
    }
    const res = resellPurchasedGame(game.id, finalPriceEur);
    if (res.success) {
      addCoins(res.coinsReceived);
      playCoinSound();
      setHasPurchased(false);
      setPurchaseNotice({
        type: 'success',
        text: `💸 "${game.title}" erfolgreich weiterverkauft! +${res.coinsReceived} 🪙 MichCoins gutgeschrieben.`,
      });
    }
  };

  const handleStartGameCheckout = async (customAmountEuro?: number) => {
    setBuyingGame(true);
    setPurchaseNotice(null);
    try {
      const supabase = createClient();

      if (customAmountEuro !== undefined) {
        const supportCoins = euroToMichCoins(customAmountEuro);
        if (supportCoins <= 0) {
          setPurchaseNotice({
            type: 'error',
            text: 'Bitte gib einen gültigen Betrag ein.',
          });
          return;
        }
        const spendRes = spendCoins(supportCoins);
        if (!spendRes.success) {
          setPurchaseNotice({
            type: 'error',
            text: `Nicht genug MichCoins! Du brauchst ${supportCoins.toLocaleString('de-DE')} 🪙 (Kontostand: ${spendRes.balance.toLocaleString('de-DE')} 🪙).`,
          });
          return;
        }
        await recordCreatorPurchaseSupport(supabase, supportCoins);
        setShowPwywModal(false);
        playAchievementSound();
        setCoinsBalance(getCoinsBalance());
        setPurchaseNotice({
          type: 'success',
          text: `❤️ Vielen Dank! Du hast "${game.title}" mit ${supportCoins.toLocaleString('de-DE')} 🪙 MichCoins unterstützt!`,
        });
        return;
      }

      const res = await purchaseGameWithCoins(supabase, game.id, finalPriceCoins);
      if (!res.success) {
        setPurchaseNotice({
          type: 'error',
          text: res.error || 'Kauf mit MichCoins fehlgeschlagen.',
        });
        return;
      }
      setHasPurchased(true);
      setShowDemoUpgradeModal(false);
      setCoinsBalance(getCoinsBalance());
      playAchievementSound();
      setPurchaseNotice({
        type: 'success',
        text: `🎉 Vollversion freigeschaltet! Du hast "${game.title}" für ${finalPriceCoins.toLocaleString('de-DE')} 🪙 MichCoins gekauft!`,
      });
    } finally {
      setBuyingGame(false);
    }
  };

  const handleUnlockBeta = (e: React.FormEvent) => {
    e.preventDefault();
    setBetaError(null);
    const ok = verifyAndUnlockBetaKey(game.id, betaKeyInput, betaConfig.betaKeys);
    if (ok) {
      setBetaUnlocked(true);
      playAchievementSound();
    } else {
      setBetaError('Ungültiger Alpha/Beta-Key! Bitte überprüfe deine Eingabe.');
    }
  };

  const webPlayableFile = game.files?.find((f) => f.is_web_playable);
  const downloadableFiles = game.files || [];
  const latestFileMeta = [...downloadableFiles].sort(
    (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  )[0];
  const latestBuildInfo = buildUpdate || (latestFileMeta
    ? {
        gameId: game.id,
        version: latestFileMeta.version || '1.0',
        fileName: latestFileMeta.display_name,
        platform: latestFileMeta.platform || 'web',
        fileSize: latestFileMeta.file_size || 0,
        updatedAt: latestFileMeta.created_at || game.updated_at || game.created_at,
      }
    : null);
  const latestBuildFresh = isBuildFresh(latestBuildInfo?.updatedAt);
  const demoFiles = downloadableFiles.filter((f) => isFileMarkedDemo(f, game.id));
  const fullFiles = downloadableFiles.filter((f) => !isFileMarkedDemo(f, game.id));

  const handleShare = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(window.location.href);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const getPlatformIcon = (platform: GameFile['platform']) => {
    switch (platform) {
      case 'windows':
        return Monitor;
      case 'mac':
        return Apple;
      case 'linux':
        return Terminal;
      default:
        return Globe;
    }
  };

  // BANNED GAME SCREEN: Completely blocks play & downloads
  if (game.is_banned) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 sm:py-24">
        <div className="rounded-3xl border-2 border-red-500/50 bg-[#1a1014]/95 p-8 sm:p-12 text-center shadow-[0_0_80px_rgba(239,68,68,0.18)] backdrop-blur-md space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-red-500/20 border-2 border-red-500/40 text-red-400 flex items-center justify-center mx-auto shadow-xl shadow-red-500/20">
            <Ban className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 bg-red-600 text-white text-[11px] font-black uppercase tracking-wider px-3.5 py-1 rounded-full shadow">
              <ShieldAlert className="w-3.5 h-3.5" />
              Spiel gesperrt / Gebannt
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mt-2">
              {game.title} wurde von mich.io gesperrt
            </h1>
            <p className="text-xs text-zinc-400">
              Dieses Spiel wurde durch die Administration deaktiviert und ist nicht mehr spielbar oder herunterladbar.
            </p>
          </div>

          <div className="bg-black/50 border border-red-500/25 rounded-2xl p-5 text-left max-w-xl mx-auto space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-red-400 block">
              Sperrgrund:
            </span>
            <p className="text-sm text-zinc-200 leading-relaxed">
              {game.ban_reason ||
                'Dieses Spiel verstößt gegen die Plattform-Richtlinien von mich.io und wurde gesperrt.'}
            </p>
            {game.banned_at && (
              <span className="block text-[11px] text-zinc-500 pt-2">
                Gesperrt am: {new Date(game.banned_at).toLocaleString()}
              </span>
            )}
          </div>

          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Zurück zum Marktplatz</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (game.slug === 'michbank-tycoon') {
    return <MichBankTycoonPage game={game} isOwner={isOwner} />;
  }

  return (
    <div className="mich-arcade-hub relative w-full max-w-7xl mx-auto pt-6 sm:pt-8 px-4 sm:px-6 lg:px-8 pb-24 space-y-6 bg-[#060608] bg-[radial-gradient(#ffffff16_1px,transparent_1px)] [background-size:20px_20px]">
      <style>{`
        .mich-arcade-hub .game-card-theme {
          border-radius: 2px !important;
          border: 3px solid rgba(255, 255, 255, 0.9) !important;
          background-color: #0b0b0f !important;
          backdrop-filter: none !important;
          box-shadow: 6px 6px 0px 0px ${accentColor} !important;
        }
        .mich-arcade-hub .game-card-theme .rounded-3xl,
        .mich-arcade-hub .game-card-theme .rounded-2xl,
        .mich-arcade-hub .game-card-theme .rounded-xl {
          border-radius: 2px !important;
        }
      `}</style>

      {/* TOP SYSTEM BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/25 pb-3 font-mono">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-black bg-[#facc15] hover:bg-white border-2 border-white px-3.5 py-1.5 shadow-[3px_3px_0_0_#fff] hover:shadow-[3px_3px_0_0_#fa5c5c] transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>← ARCADE_INDEX</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden sm:inline-block text-[10px] font-black uppercase tracking-widest text-zinc-400 px-2 py-1 border border-white/15 bg-black">
            // CARTRIDGE: {game.slug.toUpperCase()}
          </span>
          <Link
            href="/rules"
            className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase border-2 px-3 py-1 transition-colors ${
              ruleViolations.some((v) => v.severity === 'critical')
                ? 'bg-[#ef4444] border-white text-white shadow-[3px_3px_0_0_#fff]'
                : ruleViolations.length > 0
                ? 'bg-[#facc15] border-white text-black shadow-[3px_3px_0_0_#fff]'
                : 'bg-[#10b981] border-white text-black shadow-[3px_3px_0_0_#fff]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {ruleViolations.some((v) => v.severity === 'critical')
                ? `SCAN: ${ruleViolations.length} ALERT`
                : ruleViolations.length > 0
                ? `SCAN: ${ruleViolations.length} WARN`
                : 'SCAN: OK'}
            </span>
          </Link>
        </div>
      </div>
      {/* Purchase Feedback Notice */}
      {purchaseNotice && (
        <div
          className={`p-4 rounded-2xl border text-sm font-bold flex flex-wrap items-center justify-between gap-3 animate-in fade-in ${
            purchaseNotice.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              : 'bg-red-500/15 border-red-500/35 text-red-300'
          }`}
        >
          <span>{purchaseNotice.text}</span>
          <div className="flex items-center gap-2">
            {purchaseNotice.type === 'error' && (
              <Link
                href="/shop"
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-black"
              >
                🪙 Coins im Shop laden →
              </Link>
            )}
            <button
              type="button"
              onClick={() => setPurchaseNotice(null)}
              className="p-1 rounded-lg hover:bg-white/10 text-current cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 0. YELLOW MODERATION WARNING BANNER (Vorstufe zum Bann) */}
      {game.warning_message && (
        <div className="rounded-3xl border-2 border-yellow-400/60 bg-[#1e1b10]/95 p-5 sm:p-6 backdrop-blur-md shadow-xl flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center text-yellow-300 shrink-0 shadow-md">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-yellow-400 text-black text-[10px] font-black uppercase px-2.5 py-0.5 rounded shadow">
                ⚠️ Moderations-Verwarnung
              </span>
              <span className="text-[11px] text-yellow-200/80 font-semibold">
                Vorstufe zum Bann
              </span>
            </div>
            <p className="text-sm text-zinc-100 leading-relaxed font-medium">
              {game.warning_message}
            </p>
          </div>
        </div>
      )}

      {/* 0b. AUTOMATIC 30s RULE-CHECK CRITICAL ALERT */}
      {ruleViolations.some((v) => v.severity === 'critical') && (
        <div className="rounded-3xl border-2 border-red-500/50 bg-[#221015]/95 p-5 sm:p-6 backdrop-blur-md shadow-xl flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-300 shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="bg-red-500 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded shadow">
                🛡️ Automatischer Sicherheits-Hinweis (30s-Kontrolle)
              </span>
              <Link href="/rules" className="text-[11px] font-bold text-red-200 underline">
                Regelwerk ansehen
              </Link>
            </div>
            <ul className="text-xs sm:text-sm text-zinc-200 space-y-1 list-disc pl-4">
              {ruleViolations
                .filter((v) => v.severity === 'critical')
                .map((v) => (
                  <li key={v.id}>
                    <strong className="text-red-300">[{v.ruleCode}]</strong> {v.message}
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}

      {/* Advance Scheduled Maintenance Warning with Template & Reason Tag */}
      {maintEval.warningBeforeStart && !maintEval.isDowntimeActive && (() => {
        const tpl = MAINT_BANNER_TEMPLATES[maintEval.bannerTemplate] || MAINT_BANNER_TEMPLATES.hazard;
        const tag = MAINT_REASON_TAGS[maintEval.reasonTag] || MAINT_REASON_TAGS.update;
        return (
          <div className={`px-5 py-3.5 text-xs sm:text-sm font-bold flex flex-wrap items-center gap-3 ${tpl.containerClass} ${tpl.textClass}`}>
            <Clock className="w-5 h-5 shrink-0 animate-pulse" />
            <span className={`text-[10px] font-black uppercase px-2 py-0.5 ${tpl.badgeClass}`}>
              {tag.icon} {tag.label}
            </span>
            <span>
              ⚠️ Geplante Wartung startet in <strong>{maintEval.minutesUntilStart} Min</strong>
              {maintEval.reason ? ` (${maintEval.reason})` : ''} — bitte speichere deinen Fortschritt!
            </span>
          </div>
        );
      })()}

      {/* Exclusive Custom MichBank Tycoon Official Cockpit & Daily Bonus */}
      {game.slug === 'michbank-tycoon' && (
        <MichBankExclusiveWidget supabase={supabase} />
      )}
      {game.slug?.toLowerCase().includes('mineblock') && (
        <MineblockWave3GameWidget />
      )}
      <GameAgeRatingStrip supabase={supabase} gameId={game.id} />
      <AgeVerificationGate supabase={supabase} gameId={game.id} gameTitle={game.title} />

      {/* 1. FREE WEEKEND LIVE BANNER */}
      {freeWeekendActive && !hasPurchased && (
        <div className="bg-[#4ade80] text-black border-[3px] border-white shadow-[6px_6px_0_0_#facc15] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 font-mono">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-black uppercase">
            <span className="text-lg">🎉</span>
            <span>
              FREE_WEEKEND AKTIV — {game.title} ist gerade kostenlos spielbar!
            </span>
          </div>
          <span className="text-[11px] font-black uppercase bg-black text-[#4ade80] px-3 py-1 border-2 border-black">
            {freeWeekendConfig.endsAt
              ? `ENDET IN ${formatFreeWeekendRemaining(freeWeekendConfig.endsAt)}`
              : 'JETZT GRATIS'}
          </span>
        </div>
      )}

      {/* 1. DOWNTIME / MAINTENANCE BANNER (if active) */}
      {maintEval.isDowntimeActive && (() => {
        const tpl = MAINT_BANNER_TEMPLATES[maintLiveMeta.template] || MAINT_BANNER_TEMPLATES.hazard;
        const tag = MAINT_REASON_TAGS[maintLiveMeta.reasonTag] || MAINT_REASON_TAGS.update;
        const phase = MAINT_PHASES[maintLiveMeta.phase] || MAINT_PHASES[2];
        return (
        <div className={`p-6 sm:p-8 backdrop-blur-md shadow-2xl space-y-4 ${tpl.containerClass}`}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-black/40 border border-white/20 flex items-center justify-center text-white shrink-0 shadow-lg">
              <Wrench className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 ${tpl.badgeClass}`}>
                  {tag.icon} {tag.label} · WARTUNG
                </span>
                {isOwner && (
                  <span className="bg-white/10 text-amber-200 text-[10px] font-bold px-2.5 py-0.5 border border-white/15">
                    Admin-Vorschau (Du bist der Ersteller)
                  </span>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white mt-1 tracking-tight">
                Dieses Spiel befindet sich aktuell in der Wartung
              </h3>
            </div>
          </div>

          {/* Live Maintenance Progress Bar */}
          <div className="bg-black/40 border border-white/10 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className={tpl.textClass}>
                Phase {phase.step}/4: {phase.label}
              </span>
              <span className="font-mono text-[#beee11]">{phase.pct}%</span>
            </div>
            <div className="h-2.5 bg-black/60 border border-white/15 overflow-hidden">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${phase.pct}%`,
                  background: 'linear-gradient(90deg, #66c0f4 0%, #a4d007 100%)',
                }}
              />
            </div>
          </div>

          <div className="bg-black/50 border border-white/10 p-4 sm:p-5 text-sm text-zinc-200">
            <span className="block text-xs font-bold text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Wartungsgrund:
            </span>
            <p className="leading-relaxed">
              {maintEval.reason ||
                'Der Entwickler führt aktuell wichtige Updates und Wartungsarbeiten durch. Das Spiel ist in Kürze wieder erreichbar!'}
            </p>
          </div>

          {maintEval.estimatedEnd && (
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>
                Voraussichtlich wieder online (Auto-Ende):{' '}
                <strong className="text-white">
                  {new Date(maintEval.estimatedEnd).toLocaleString()}
                </strong>
              </span>
            </div>
          )}

          {isOwner && (
            <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-amber-500/20 text-xs">
              <span className="text-zinc-400">
                Normale Besucher können das Spiel während der Downtime nicht starten. Als Besitzer kannst du es unten testen.
              </span>
              <Link
                href={`/dashboard/edit/${game.id}`}
                className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold transition-all whitespace-nowrap self-start sm:self-auto"
              >
                Wartungsmodus bearbeiten →
              </Link>
            </div>
          )}
        </div>
        );
      })()}

      {/* Demo Only + Full Version Coming Soon Banner */}
      {isDemoOnlyComingSoon && !isOwner && (
        <div className="rounded-2xl bg-gradient-to-r from-indigo-500/20 via-purple-500/15 to-emerald-500/15 border border-indigo-400/40 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-white shadow-lg">
          <div className="flex items-center gap-2 font-extrabold">
            <Clock className="w-4 h-4 text-indigo-300 shrink-0" />
            <span>
              🎮 Nur Demo spielbar! Die Vollversion erscheint in{' '}
              <span className="text-amber-300 font-mono">{countdown.shortLabel}</span>
            </span>
          </div>
          <span className="text-[11px] font-bold text-indigo-200">
            Release: {releaseAt ? new Date(releaseAt).toLocaleString('de-DE') : ''}
          </span>
        </div>
      )}

      {/* Owner Scheduled Release Preview Notice */}
      {isComingSoon && isOwner && (
        <div className="rounded-2xl bg-indigo-500/15 border border-indigo-400/40 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-indigo-200">
          <div className="flex items-center gap-2 font-bold">
            <Clock className="w-4 h-4 text-indigo-300 shrink-0" />
            <span>
              Geplante Veröffentlichung aktiv (Coming Soon · noch {countdown.shortLabel}) — du als Entwickler kannst deine Builds bereits testen.
            </span>
          </div>
          <Link
            href={`/dashboard/edit/${game.id}`}
            className="text-indigo-300 hover:text-white font-extrabold underline whitespace-nowrap"
          >
            Release-Zeit ändern →
          </Link>
        </div>
      )}

      {/* 2. HERO STAGE: Coming Soon Gate OR Beta Key Gate OR WebGamePlayer Launchpad OR Cover Showcase */}
      {isLockedBySchedule ? (
        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-[#12121d] border-2 border-indigo-400/40 p-8 sm:p-14 text-center space-y-6 game-card-theme">
          {game.cover_url && (
            <img
              src={game.cover_url}
              alt={game.title}
              className="absolute inset-0 w-full h-full object-cover opacity-25 blur-sm pointer-events-none"
            />
          )}
          <div className="relative z-10 max-w-xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 bg-indigo-500 text-white text-xs font-black uppercase tracking-wider px-4 py-1.5 rounded-full shadow-lg">
              <Clock className="w-4 h-4" />
              <span>Coming Soon · Geplanter Release</span>
            </div>

            <div className="space-y-2">
              <h2 className="text-3xl sm:text-5xl font-black text-white game-title-custom">
                {game.title}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300">
                Veröffentlichung am{' '}
                <strong className="text-indigo-300">
                  {releaseAt ? new Date(releaseAt).toLocaleString('de-DE') : ''}
                </strong>
              </p>
            </div>

            {/* 4-Box Live Countdown */}
            <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
              {[
                { label: 'Tage', val: countdown.days },
                { label: 'Std', val: countdown.hours },
                { label: 'Min', val: countdown.minutes },
                { label: 'Sek', val: countdown.seconds },
              ].map((b) => (
                <div
                  key={b.label}
                  className="bg-black/60 backdrop-blur-md border border-indigo-400/30 rounded-2xl py-3 px-2"
                >
                  <div className="text-2xl sm:text-3xl font-black text-white font-mono">
                    {String(b.val).padStart(2, '0')}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 mt-0.5">
                    {b.label}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-zinc-400">
              Der Browser-Player und alle ZIP-Downloads werden automatisch freigeschaltet, sobald der Countdown 0 erreicht.
            </p>
          </div>
        </div>
      ) : requiresBetaKey ? (
        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-[#12121d] border-2 border-amber-400/40 p-8 sm:p-12 text-center space-y-6 game-card-theme">
          {game.cover_url && (
            <img
              src={game.cover_url}
              alt={game.title}
              className="absolute inset-0 w-full h-full object-cover opacity-20 blur-sm pointer-events-none"
            />
          )}
          <div className="relative z-10 max-w-md mx-auto space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto shadow-xl">
              <Key className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                <Lock className="w-3 h-3" />
                Geschlossener Alpha / Beta-Zugang
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white game-title-custom">
                {game.title}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Dieses Spiel befindet sich aktuell in einer geschlossenen Testphase. Gib deinen persönlichen Alpha/Beta-Key ein, um zu spielen!
              </p>
            </div>

            <form onSubmit={handleUnlockBeta} className="space-y-3">
              <input
                type="text"
                value={betaKeyInput}
                onChange={(e) => setBetaKeyInput(e.target.value.toUpperCase())}
                placeholder="z. B. BETA-4F92AB"
                className="w-full bg-black/60 border border-amber-400/40 rounded-xl px-4 py-3 text-center text-sm font-mono font-bold text-amber-300 uppercase focus:outline-none focus:border-amber-300"
              />
              {betaError && (
                <p className="text-xs text-red-400 font-bold">{betaError}</p>
              )}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-transform hover:scale-[1.02]"
              >
                <Unlock className="w-4 h-4" />
                <span>Zugang freischalten</span>
              </button>
            </form>
          </div>
        </div>
      ) : requiresPurchaseHeroGate ? (
        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-[#12121d] border-2 border-emerald-400/40 p-8 sm:p-12 text-center space-y-6 game-card-theme">
          {game.cover_url && (
            <img
              src={game.cover_url}
              alt={game.title}
              className="absolute inset-0 w-full h-full object-cover opacity-25 blur-sm pointer-events-none"
            />
          )}
          <div className="relative z-10 max-w-md mx-auto space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto shadow-xl">
              <CreditCard className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 bg-emerald-400 text-black text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                <Lock className="w-3 h-3" />
                Vollversion kaufen
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white game-title-custom">
                {game.title}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Schalte dieses Indie-Spiel direkt mit{' '}
                <strong className="text-amber-300">
                  {finalPriceCoins.toLocaleString('de-DE')} 🪙 MichCoins
                </strong>{' '}
                ({finalPriceEur.toFixed(2).replace('.', ',')} € Wert) frei — sofort spielbar ohne Stripe-Umweg!
              </p>
              <div className="text-[11px] font-bold text-zinc-400">
                Dein Kontostand:{' '}
                <span className={coinsBalance >= finalPriceCoins ? 'text-emerald-300' : 'text-amber-300'}>
                  {coinsBalance.toLocaleString('de-DE')} 🪙
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleStartGameCheckout()}
              disabled={buyingGame}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20 cursor-pointer transition-transform hover:scale-[1.02] disabled:opacity-50"
            >
              {buyingGame ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Schalte frei...</span>
                </>
              ) : (
                <>
                  <span>🪙 Mit MichCoins kaufen ({finalPriceCoins.toLocaleString('de-DE')} 🪙)</span>
                </>
              )}
            </button>

            {coinsBalance < finalPriceCoins && (
              <Link
                href="/shop"
                className="w-full py-2.5 px-4 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 font-extrabold text-xs flex items-center justify-center gap-2 transition-all"
              >
                <span>💳 Zu wenig Coins? Im MichCoins-Shop aufladen →</span>
              </Link>
            )}

            <Link
              href="/gift"
              className="w-full py-2.5 px-4 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/40 text-pink-200 font-extrabold text-xs flex items-center justify-center gap-2 transition-all"
            >
              <span>🎁 An einen Freund verschenken</span>
            </Link>

            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  markGamePurchased(game.id, `owner-test-${Date.now()}`);
                  setHasPurchased(true);
                }}
                className="w-full py-2 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-zinc-300 font-bold text-[11px] cursor-pointer"
              >
                🛠️ Entwickler-Test: Kostenlos freischalten
              </button>
            )}

            {demoFiles.length > 0 && (
              <div className="pt-2 space-y-2 border-t border-white/10">
                <div className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                  🎮 Kostenlose Demo verfügbar
                </div>
                <div className="flex flex-col gap-2">
                  {demoFiles.map((df) => (
                    <a
                      key={df.id}
                      href={df.file_url}
                      target="_blank"
                      rel="noreferrer"
                      download
                      className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-emerald-400/35 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all"
                    >
                      <Download className="w-4 h-4 text-emerald-300" />
                      <span>Demo herunterladen: {df.display_name.replace(/^\[DEMO\]\s*/i, '')}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sofortige Freischaltung per MichCoins • Inkl. Creator-Code Support</span>
            </div>
          </div>
        </div>
      ) : (webPlayableFile || (playtestConfig?.enabled && playtestConfig.zipUrl) || (devBuildConfig?.enabled && devBuildConfig.devZipUrl)) && (!maintEval.isDowntimeActive || isOwner) ? (
        <div className="space-y-3">
          {((playtestConfig?.enabled && playtestConfig.zipUrl) || (devBuildConfig?.enabled && devBuildConfig.devZipUrl)) && (
            <div className="rounded-2xl bg-[#12121e]/95 border border-purple-400/30 p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {webPlayableFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBuildChannel('public');
                      setDevPasswordError(null);
                      setPlaytestPwError(null);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      selectedBuildChannel === 'public'
                        ? 'bg-[#fa5c5c] text-white shadow'
                        : 'bg-white/[0.06] text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    🌍 Öffentliche ZIP (Alle)
                  </button>
                )}

                {playtestConfig?.enabled && playtestConfig.zipUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBuildChannel('playtest');
                      setDevPasswordError(null);
                      setPlaytestPwError(null);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      selectedBuildChannel === 'playtest'
                        ? 'bg-teal-500 text-[#041417] shadow'
                        : 'bg-teal-500/15 border border-teal-400/35 text-teal-200 hover:bg-teal-500/25'
                    }`}
                  >
                    🧪 Playtest-ZIP ({playtestConfig.version || 'playtest'})
                  </button>
                )}

                {devBuildConfig?.enabled && devBuildConfig.devZipUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBuildChannel('dev');
                      setDevPasswordError(null);
                      setPlaytestPwError(null);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      selectedBuildChannel === 'dev'
                        ? 'bg-purple-500 text-white shadow'
                        : 'bg-purple-500/15 border border-purple-400/30 text-purple-200 hover:bg-purple-500/25'
                    }`}
                  >
                    🔒 Dev-ZIP ({devBuildConfig.version || 'dev'})
                  </button>
                )}
              </div>

              {selectedBuildChannel === 'dev' && (devBuildUnlocked || isOwner) && (
                <span className="text-[11px] font-black text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 rounded-full">
                  🔓 Dev-Build freigeschaltet — bereit für Run!
                </span>
              )}
              {selectedBuildChannel === 'playtest' && (
                <span className="text-[11px] font-black text-teal-200 bg-teal-500/15 border border-teal-400/35 px-3 py-1 rounded-full">
                  🧪 Community-Playtest aktiv
                </span>
              )}
            </div>
          )}

          {selectedBuildChannel === 'playtest' &&
            playtestConfig?.enabled &&
            (playtestConfig.notes || playtestConfig.feedbackUrl) && (
              <div className="rounded-2xl bg-teal-950/35 border border-teal-400/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="text-teal-100">
                  <strong className="text-teal-300">🧪 Test-Fokus:</strong>{' '}
                  {playtestConfig.notes || 'Bitte teste diese Vorab-Version und melde Bugs!'}
                </div>
                {playtestConfig.feedbackUrl && (
                  <a
                    href={playtestConfig.feedbackUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 px-3.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#041417] font-black uppercase text-[10px]"
                  >
                    Feedback senden ↗
                  </a>
                )}
              </div>
            )}

          {selectedBuildChannel === 'playtest' &&
          playtestConfig?.enabled &&
          playtestConfig.zipUrl &&
          playtestConfig.requirePassword &&
          !playtestUnlocked &&
          !isOwner ? (
            <div className="rounded-3xl bg-[#0e1f22] border border-teal-400/35 p-8 sm:p-12 text-center space-y-5 shadow-2xl">
              <div className="w-14 h-14 rounded-2xl bg-teal-500/20 border border-teal-400/35 text-teal-300 flex items-center justify-center mx-auto">
                <Key className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  🧪 Passwort für Playtest-ZIP eingeben
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 max-w-md mx-auto">
                  Dieser geschlossene Playtest ist passwortgeschützt. Gib deinen Tester-Code ein, um zu starten.
                </p>
              </div>
              {playtestPwError && (
                <p className="text-xs font-bold text-red-300">{playtestPwError}</p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = unlockPlaytestBuildWithPassword(
                    game.id,
                    playtestConfig.password,
                    playtestPwInput
                  );
                  if (ok) {
                    setPlaytestUnlocked(true);
                    setPlaytestPwError(null);
                    setPlaytestPwInput('');
                  } else {
                    setPlaytestPwError('Falsches Passwort für den Playtest-Build.');
                  }
                }}
                className="flex flex-col sm:flex-row items-center justify-center gap-2.5 max-w-md mx-auto"
              >
                <input
                  type="password"
                  value={playtestPwInput}
                  onChange={(e) => setPlaytestPwInput(e.target.value)}
                  placeholder="Playtest-Passwort eingeben..."
                  className="w-full bg-[#071113] border border-teal-400/35 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-[#041417] font-black text-xs whitespace-nowrap cursor-pointer"
                >
                  🔓 Freischalten &amp; Testen
                </button>
              </form>
            </div>
          ) : selectedBuildChannel === 'dev' &&
          devBuildConfig?.enabled &&
          devBuildConfig.devZipUrl &&
          !devBuildUnlocked &&
          !isOwner ? (
            <div className="rounded-3xl bg-[#131122] border border-purple-400/35 p-8 sm:p-12 text-center space-y-5 shadow-2xl">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-400/35 text-purple-300 flex items-center justify-center mx-auto">
                <Key className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  🔒 Passwort für Dev-ZIP eingeben
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
                  Dieser Entwickler-Build ist geschützt. Gib das vom Creator festgelegte Passwort ein, um ihn im Browser zu starten.
                </p>
              </div>

              {devPasswordError && (
                <p className="text-xs font-bold text-red-300">{devPasswordError}</p>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = unlockDevBuildWithPassword(
                    game.id,
                    devBuildConfig.devZipPassword,
                    devPasswordInput
                  );
                  if (ok) {
                    setDevBuildUnlocked(true);
                    setDevPasswordError(null);
                    setDevPasswordInput('');
                  } else {
                    setDevPasswordError('Falsches Passwort für den Dev-Build.');
                  }
                }}
                className="flex flex-col sm:flex-row items-center justify-center gap-2.5 max-w-md mx-auto"
              >
                <input
                  type="password"
                  value={devPasswordInput}
                  onChange={(e) => setDevPasswordInput(e.target.value)}
                  placeholder="Dev-Passwort eingeben..."
                  className="w-full bg-[#0b0b14] border border-purple-400/30 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-xs whitespace-nowrap cursor-pointer"
                >
                  🔓 Freischalten &amp; Run
                </button>
              </form>
            </div>
          ) : (
            <WebGamePlayer
              gameId={game.id}
              fileId={
                selectedBuildChannel === 'playtest' && playtestConfig?.zipUrl
                  ? `${game.id}-playtest`
                  : selectedBuildChannel === 'dev' && devBuildConfig?.devZipUrl
                  ? `${game.id}-dev`
                  : webPlayableFile?.id || `${game.id}-public`
              }
              fileUrl={
                selectedBuildChannel === 'playtest' && playtestConfig?.zipUrl
                  ? playtestConfig.zipUrl
                  : selectedBuildChannel === 'dev' && devBuildConfig?.devZipUrl
                  ? devBuildConfig.devZipUrl
                  : webPlayableFile?.file_url || playtestConfig?.zipUrl || devBuildConfig?.devZipUrl
              }
              gameTitle={game.title}
              gameSlug={game.slug}
              accentColor={accentColor}
              coverUrl={game.cover_url}
              tagline={game.tagline}
              version={
                selectedBuildChannel === 'playtest' && playtestConfig?.zipUrl
                  ? `PLAYTEST · ${playtestConfig.version || 'playtest'}`
                  : selectedBuildChannel === 'dev' && devBuildConfig?.devZipUrl
                  ? `DEV · ${devBuildConfig.version || 'dev'}`
                  : webPlayableFile?.version
              }
              isDemoMode={(allowDemoPlay && game.pricing_type === 'paid') || isDemoOnlyComingSoon}
              hasFullVersion={!requiresPurchase && !isDemoOnlyComingSoon}
              priceLabel={
                isDemoOnlyComingSoon
                  ? 'Coming Soon'
                  : `${finalPriceEur.toFixed(2).replace('.', ',')} €`
              }
              onRequestUpgrade={() => {
                if (!isDemoOnlyComingSoon) setShowDemoUpgradeModal(true);
              }}
            />
          )}
        </div>
      ) : (
        <div className="relative overflow-hidden bg-[#0a0a0e] border-[3px] border-white shadow-[8px_8px_0_0_#facc15]">
          {/* Caution Tape Top Strip */}
          <div className="h-3 w-full bg-[repeating-linear-gradient(45deg,#facc15,#facc15_12px,#09090b_12px,#09090b_24px)] border-b-2 border-white" />
          <div className="relative aspect-[21/9] sm:aspect-[2.9/1] min-h-[270px]">
            {game.cover_url ? (
              <img
                data-scroll-parallax=""
                src={game.cover_url}
                alt={game.title}
                className="w-full h-full object-cover contrast-110 scale-105"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#121218]">
                <Gamepad2 className="w-24 h-24 text-white/15" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent" />
            <div className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_3px,rgba(0,0,0,0.22)_4px)] pointer-events-none" />

            <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-9">
              <div className="max-w-4xl space-y-3">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <span
                    style={{ backgroundColor: accentColor }}
                    className="text-white text-[11px] font-black uppercase tracking-widest px-3 py-1 border-2 border-white shadow-[3px_3px_0_0_#000]"
                  >
                    {game.genre}
                  </span>
                  {game.is_verified && (
                    <span className="bg-[#22d3ee] text-black text-[11px] font-black uppercase tracking-widest px-3 py-1 border-2 border-white shadow-[3px_3px_0_0_#000] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      VERIFIED
                    </span>
                  )}
                  <span className="bg-black text-[#facc15] text-[11px] font-black uppercase px-3 py-1 border-2 border-[#facc15]">
                    {statusConfig.icon} {statusConfig.label}
                  </span>
                </div>

                <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter text-white leading-none drop-shadow-[4px_4px_0_#000] game-title-custom">
                  <ScrambleText text={game.title} />
                </h1>
                {game.tagline && (
                  <p className="font-mono text-xs sm:text-sm text-[#facc15] bg-black/80 border-l-4 border-[#facc15] px-3 py-1.5 inline-block max-w-2xl">
                    {game.tagline}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. NEO-BRUTALIST CARTRIDGE LAUNCHPAD DECK */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 7-Col: Poster Info, Creator Stamp & Raw Spec Bar */}
        <div className="lg:col-span-7 bg-[#0b0b0f] border-[3px] border-white shadow-[6px_6px_0_0_#22d3ee] flex flex-col justify-between">
          <div className="px-5 py-2 bg-[#22d3ee] text-black font-mono text-[11px] font-black uppercase tracking-widest flex items-center justify-between border-b-2 border-white">
            <span>// CARTRIDGE_INFO</span>
            <span>{new Date(game.created_at).toLocaleDateString('de-DE')}</span>
          </div>

          <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Link
                href={`/creator/${game.creator?.username || ''}`}
                className="flex items-center gap-3.5 group min-w-0 bg-black border-2 border-white/80 px-3.5 py-2.5 shadow-[4px_4px_0_0_#fa5c5c] hover:translate-x-[-2px] hover:translate-y-[-2px] transition-transform"
              >
                <div
                  className={`w-11 h-11 bg-zinc-900 flex items-center justify-center font-bold overflow-hidden shrink-0 ${
                    creatorFrame?.frameClass || 'border-2 border-white'
                  }`}
                >
                  {game.creator?.avatar_url ? (
                    <img
                      src={game.creator.avatar_url}
                      alt={game.creator.username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-5 h-5 text-white" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] uppercase font-black text-[#facc15]">
                    DEV // BY
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-black text-sm uppercase text-white group-hover:underline truncate">
                      {game.creator?.display_name || game.creator?.username || 'INDIE_DEV'}
                    </span>
                    {isOfficialMichTeam(game.creator?.username) && (
                      <span className="font-mono text-[9px] font-black px-1.5 py-0.5 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] uppercase">
                        ✓ mich.io Team
                      </span>
                    )}
                    {(game.creator?.is_pro || (isOwner && viewerIsPro)) && (
                      <span className="font-mono text-[9px] font-black px-1.5 py-0.5 bg-[#facc15] text-black">
                        PRO
                      </span>
                    )}
                  </div>
                </div>
              </Link>

              <div className="flex flex-wrap items-center gap-2 font-mono">
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex items-center gap-1.5 px-3 py-2 bg-black hover:bg-white hover:text-black text-white font-black text-[11px] uppercase border-2 border-white shadow-[3px_3px_0_0_#fff] cursor-pointer transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{copiedShare ? 'COPIED!' : 'SHARE'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReportSubmitted(false);
                    setShowReportModal(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 bg-black hover:bg-[#ef4444] text-[#ef4444] hover:text-white font-black text-[11px] uppercase border-2 border-[#ef4444] shadow-[3px_3px_0_0_#ef4444] cursor-pointer transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>REPORT</span>
                </button>

                {isOwner && (
                  <Link
                    href={`/dashboard/edit/${game.id}`}
                    style={{ backgroundColor: accentColor }}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-white font-black text-[11px] uppercase border-2 border-white shadow-[3px_3px_0_0_#fff] hover:brightness-110"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>EDIT</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
              <div className="bg-black border-2 border-white/25 p-2.5">
                <div className="text-[10px] text-zinc-400 uppercase font-bold">GENRE</div>
                <div className="text-xs font-black text-white uppercase truncate mt-0.5">{game.genre}</div>
              </div>
              <div className="bg-black border-2 border-white/25 p-2.5">
                <div className="text-[10px] text-zinc-400 uppercase font-bold">PLAYS</div>
                <div className="text-xs font-black text-[#22d3ee] mt-0.5">
                  {publicAnalytics.plays.toLocaleString('de-DE')}
                </div>
              </div>
              <div className="bg-black border-2 border-white/25 p-2.5">
                <div className="text-[10px] text-zinc-400 uppercase font-bold">TIME</div>
                <div className="text-xs font-black text-[#4ade80] mt-0.5">
                  {formatPublicPlaytime(publicAnalytics.totalSeconds)}
                </div>
              </div>
              <div className="bg-black border-2 border-white/25 p-2.5">
                <div className="text-[10px] text-zinc-400 uppercase font-bold flex items-center justify-between gap-1">
                  <span>FILES</span>
                  {latestBuildFresh && (
                    <span className="bg-[#a4d007] text-black text-[8px] font-black px-1">
                      NEU
                    </span>
                  )}
                </div>
                <div className="text-xs font-black text-[#facc15] mt-0.5 truncate">
                  {downloadableFiles.length} ZIP
                  {latestBuildInfo?.version ? ` · v${latestBuildInfo.version.replace(/^v/i, '')}` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 5-Col: Massive Tactile Launchpad (RUN / ZIP / BUY) */}
        <div className="lg:col-span-5 bg-[#facc15] text-black border-[3px] border-white shadow-[6px_6px_0_0_#fa5c5c] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between font-mono text-[11px] font-black uppercase border-b-2 border-black pb-2">
            <span>// LAUNCH_PAD</span>
            <span>
              {game.pricing_type === 'paid' && freeWeekendActive
                ? 'FREE_WEEKEND'
                : game.pricing_type === 'paid' && !hasPurchased
                ? `${finalPriceCoins.toLocaleString('de-DE')} 🪙`
                : game.pricing_type === 'pwyw'
                ? 'PWYW // FREE'
                : 'FREE_TO_PLAY'}
            </span>
          </div>

          <div className="space-y-2.5">
            {webPlayableFile && !requiresPurchaseHeroGate && (
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="w-full py-3.5 px-4 bg-black hover:bg-zinc-900 text-[#4ade80] font-black text-sm uppercase tracking-wider border-[3px] border-black shadow-[4px_4px_0_0_#fff] cursor-pointer flex items-center justify-center gap-2 active:translate-x-[2px] active:translate-y-[2px]"
              >
                <Gamepad2 className="w-5 h-5" />
                <span>▶ RUN GAME (BROWSER)</span>
              </button>
            )}

            {requiresPurchaseHeroGate && (
              <button
                type="button"
                onClick={() => handleStartGameCheckout()}
                disabled={buyingGame}
                className="w-full py-3.5 px-4 bg-black hover:bg-zinc-900 text-[#facc15] font-black text-sm uppercase tracking-wider border-[3px] border-black shadow-[4px_4px_0_0_#fff] cursor-pointer"
              >
                🪙 UNLOCK ({finalPriceCoins.toLocaleString('de-DE')} 🪙)
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('downloads')}
              className="w-full py-3 px-4 bg-white hover:bg-[#22d3ee] text-black font-black text-xs sm:text-sm uppercase tracking-wider border-[3px] border-black shadow-[4px_4px_0_0_#000] cursor-pointer flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>DOWNLOAD ZIP / BUILDS [{downloadableFiles.length}]</span>
            </button>
          </div>

          <div className="font-mono text-[10px] font-black uppercase text-black/80 flex items-center justify-between pt-1">
            <span>
              {webPlayableFile
                ? getItchIoInfo(webPlayableFile.file_url).isItch
                  ? '● ITCH_IO_READY'
                  : '● WEB_READY'
                : '○ DOWNLOAD_ONLY'}
            </span>
            <span>{statusConfig.icon} {statusConfig.label}</span>
          </div>
        </div>
      </div>

      {/* 4. CHUNKY ARCADE FOLDER TABS */}
      <div className="flex flex-wrap items-center gap-2.5 border-b-[3px] border-white pb-3 font-mono">
        {[
          {
            id: 'overview' as HubTab,
            label: 'OVERVIEW',
            icon: LayoutGrid,
          },
          {
            id: 'downloads' as HubTab,
            label: 'ZIP & BUILDS',
            icon: Package,
            count: downloadableFiles.length,
          },
          {
            id: 'achievements' as HubTab,
            label: 'TROPHIES',
            icon: Trophy,
          },
          {
            id: 'devlogs' as HubTab,
            label: 'DEVLOGS',
            icon: Newspaper,
            count: devlogs.length,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={
                isActive
                  ? { borderBottomColor: accentColor, color: '#ffffff' }
                  : undefined
              }
              className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider border border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#2a475e] border-[#4f7ea3] text-white'
                  : 'bg-[#16202d] hover:bg-[#2a475e]/70 border-[#2a475e] border-b-transparent text-[#8f98a0] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#0f1722] text-[#66c0f4] border border-[#2a475e]">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 5. TAB CONTENT AREA */}
      {activeTab === 'overview' && (() => {
        const secOrder = (id: GamePageSectionId) => {
          const idx = pageLayout.order.indexOf(id);
          return idx === -1 ? 99 : idx;
        };
        const isSecHidden = (id: GamePageSectionId) => pageLayout.hidden.includes(id);
        return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 animate-in fade-in duration-200">
          {/* Left 2 Columns: Reorderable & toggleable sections + custom widgets */}
          <div className="lg:col-span-2 flex flex-col gap-6 sm:gap-8">
            {/* PRO FEATURE: Trailer & Screenshot Gallery */}
            {!isSecHidden('trailer') && (embedTrailerUrl || mediaShowcase.screenshots.length > 0) && (
              <div style={{ order: secOrder('trailer') }} className="game-card-theme bg-black/30 backdrop-blur-md border border-amber-400/25 rounded-2xl p-6 sm:p-8 shadow-xl space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                    <Film className="w-5 h-5 text-amber-400" />
                    <span>Trailer & Screenshots</span>
                  </h2>
                  <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
                    👑 PRO Showcase
                  </span>
                </div>

                {embedTrailerUrl && (
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-white/10 shadow-lg bg-black">
                    <iframe
                      src={embedTrailerUrl}
                      title={`${game.title} Trailer`}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}

                {mediaShowcase.screenshots.length > 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    {mediaShowcase.screenshots.map((shotUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightboxUrl(shotUrl)}
                        className="group relative aspect-video rounded-xl overflow-hidden border border-white/10 bg-black/40 cursor-pointer"
                      >
                        <img
                          src={shotUrl}
                          alt={`${game.title} Screenshot ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                          <span className="opacity-0 group-hover:opacity-100 text-[11px] font-bold bg-black/70 text-white px-2.5 py-1 rounded-lg border border-white/20 transition-opacity">
                            Vergrößern
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Custom KI Game Website (Wix-Style) */}
            {websiteConfig?.enabled && (
              <GameWebsiteRenderer config={websiteConfig} fallbackAccentColor={accentColor} />
            )}

            {/* About the Game */}
            {!isSecHidden('description') && (
            <div style={{ order: secOrder('description') }} className="game-card-theme bg-[#13131f]/80 backdrop-blur-xl border border-white/12 rounded-3xl p-6 sm:p-8 shadow-xl">
              <h2 className="text-xl font-bold mb-4 pb-3 border-b border-white/10 flex items-center gap-2">
                <Info className="w-5 h-5" style={{ color: accentColor }} />
                <span>Über das Spiel</span>
              </h2>
              <div className="prose prose-invert max-w-none text-sm leading-relaxed whitespace-pre-wrap opacity-90">
                {game.description || 'Der Entwickler hat noch keine ausführliche Beschreibung hinzugefügt.'}
              </div>

              {/* Tags */}
              {game.tags && game.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mt-6 pt-5 border-t border-white/10">
                  <span className="text-xs font-semibold opacity-60 flex items-center gap-1 mr-1">
                    <Tag className="w-3.5 h-3.5" />
                    Tags:
                  </span>
                  {game.tags.map((t) => (
                    <Link
                      key={t}
                      href={`/?tag=${encodeURIComponent(t)}`}
                      className="text-xs bg-white/10 hover:bg-white/20 transition-colors px-3 py-1 rounded-full border border-white/10 font-medium"
                    >
                      #{t}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            )}

            {/* Achievements Showcase directly in Overview */}
            <div style={{ order: secOrder('description') }}>
              <GameAchievements
                gameId={game.id}
                gameSlug={game.slug}
                gameTitle={game.title}
                accentColor={accentColor}
                isOwner={isOwner}
              />
            </div>

            {/* Custom Widgets & Cards created by Developer */}
            {!isSecHidden('widgets') && pageLayout.widgets.length > 0 && (
              <div style={{ order: secOrder('widgets') }}>
                <GameCustomWidgetsView widgets={pageLayout.widgets} accentColor={accentColor} />
              </div>
            )}

            {/* Steam-Style Patch-Notes-Timeline */}
            <div style={{ order: secOrder('widgets') }}>
              <GamePatchNotesTimeline supabase={supabase} gameId={game.id} />
            </div>

            {/* DLCs & Season Passes */}
            {!isSecHidden('dlcs') && currencyPacks.length > 0 && (
              <div style={{ order: secOrder('dlcs') }} className="game-card-theme bg-[#16202d] border border-[#2a475e] rounded-2xl p-6 sm:p-8 shadow-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2a475e]">
                  <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                    <span>💎</span>
                    <span>In-Game-Währung kaufen (für MichCoins)</span>
                  </h2>
                  <span className="text-xs font-bold bg-[#4c6b22]/50 text-[#beee11] border border-[#a4d007]/40 px-3 py-1 rounded-full">
                    Direkt im Spiel gutgeschrieben
                  </span>
                </div>

                {currencyNotice && (
                  <div
                    className={`p-3 border text-xs font-bold ${
                      currencyNotice.type === 'success'
                        ? 'bg-[#4c6b22]/40 border-[#a4d007]/50 text-[#beee11]'
                        : 'bg-red-500/15 border-red-400/35 text-red-300'
                    }`}
                  >
                    {currencyNotice.text}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {currencyPacks.map((pack) => {
                    const disc = Math.max(0, Math.min(90, Math.round(Number(pack.discount_percent) || 0)));
                    const effPrice = getEffectiveCurrencyPackPrice(pack);
                    return (
                    <div
                      key={pack.id}
                      className="bg-[#0f1722] border border-[#2a475e] hover:border-[#66c0f4] p-4 flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-2xl">{pack.currency_icon}</span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {disc > 0 && (
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-rose-500 text-white">
                                -{disc}% SALE
                              </span>
                            )}
                            {pack.bonus_label && (
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-[#4c6b22] text-[#beee11]">
                                {pack.bonus_label}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-lg font-black text-white">
                          {pack.amount.toLocaleString('de-DE')} {pack.currency_name}
                        </div>
                        <div className="text-[11px] text-[#8fa3b0]">
                          Wird beim Spielstart automatisch gutgeschrieben
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = buyCurrencyPackWithCoins(pack);
                          if (res.success) {
                            const sb = createClient();
                            recordCreatorPurchaseSupport(sb, effPrice).catch(() => {});
                            setCurrencyNotice({
                              type: 'success',
                              text: `✓ ${pack.amount.toLocaleString('de-DE')} ${pack.currency_icon} ${pack.currency_name} gekauft! Wird beim nächsten Spielstart automatisch gutgeschrieben.`,
                            });
                          } else {
                            setCurrencyNotice({
                              type: 'error',
                              text: res.error || 'Kauf fehlgeschlagen.',
                            });
                          }
                        }}
                        className="w-full py-2 bg-[#5c7e10] hover:bg-[#75a114] text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-2"
                      >
                        {disc > 0 && (
                          <span className="line-through opacity-75 text-[10px]">
                            {pack.price_coins.toLocaleString('de-DE')}
                          </span>
                        )}
                        <span>Kaufen · {effPrice.toLocaleString('de-DE')} 🪙</span>
                      </button>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}

            {!isSecHidden('dlcs') && dlcs.length > 0 && (
              <div style={{ order: secOrder('dlcs') }} className="game-card-theme bg-[#13131f]/80 backdrop-blur-xl border border-amber-400/25 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                  <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                    <span>🎟️</span>
                    <span>DLCs &amp; Add-ons für dieses Spiel</span>
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full">
                      {dlcs.length} {dlcs.length === 1 ? 'Paket' : 'Pakete'}
                    </span>
                    <Link
                      href="/library"
                      className="text-xs font-bold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/35 px-3 py-1 rounded-full"
                    >
                      In Bibliothek →
                    </Link>
                  </div>
                </div>

                {dlcNotice && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-bold ${
                      dlcNotice.type === 'success'
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : 'bg-red-500/15 border-red-400/35 text-red-300'
                    }`}
                  >
                    {dlcNotice.text}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {dlcs.map((dlc) => {
                    const owned = ownedDlcIds.includes(dlc.id) || isOwner;
                    const badge = DLC_TYPE_LABELS[dlc.type] || DLC_TYPE_LABELS.dlc;
                    const statusBadge = DLC_STATUS_LABELS[dlc.status || 'live'];
                    const isComingSoon = dlc.status === 'coming_soon';
                    const baseEffectiveCoins = getDlcEffectivePriceCoins(dlc, viewerIsPro);
                    const effectiveCoins = appliedCoupon
                      ? Math.max(0, Math.round(baseEffectiveCoins * (1 - appliedCoupon.discountPercent / 100)))
                      : baseEffectiveCoins;
                    return (
                      <div
                        key={dlc.id}
                        className="rounded-2xl bg-black/35 border border-white/10 overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          {dlc.banner_url && (
                            <img
                              src={dlc.banner_url}
                              alt={dlc.title}
                              className="w-full h-28 object-cover border-b border-white/10"
                            />
                          )}
                          <div className="p-4 space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-2xl">{dlc.icon}</span>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${statusBadge.colorClass}`}
                                >
                                  {statusBadge.label}
                                </span>
                                <span
                                  className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${badge.colorClass}`}
                                >
                                  {badge.label}
                                </span>
                              </div>
                            </div>
                            <h3 className="text-sm font-black text-white">{dlc.title}</h3>
                            {dlc.release_date && (
                              <div className="text-[11px] font-bold text-sky-300">
                                📅 Release: {dlc.release_date}
                              </div>
                            )}
                            {dlc.description && (
                              <p className="text-xs text-zinc-300 leading-relaxed">
                                {dlc.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-white/10">
                          {owned ? (
                            <>
                              <span className="text-xs font-black text-emerald-300 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>Freigeschaltet</span>
                              </span>
                              {dlc.download_url && (
                                <a
                                  href={dlc.download_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  download
                                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs inline-flex items-center gap-1"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Download</span>
                                </a>
                              )}
                            </>
                          ) : isComingSoon ? (
                            <div className="w-full py-2 px-3 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-200 font-black text-xs text-center">
                              ⏳ Bald verfügbar{dlc.release_date ? ` · ${dlc.release_date}` : ''}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                const res = buyDlcWithCoins(
                                  { ...dlc, price_coins: effectiveCoins },
                                  false
                                );
                                if (res.success) {
                                  setOwnedDlcIds(getOwnedDlcIds());
                                  setDlcNotice({
                                    type: 'success',
                                    text: `🎉 "${dlc.title}" freigeschaltet!`,
                                  });
                                } else {
                                  setDlcNotice({
                                    type: 'error',
                                    text: res.error || 'Kauf fehlgeschlagen.',
                                  });
                                }
                              }}
                              className="w-full py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <span>🪙 Mit {effectiveCoins} MichCoins freischalten</span>
                              {viewerIsPro && effectiveCoins < dlc.price_coins && (
                                <span className="text-[10px] bg-black/20 px-1.5 py-0.5 rounded">
                                  -10% PRO
                                </span>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Devlogs directly in Overview */}
            {!isSecHidden('devlogs') && (
              <div style={{ order: secOrder('devlogs') }}>
                <DevlogSection
                  gameId={game.id}
                  creatorId={game.creator_id}
                  initialDevlogs={devlogs}
                  accentColor={accentColor}
                />
              </div>
            )}

            {/* Live Comments, 5-Star Ratings & Creator Replies */}
            {!isSecHidden('reviews') && (
              <div style={{ order: secOrder('reviews') }}>
                <GameReviewsSection
                  gameId={game.id}
                  isOwner={isOwner}
                  accentColor={accentColor}
                />
              </div>
            )}
          </div>

          {/* Right Sidebar (1 Column): Downloads, Pricing & Game Specs */}
          <div className="space-y-6 lg:sticky lg:top-20 self-start">
            {/* Purchase / Download Card */}
            <div className="game-card-theme bg-[#13131f]/85 backdrop-blur-xl border border-white/15 rounded-3xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="text-[11px] uppercase font-bold tracking-wider opacity-60 block">
                    Preis
                  </span>
                  <div className="text-2xl font-black mt-0.5 text-white flex items-center gap-2 flex-wrap">
                    {game.pricing_type === 'free' ? (
                      'Kostenlos'
                    ) : game.pricing_type === 'pwyw' ? (
                      'Zahl was du willst'
                    ) : hasDiscount ? (
                      <>
                        <span className="text-emerald-300">
                          {finalPriceEur.toFixed(2).replace('.', ',')} €
                        </span>
                        <span className="text-sm line-through text-zinc-400 font-semibold">
                          {basePriceEur.toFixed(2).replace('.', ',')} €
                        </span>
                        <span className="text-xs font-black px-2 py-0.5 rounded-full bg-rose-500 text-white">
                          🔥 -{discountPercent}%
                        </span>
                      </>
                    ) : (
                      `${basePriceEur.toFixed(2).replace('.', ',')} €`
                    )}
                  </div>
                </div>
                <span
                  style={{ backgroundColor: `${accentColor}20`, color: accentColor }}
                  className="px-3 py-1 rounded-full text-xs font-extrabold border border-white/10"
                >
                  {game.pricing_type === 'free' ? 'FREE' : 'INDIE'}
                </span>
              </div>

              {/* Downloadable Builds / Purchase */}
              <div className="space-y-3">
                {game.pricing_type === 'pwyw' && (
                  <button
                    type="button"
                    onClick={() => setShowPwywModal(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-pink-500 to-[#fa5c5c] hover:brightness-110 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all hover:scale-[1.02]"
                  >
                    <Heart className="w-4 h-4 fill-white" />
                    <span>Entwickler unterstützen (PWYW)</span>
                  </button>
                )}

                {hasPurchased && game.pricing_type === 'paid' && (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4" />
                      <span>Vollversion gekauft ✓</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleResellGame}
                      className="w-full py-2 px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <span>💸 Spiel weiterverkaufen (+{resaleCoinsValue} 🪙)</span>
                    </button>
                  </div>
                )}

                {((game.pricing_type === 'paid' && !hasPurchased) || dlcs.length > 0) && !isOwner && (
                  <div className="p-3 rounded-2xl bg-black/35 border border-emerald-400/25 space-y-2">
                    <div className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                      🎟️ Rabattcode einlösen
                    </div>
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 px-3 py-2 rounded-xl">
                        <span>
                          {appliedCoupon.code} ({appliedCoupon.discountPercent >= 100 ? '100 % GRATIS' : `-${appliedCoupon.discountPercent} %`})
                        </span>
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={couponCodeInput}
                          onChange={(e) => {
                            setCouponCodeInput(e.target.value.toUpperCase());
                            setCouponNotice(null);
                          }}
                          placeholder="Code z. B. WINTER50"
                          className="flex-1 min-w-0 bg-black/45 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-white uppercase focus:outline-none focus:border-emerald-400"
                        />
                        <button
                          type="button"
                          onClick={handleRedeemCoupon}
                          className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs cursor-pointer shrink-0"
                        >
                          Einlösen
                        </button>
                      </div>
                    )}
                    {couponNotice && (
                      <p
                        className={`text-[11px] font-bold ${
                          couponNotice.type === 'success' ? 'text-emerald-300' : 'text-red-300'
                        }`}
                      >
                        {couponNotice.text}
                      </p>
                    )}
                  </div>
                )}

                <span className="text-xs font-bold uppercase tracking-wider opacity-60 block">
                  Builds &amp; Downloads ({downloadableFiles.length})
                </span>

                {demoFiles.length > 0 && !isLockedBySchedule && !requiresBetaKey && (!maintEval.isDowntimeActive || isOwner) && (
                  <div className="space-y-2 pb-2 border-b border-white/10">
                    <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300 block">
                      🎮 Kostenlose Demo-Downloads ({demoFiles.length})
                    </span>
                    {demoFiles.map((file) => {
                      const PlatformIcon = getPlatformIcon(file.platform);
                      return (
                        <a
                          key={file.id}
                          href={file.file_url}
                          target="_blank"
                          rel="noreferrer"
                          download
                          onClick={(e) => {
                            if (isChunkedBuildUrl(file.file_url)) {
                              e.preventDefault();
                              triggerSmartBuildDownload(file.file_url, file.display_name || 'demo.zip');
                            }
                          }}
                          className="group flex items-center justify-between p-3.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/35 transition-all hover:scale-[1.01]"
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                              <PlatformIcon className="w-5 h-5" />
                            </div>
                            <div className="overflow-hidden">
                              <span className="block text-xs font-bold truncate text-white">
                                {file.display_name.replace(/^\[DEMO\]\s*/i, '')}
                              </span>
                              <span className="text-[11px] text-emerald-300/80 block">
                                DEMO • {file.version ? `v${file.version} • ` : ''}
                                {file.file_size > 0 ? formatBytes(file.file_size) : 'Gratis'}
                              </span>
                            </div>
                          </div>
                          <div className="w-8 h-8 rounded-lg bg-emerald-500 text-black flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-md">
                            <Download className="w-4 h-4" />
                          </div>
                        </a>
                      );
                    })}
                  </div>
                )}

                {maintEval.isDowntimeActive && !isOwner ? (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3 flex items-center gap-2">
                    <Wrench className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Wartungsmodus aktiv: Downloads &amp; Käufe sind vorübergehend pausiert.
                    </span>
                  </p>
                ) : isDownloadsLockedBySchedule ? (
                  <p className="text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-400/30 rounded-xl p-3 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Coming Soon! Vollversion-Downloads werden in {countdown.shortLabel} freigeschaltet.
                    </span>
                  </p>
                ) : requiresPurchaseHeroGate ? (
                  <button
                    type="button"
                    onClick={() => handleStartGameCheckout()}
                    disabled={buyingGame}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black font-black text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
                  >
                    <span>
                      🪙 Mit MichCoins kaufen ({finalPriceCoins.toLocaleString('de-DE')} 🪙)
                      {hasDiscount ? ` · -${discountPercent}%` : ''}
                    </span>
                  </button>
                ) : requiresBetaKey ? (
                  <p className="text-xs text-amber-300/90 bg-amber-400/10 border border-amber-400/25 rounded-xl p-3 flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Downloads sind bis zur Beta-Key-Freischaltung gesperrt.</span>
                  </p>
                ) : fullFiles.length === 0 && demoFiles.length === 0 ? (
                  <p className="text-xs opacity-60">Noch keine Dateien hochgeladen.</p>
                ) : (
                  fullFiles.map((file) => {
                    const PlatformIcon = getPlatformIcon(file.platform);
                    const fileItchInfo = getItchIoInfo(file.file_url);
                    return (
                      <a
                        key={file.id}
                        href={fileItchInfo.isItch ? fileItchInfo.url : file.file_url}
                        target="_blank"
                        rel="noreferrer"
                        download={fileItchInfo.isItch ? undefined : true}
                        onClick={(e) => {
                          if (isChunkedBuildUrl(file.file_url)) {
                            e.preventDefault();
                            triggerSmartBuildDownload(file.file_url, file.display_name || 'game.zip');
                          }
                        }}
                        style={{ borderColor: fileItchInfo.isItch ? '#fa5c5c66' : `${accentColor}40` }}
                        className="group flex items-center justify-between p-3.5 rounded-xl bg-white/5 hover:bg-white/15 border transition-all hover:scale-[1.01]"
                      >
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div
                            style={{
                              backgroundColor: fileItchInfo.isItch ? '#fa5c5c25' : `${accentColor}25`,
                              color: fileItchInfo.isItch ? '#fa5c5c' : accentColor,
                            }}
                            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                          >
                            <PlatformIcon className="w-5 h-5" />
                          </div>
                          <div className="overflow-hidden">
                            <span className="block text-xs font-bold truncate group-hover:text-white">
                              {file.display_name}
                            </span>
                            <span className="text-[11px] opacity-60 block">
                              {file.version ? `v${file.version} • ` : ''}
                              {fileItchInfo.isItch
                                ? fileItchInfo.canEmbed
                                  ? 'itch.io Embed'
                                  : 'itch.io Seite'
                                : file.file_size > 0
                                ? formatBytes(file.file_size)
                                : 'Direkt-Link'}
                            </span>
                          </div>
                        </div>

                        <div
                          style={{ backgroundColor: fileItchInfo.isItch ? '#fa5c5c' : accentColor }}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 group-hover:scale-110 transition-transform shadow-md"
                        >
                          {fileItchInfo.isItch ? (
                            <ExternalLink className="w-4 h-4" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </div>
                      </a>
                    );
                  })
                )}
              </div>
            </div>

            {/* Public Player Analytics Card (Visible to Everyone) */}
            <div className="game-card-theme bg-[#12121e]/90 border border-white/10 rounded-2xl p-5 text-xs space-y-4 shadow-xl">
              <div className="font-black text-sm text-white pb-2 border-b border-white/10 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  <span>📊 Öffentliche Spieler-Zahlen</span>
                </span>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30">
                  Live
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                  <div className="text-[10px] font-bold uppercase text-zinc-400">Gesamt-Plays</div>
                  <div className="text-xl font-black text-white mt-0.5">
                    {publicAnalytics.plays.toLocaleString('de-DE')}
                  </div>
                </div>
                <div className="rounded-xl bg-black/35 border border-white/10 p-3">
                  <div className="text-[10px] font-bold uppercase text-zinc-400">Spielzeit</div>
                  <div className="text-sm font-black text-emerald-300 mt-1">
                    {formatPublicPlaytime(publicAnalytics.totalSeconds)}
                  </div>
                </div>
              </div>

              {(Number(publicAnalytics.livePlayers || 0) > 0 || Number(publicAnalytics.liveBots || 0) > 0) && (
                <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/30 p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-black uppercase text-emerald-300">
                      🟢 Live im Spiel
                    </div>
                    <div className="text-[11px] text-zinc-300">
                      {Number(publicAnalytics.liveBots || 0) > 0
                        ? `inkl. ${publicAnalytics.liveBots} Ingame-Bots`
                        : 'Aktive Spieler'}
                    </div>
                  </div>
                  <div className="text-xl font-black text-emerald-300">
                    {Number(publicAnalytics.livePlayers || 0).toLocaleString('de-DE')}
                  </div>
                </div>
              )}

              {(() => {
                const days = Array.from({ length: 7 }, (_, i) => {
                  const d = new Date(Date.now() - (6 - i) * 86400000);
                  const key = d.toISOString().slice(0, 10);
                  return {
                    key,
                    label: d.toLocaleDateString('de-DE', { weekday: 'short' }),
                    val: Number(publicAnalytics.daily?.[key] || 0),
                  };
                });
                const maxVal = Math.max(1, ...days.map((x) => x.val));
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-zinc-400">
                      <span>Plays (Letzte 7 Tage)</span>
                      <span>Heute: {days[6]?.val || 0}</span>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 items-end h-12 pt-1">
                      {days.map((d) => (
                        <div key={d.key} className="flex flex-col items-center gap-1 h-full justify-end">
                          <div
                            title={`${d.label}: ${d.val} Plays`}
                            style={{
                              height: `${Math.max(12, Math.round((d.val / maxVal) * 100))}%`,
                              backgroundColor: d.val > 0 ? accentColor : 'rgba(255,255,255,0.12)',
                            }}
                            className="w-full rounded-t transition-all"
                          />
                          <span className="text-[9px] text-zinc-500">{d.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Game Information & Specs Card */}
            <div className="game-card-theme bg-black/25 border border-white/10 rounded-2xl p-5 text-xs space-y-3 opacity-90">
              <div className="font-bold text-sm text-white pb-2 border-b border-white/10 flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{ color: accentColor }} />
                <span>Spiel-Details</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="opacity-65">Status</span>
                <span className={`font-bold flex items-center gap-1 ${maintEval.isDowntimeActive ? 'text-amber-400' : statusConfig.textColor}`}>
                  {maintEval.isDowntimeActive ? '🛠️ Wartungsmodus' : `${statusConfig.icon} ${statusConfig.label}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="opacity-65">Plattformen</span>
                <span className="font-semibold capitalize">
                  {Array.from(new Set(downloadableFiles.map((f) => f.platform))).join(', ') || 'Web'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="opacity-65">Genre</span>
                <span className="font-semibold">{game.genre}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="opacity-65">Letztes Update</span>
                <span className="font-semibold">
                  {new Date(game.updated_at || game.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {activeTab === 'achievements' && (
        <div className="animate-in fade-in duration-200">
          <GameAchievements
            gameId={game.id}
            gameSlug={game.slug}
            gameTitle={game.title}
            accentColor={accentColor}
            isOwner={isOwner}
          />
        </div>
      )}

      {activeTab === 'devlogs' && (
        <div className="animate-in fade-in duration-200">
          <DevlogSection
            gameId={game.id}
            creatorId={game.creator_id}
            initialDevlogs={devlogs}
            accentColor={accentColor}
          />
        </div>
      )}

      {activeTab === 'downloads' && (
        <div className="game-card-theme bg-[#13131f]/90 backdrop-blur-xl border border-white/12 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 mb-2">
                <Package className="w-3 h-3" />
                <span>ZIP &amp; Release Builds</span>
              </span>
              <h2 className="text-2xl font-black text-white">
                Alle Builds &amp; Downloads
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Lade dir die ZIP/Build-Datei herunter oder starte das Spiel direkt oben im Browser-Player (Run).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="text-xs font-black bg-white/10 border border-white/10 px-3.5 py-2 rounded-xl text-zinc-200">
                {downloadableFiles.length} {downloadableFiles.length === 1 ? 'Datei' : 'Dateien'}
              </span>
              {webPlayableFile && (
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  style={{ backgroundColor: accentColor }}
                  className="px-4 py-2 rounded-xl text-white font-black text-xs shadow-lg hover:brightness-110 cursor-pointer"
                >
                  ▶ Zum Browser-Player (Run)
                </button>
              )}
            </div>
          </div>

          {latestBuildInfo && (
            <div className="bg-[#0f1722] border border-[#2a475e] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {latestBuildFresh && (
                    <span className="bg-[#a4d007] text-black text-[9px] font-black uppercase px-1.5 py-0.5 animate-pulse">
                      ZIP AKTUALISIERT
                    </span>
                  )}
                  <span className="text-[10px] font-bold uppercase text-[#66c0f4]">
                    Letzter Build: v{latestBuildInfo.version.replace(/^v/i, '')}
                  </span>
                  <span className="text-[11px] text-[#8f98a0]">
                    · {formatBuildRelativeTime(latestBuildInfo.updatedAt)}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate">
                  📦 {latestBuildInfo.fileName}{' '}
                  <span className="text-[#8f98a0] font-normal">
                    ({latestBuildInfo.platform}
                    {latestBuildInfo.fileSize > 0 ? ` · ${formatBytes(latestBuildInfo.fileSize)}` : ''})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 shrink-0">
                <span className="text-[10px] font-bold px-2 py-1 bg-[#16202d] border border-[#2a475e] text-[#66c0f4]">
                  SDK: Workshop
                </span>
                <span className="text-[10px] font-bold px-2 py-1 bg-[#16202d] border border-[#2a475e] text-[#66c0f4]">
                  SDK: Cups
                </span>
                {dlcs.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-1 bg-[#16202d] border border-[#a4d007]/50 text-[#beee11]">
                    DLC ({dlcs.length})
                  </span>
                )}
                {currencyPacks.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-1 bg-[#16202d] border border-amber-400/50 text-amber-300">
                    Coins ({currencyPacks.length})
                  </span>
                )}
              </div>
            </div>
          )}

          {demoFiles.length > 0 && !isLockedBySchedule && !requiresBetaKey && (
            <div className="mb-6 space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-300">
                🎮 Kostenlose Demo-Builds ({demoFiles.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {demoFiles.map((file) => {
                  const PlatformIcon = getPlatformIcon(file.platform);
                  return (
                    <a
                      key={file.id}
                      href={file.file_url}
                      target="_blank"
                      rel="noreferrer"
                      download
                      onClick={(e) => {
                        if (isChunkedBuildUrl(file.file_url)) {
                          e.preventDefault();
                          triggerSmartBuildDownload(file.file_url, file.display_name || 'demo.zip');
                        }
                      }}
                      className="group flex items-center justify-between p-4 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/35 transition-all hover:scale-[1.01]"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                          <PlatformIcon className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-white truncate">
                              {file.display_name.replace(/^\[DEMO\]\s*/i, '')}
                            </span>
                            <span className="text-[10px] font-black bg-emerald-500/25 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-400/30">
                              DEMO
                            </span>
                          </div>
                          <span className="text-xs text-zinc-400 block mt-0.5">
                            Plattform: <strong className="capitalize">{file.platform}</strong>
                            {file.version ? ` • v${file.version}` : ''}
                            {file.file_size > 0 ? ` • ${formatBytes(file.file_size)}` : ''}
                          </span>
                        </div>
                      </div>
                      <div className="px-4 py-2 rounded-xl bg-emerald-500 text-black font-black text-xs flex items-center gap-1.5 shadow-md group-hover:scale-105 transition-transform shrink-0">
                        <Download className="w-4 h-4" />
                        <span>Demo</span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {isDownloadsLockedBySchedule ? (
            <div className="text-center py-10 text-indigo-300 text-sm font-bold">
              ⏳ Vollversion-Downloads werden in {countdown.shortLabel} freigeschaltet.
            </div>
          ) : requiresPurchase ? (
            <div className="text-center py-12 space-y-4">
              <p className="text-sm text-zinc-300">
                Schalte dieses Spiel mit{' '}
                <strong className="text-amber-300">
                  {finalPriceCoins.toLocaleString('de-DE')} 🪙 MichCoins
                </strong>{' '}
                ({finalPriceEur.toFixed(2).replace('.', ',')} €) frei, um alle Downloads zu nutzen.
              </p>
              <button
                type="button"
                onClick={() => handleStartGameCheckout()}
                disabled={buyingGame}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black font-black text-xs shadow-lg cursor-pointer"
              >
                <span>🪙 Jetzt kaufen ({finalPriceCoins.toLocaleString('de-DE')} 🪙)</span>
              </button>
            </div>
          ) : requiresBetaKey ? (
            <div className="text-center py-12 text-amber-300 text-sm font-bold">
              🔒 Downloads sind bis zur Beta-Key-Freischaltung oben gesperrt.
            </div>
          ) : fullFiles.length === 0 && demoFiles.length === 0 ? (
            <div className="text-center py-12 text-zinc-400 text-sm">
              Es wurden noch keine Download-Dateien hochgeladen.
            </div>
          ) : fullFiles.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {fullFiles.map((file) => {
                const PlatformIcon = getPlatformIcon(file.platform);
                const fileItchInfo = getItchIoInfo(file.file_url);
                return (
                  <a
                    key={file.id}
                    href={fileItchInfo.isItch ? fileItchInfo.url : file.file_url}
                    target="_blank"
                    rel="noreferrer"
                    download={fileItchInfo.isItch ? undefined : true}
                    onClick={(e) => {
                      if (isChunkedBuildUrl(file.file_url)) {
                        e.preventDefault();
                        triggerSmartBuildDownload(file.file_url, file.display_name || 'game.zip');
                      }
                    }}
                    className="group flex items-center justify-between p-4 rounded-2xl bg-black/40 hover:bg-white/10 border border-white/10 transition-all hover:scale-[1.01]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        style={{
                          backgroundColor: fileItchInfo.isItch ? '#fa5c5c25' : `${accentColor}25`,
                          color: fileItchInfo.isItch ? '#fa5c5c' : accentColor,
                        }}
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                      >
                        <PlatformIcon className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-white truncate">
                            {file.display_name}
                          </span>
                          {fileItchInfo.isItch ? (
                            <span className="text-[10px] font-bold bg-[#fa5c5c]/20 text-[#ff9b9b] px-2 py-0.5 rounded-full border border-[#fa5c5c]/40">
                              {fileItchInfo.canEmbed ? 'itch.io Embed' : 'itch.io'}
                            </span>
                          ) : file.is_web_playable ? (
                            <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                              Web-Build
                            </span>
                          ) : null}
                        </div>
                        <span className="text-xs text-zinc-400 block mt-0.5">
                          Plattform: <strong className="capitalize">{file.platform}</strong>
                          {file.version ? ` • v${file.version}` : ''}
                          {fileItchInfo.isItch
                            ? ' • itch.io Release'
                            : file.file_size > 0
                            ? ` • ${formatBytes(file.file_size)}`
                            : ''}
                        </span>
                      </div>
                    </div>

                    <div
                      style={{ backgroundColor: fileItchInfo.isItch ? '#fa5c5c' : accentColor }}
                      className="px-4 py-2 rounded-xl text-white font-bold text-xs flex items-center gap-1.5 shadow-md group-hover:scale-105 transition-transform shrink-0"
                    >
                      {fileItchInfo.isItch ? (
                        <>
                          <ExternalLink className="w-4 h-4" />
                          <span>Auf itch.io</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          <span>Download</span>
                        </>
                      )}
                    </div>
                  </a>
                );
              })}
            </div>
          ) : null}
        </div>
      )}

      {/* itch.io-style Pay What You Want (PWYW) Modal */}
      {showPwywModal && (
        <div
          onClick={() => setShowPwywModal(false)}
          className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md p-4 flex items-center justify-center animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#161622] border border-white/15 rounded-3xl p-6 sm:p-8 text-white shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400">
                  <Heart className="w-4 h-4 fill-pink-400" />
                </div>
                <div>
                  <h3 className="font-black text-base">Zahl was du willst</h3>
                  <p className="text-[11px] text-zinc-400">{game.title} unterstützen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPwywModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              Dieses Spiel ist kostenlos spielbar! Wenn es dir gefällt, kannst du den Entwickler freiwillig mit <strong>MichCoins</strong> unterstützen (1 € = 100 🪙):
            </p>

            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-3 gap-2.5">
              {['2.00', '5.00', '10.00'].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setPwywAmount(amt)}
                  className={`py-2.5 rounded-xl font-black text-xs border transition-all cursor-pointer ${
                    Number(pwywAmount) === Number(amt)
                      ? 'bg-[#fa5c5c] border-[#fa5c5c] text-white shadow-md'
                      : 'bg-black/40 border-white/10 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {amt.replace('.', ',')} €
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Eigener Betrag in Euro (min. 1,00 €)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  step="0.50"
                  value={pwywAmount}
                  onChange={(e) => setPwywAmount(e.target.value)}
                  className="flex-1 bg-black/50 border border-[#2d2d3f] rounded-xl px-4 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-[#fa5c5c]"
                />
                <span className="text-sm font-black text-zinc-400">€</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleStartGameCheckout(Number(pwywAmount))}
                disabled={buyingGame || Number(pwywAmount) < 1}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black font-black text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
              >
                {buyingGame ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sende MichCoins...</span>
                  </>
                ) : (
                  <>
                    <span>
                      🪙 Mit {euroToMichCoins(Number(pwywAmount || 0)).toLocaleString('de-DE')} 🪙 unterstützen
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowPwywModal(false)}
                className="w-full py-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                Nein danke, einfach kostenlos weiterspielen →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Demo-to-Full-Version Upgrade Modal */}
      {showDemoUpgradeModal && (
        <div
          onClick={() => setShowDemoUpgradeModal(false)}
          className="fixed inset-0 z-[9998] bg-black/80 backdrop-blur-md p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#161624] border border-emerald-400/40 p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                🔓 Vollversion freischalten
              </span>
              <button
                type="button"
                onClick={() => setShowDemoUpgradeModal(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-2xl font-black text-white">{game.title}</h3>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Dir gefällt die Demo? Schalte jetzt die komplette Vollversion inklusive aller Level & Downloads direkt mit <strong>MichCoins</strong> frei!
              </p>
            </div>

            <div className="rounded-2xl bg-black/40 border border-white/10 p-4 flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-400">Preis der Vollversion</span>
              <div className="flex items-center gap-2">
                {hasDiscount && (
                  <span className="text-xs line-through text-zinc-500">
                    {euroToMichCoins(basePriceEur).toLocaleString('de-DE')} 🪙
                  </span>
                )}
                <span className="text-xl font-black text-amber-300">
                  {finalPriceCoins.toLocaleString('de-DE')} 🪙
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => handleStartGameCheckout(undefined)}
                disabled={buyingGame}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black font-black text-sm flex items-center justify-center gap-2 shadow-xl cursor-pointer disabled:opacity-50"
              >
                {buyingGame ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Schalte frei...</span>
                  </>
                ) : (
                  <>
                    <span>🪙 Jetzt freischalten ({finalPriceCoins.toLocaleString('de-DE')} 🪙)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowDemoUpgradeModal(false)}
                className="w-full py-2 text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
              >
                Zurück zur Demo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Game Modal */}
      {showReportModal && (
        <div
          onClick={() => setShowReportModal(false)}
          className="fixed inset-0 z-[9998] bg-black/80 backdrop-blur-md p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#161624] border border-red-400/35 p-6 sm:p-7 space-y-5 shadow-2xl text-white"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-500/20 border border-red-400/35 flex items-center justify-center text-red-300">
                  <Flag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-base">Spiel melden</h3>
                  <p className="text-[11px] text-zinc-400 truncate max-w-[230px]">
                    {game.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportSubmitted ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-black text-white">Meldung gesendet!</h4>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Danke für deinen Hinweis. Wir prüfen den Fall schnellstmöglich, um mich.io sicher zu halten.
                </p>
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
                >
                  Schließen
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setReporting(true);
                  try {
                    const supabase = createClient();
                    await submitGameReport(supabase, {
                      gameId: game.id,
                      gameSlug: game.slug,
                      gameTitle: game.title,
                      reason: reportReason,
                      details: reportDetails,
                    });
                    setReportSubmitted(true);
                    setReportDetails('');
                  } finally {
                    setReporting(false);
                  }
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Grund auswählen
                  </label>
                  <div className="space-y-2">
                    {REPORT_REASONS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setReportReason(r.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          reportReason === r.id
                            ? 'bg-red-500/15 border-red-400/50 text-white'
                            : 'bg-black/35 border-white/10 text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        <div className="text-xs font-extrabold flex items-center gap-2">
                          <span>{r.icon}</span>
                          <span>{r.label}</span>
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">{r.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Details (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Was genau ist aufgefallen?"
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-red-400"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    disabled={reporting}
                    className="px-5 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-white font-black text-xs shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    {reporting ? 'Sende...' : 'Meldung absenden'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Lightbox Modal for Screenshots */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center animate-in fade-in duration-150"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-5 right-5 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Screenshot Zoom"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-2xl border border-white/15 shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
