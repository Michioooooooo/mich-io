'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game, GameFile } from '@/types/database';
import { formatBytes } from '@/lib/utils';
import {
  UploadCloud,
  FileArchive,
  Image as ImageIcon,
  Palette,
  DollarSign,
  Tag,
  CheckCircle2,
  AlertCircle,
  Monitor,
  Apple,
  Terminal,
  Globe,
  Trash2,
  Plus,
  ArrowLeft,
  ExternalLink,
  Eye,
  Save,
  Gamepad2,
  ShieldAlert,
  Wrench,
  Clock,
  AlertTriangle,
  Trophy,
  Copy,
  Check,
  Sparkles,
  Code,
  Key,
  Play,
  HelpCircle,
  Type,
  Layout,
  Sliders,
  Wand2,
  BarChart3,
  Film,
  Crown,
  Lock,
} from 'lucide-react';
import {
  isPremiumUser,
  isStudioVipUser,
  getGameAnalytics,
  getGameMediaShowcase,
  saveGameMediaShowcase,
  GameAnalyticsData,
} from '@/lib/premiumStore';
import { DEV_STATUS_OPTIONS, DevStatus } from '@/lib/devStatus';
import {
  getGameBetaConfig,
  saveGameBetaConfig,
  generateRandomBetaKey,
} from '@/lib/betaKeysStore';
import {
  DevCoupon,
  getGameCoupons,
  createGameCoupon,
  deleteGameCoupon,
} from '@/lib/devCouponsStore';
import {
  getGameDiscount,
  saveGameDiscount,
  calculateDiscountedPrice,
} from '@/lib/discountStore';
import { getOwnedItemIds } from '@/lib/coinsStore';
import {
  MAINT_BANNER_TEMPLATES,
  MAINT_PHASES,
  MAINT_REASON_TAGS,
  MaintenanceBannerTemplate,
  MaintenancePhase,
  MaintenanceReasonTag,
  fetchGameMaintLiveMeta,
  getGameMaintenanceWindow,
  saveGameMaintLiveMeta,
  saveGameMaintenanceWindow,
} from '@/lib/maintenanceScheduleStore';
import {
  fetchGameDevBuildConfig,
  saveGameDevBuildConfig,
} from '@/lib/devBuildStore';
import { LIVE_PLAYERS_JS_SNIPPET } from '@/lib/publicAnalyticsStore';
import { evaluateGameAgainstRules } from '@/lib/rulesEngine';
import {
  detectExternalFileHoster,
  getItchIoInfo,
  normalizeExternalBuildUrl,
  uploadBuildFileSmart,
} from '@/lib/buildUrlHelper';
import GameWebsiteBuilderPanel from '@/components/GameWebsiteBuilderPanel';
import GamePageLayoutEditor from '@/components/GamePageLayoutEditor';
import GameCurrencyEditor from '@/components/GameCurrencyEditor';
import GamePatchNotesEditor from '@/components/GamePatchNotesEditor';
import GameVipDiscountEditor from '@/components/GameVipDiscountEditor';
import GameAgeRatingEditor from '@/components/GameAgeRatingEditor';
import GameLoaderEditor from '@/components/GameLoaderEditor';
import GameCardStyleEditor from '@/components/GameCardStyleEditor';
import GamePlaytestEditor from '@/components/GamePlaytestEditor';
import { recordBuildUpdate } from '@/lib/buildUpdateStore';
import {
  getGameReleaseAt,
  saveGameReleaseAt,
  toDatetimeLocalValue,
  getGameDemoOnlyComingSoon,
  saveGameDemoOnlyComingSoon,
} from '@/lib/releaseScheduleStore';
import {
  getGameDemoEnabled,
  saveGameDemoEnabled,
  DEMO_UPGRADE_SNIPPET,
  isFileMarkedDemo,
  setDemoFileOverride,
} from '@/lib/demoUpgradeStore';
import {
  THEME_FONTS,
  THEME_PATTERNS,
  THEME_BORDER_STYLES,
  THEME_BUTTON_STYLES,
  THEME_PLAYER_FRAMES,
  THEME_BADGE_STYLES,
  ButtonStyleId,
  PlayerFrameId,
  BadgeStyleId,
  fetchGameButtonStyle,
  saveGameButtonStyle,
  fetchGameUiStyles,
  saveGameUiStyles,
  QUICK_THEME_PRESETS,
  getPatternStyles,
  QuickPreset,
} from '@/lib/themeStyles';
import {
  Achievement,
  RARITY_CONFIG,
  DEFAULT_XP_BY_RARITY,
  TrophyRarity,
} from '@/lib/achievements';
import {
  fetchGameCustomAchievements,
  saveGameCustomAchievement,
  deleteGameCustomAchievement,
  unlockAchievement,
} from '@/lib/achievementsStore';
import {
  GameDlc,
  DlcType,
  DlcStatus,
  DLC_TYPE_LABELS,
  DLC_STATUS_LABELS,
  fetchGameDlcs,
  createGameDlc,
  removeGameDlc,
} from '@/lib/dlcStore';
import {
  DEFAULT_FREE_WEEKEND,
  FreeWeekendConfig,
  fetchFreeWeekend,
  saveFreeWeekend,
  getNextWeekendWindow,
  isFreeWeekendActive,
  isFreeWeekendUpcoming,
} from '@/lib/freeWeekendStore';
import ScrambleText from '@/components/ScrambleText';

type EditStudioTab = 'info' | 'builds' | 'design' | 'pricing' | 'content' | 'ops';

const GENRES = [
  'Action',
  'Adventure',
  'RPG',
  'Horror',
  'Puzzle',
  'Platformer',
  'Strategy',
  'Simulation',
  'Visual Novel',
  'Sandbox',
  'Other',
];

export default function EditGamePage({ idOverride }: { idOverride?: string } = {}) {
  const params = useParams();
  const router = useRouter();
  const gameIdentifier = idOverride || (params.id as string);
  const supabase = createClient();

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [game, setGame] = useState<Game | null>(null);
  const [existingFiles, setExistingFiles] = useState<GameFile[]>([]);

  // Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('Action');
  const [tagsInput, setTagsInput] = useState('');
  const [pricingType, setPricingType] = useState<'free' | 'pwyw' | 'paid'>('free');
  const [minPrice, setMinPrice] = useState('0');
  const [suggestedPrice, setSuggestedPrice] = useState('5.00');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [scheduledReleaseAt, setScheduledReleaseAt] = useState<string>('');
  const [demoDuringComingSoon, setDemoDuringComingSoon] = useState<boolean>(false);
  const [allowDemoPlay, setAllowDemoPlay] = useState<boolean>(false);
  const [copiedDemoSnippet, setCopiedDemoSnippet] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [devStatus, setDevStatus] = useState<DevStatus>('released');
  const [isBetaLocked, setIsBetaLocked] = useState(false);
  const [betaKeys, setBetaKeys] = useState<string[]>([]);
  const [newBetaKeyInput, setNewBetaKeyInput] = useState('');
  const [copiedBetaKey, setCopiedBetaKey] = useState<string | null>(null);

  // Downtime / Maintenance State
  const [isDowntime, setIsDowntime] = useState(false);
  const [downtimeReason, setDowntimeReason] = useState('');
  const [downtimeEstimatedEnd, setDowntimeEstimatedEnd] = useState('');

  // Access Control State
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  // Custom Page Theme Colors & Extended Styler
  const [bgColor, setBgColor] = useState('#0f172a');
  const [textColor, setTextColor] = useState('#f8fafc');
  const [accentColor, setAccentColor] = useState('#fa5c5c');
  const [themeFont, setThemeFont] = useState('inter');
  const [themePattern, setThemePattern] = useState('none');
  const [themeBgImage, setThemeBgImage] = useState('');
  const [themeBgDim, setThemeBgDim] = useState(0);
  const [themeBorderStyle, setThemeBorderStyle] = useState('rounded');
  const [buttonStyle, setButtonStyle] = useState<ButtonStyleId>('arcade-block');
  const [playerFrame, setPlayerFrame] = useState<PlayerFrameId>('standard');
  const [badgeStyle, setBadgeStyle] = useState<BadgeStyleId>('arcade-stamp');

  // Cover Image
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  // New Build Form
  const [showAddBuild, setShowAddBuild] = useState(false);
  const [buildFile, setBuildFile] = useState<File | null>(null);
  const [buildSourceType, setBuildSourceType] = useState<'upload' | 'itch' | 'url'>('url');
  const [externalBuildUrl, setExternalBuildUrl] = useState('');
  const [externalBuildName, setExternalBuildName] = useState('');
  const [buildPlatform, setBuildPlatform] = useState<'windows' | 'mac' | 'linux' | 'web'>('web');
  const [buildVersion, setBuildVersion] = useState('1.1.0');
  const [isWebPlayable, setIsWebPlayable] = useState(true);
  const [isDemoBuild, setIsDemoBuild] = useState(false);

  // Action states
  const [activeTab, setActiveTab] = useState<EditStudioTab>('info');
  const [freeWeekend, setFreeWeekend] = useState<FreeWeekendConfig>(DEFAULT_FREE_WEEKEND);
  const [freeWeekendSaving, setFreeWeekendSaving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Custom In-Game Achievements State
  const [customAchievements, setCustomAchievements] = useState<Achievement[]>([]);
  const [loadingAchievements, setLoadingAchievements] = useState(false);
  const [showAddAchievement, setShowAddAchievement] = useState(false);
  const [achSuccess, setAchSuccess] = useState<string | null>(null);
  const [achError, setAchError] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);

  // New Achievement Form fields
  const [achTitle, setAchTitle] = useState('');
  const [achKey, setAchKey] = useState('');
  const [achKeyEdited, setAchKeyEdited] = useState(false);
  const [achDesc, setAchDesc] = useState('');
  const [achIcon, setAchIcon] = useState('🏆');
  const [achRarity, setAchRarity] = useState<TrophyRarity>('bronze');
  const [achXp, setAchXp] = useState(50);
  const [achIsSecret, setAchIsSecret] = useState(false);
  const [savingAchievement, setSavingAchievement] = useState(false);

  // DLCs & Season Passes State
  const [dlcs, setDlcs] = useState<GameDlc[]>([]);
  const [showAddDlc, setShowAddDlc] = useState(false);
  const [dlcTitle, setDlcTitle] = useState('');
  const [dlcType, setDlcType] = useState<DlcType>('dlc');
  const [dlcIcon, setDlcIcon] = useState('🎟️');
  const [dlcPriceCoins, setDlcPriceCoins] = useState(100);
  const [dlcDesc, setDlcDesc] = useState('');
  const [dlcDownloadUrl, setDlcDownloadUrl] = useState('');
  const [dlcBannerUrl, setDlcBannerUrl] = useState('');
  const [dlcReleaseDate, setDlcReleaseDate] = useState('');
  const [dlcStatus, setDlcStatus] = useState<DlcStatus>('live');
  const [savingDlc, setSavingDlc] = useState(false);

  // Inline Build / Download Edit State
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [editFileName, setEditFileName] = useState('');
  const [editFileVersion, setEditFileVersion] = useState('');
  const [editFilePlatform, setEditFilePlatform] = useState<GameFile['platform']>('web');
  const [editFileUrl, setEditFileUrl] = useState('');
  const [editFileWebPlayable, setEditFileWebPlayable] = useState(false);
  const [editBuildUploadFile, setEditBuildUploadFile] = useState<File | null>(null);
  const [savingFileEdit, setSavingFileEdit] = useState(false);

  // Dev Build (2. ZIP mit Passwort) State
  const [devZipEnabled, setDevZipEnabled] = useState(false);
  const [devZipUrl, setDevZipUrl] = useState('');
  const [devZipName, setDevZipName] = useState('dev-build.zip');
  const [devZipPassword, setDevZipPassword] = useState('');
  const [devZipVersion, setDevZipVersion] = useState('dev-1.0');
  const [devZipFile, setDevZipFile] = useState<File | null>(null);
  const [savingDevZip, setSavingDevZip] = useState(false);
  const [devZipNotice, setDevZipNotice] = useState<string | null>(null);

  // Dev Coupons & Rabattcodes State
  const [devCoupons, setDevCoupons] = useState<DevCoupon[]>([]);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDiscount, setNewCouponDiscount] = useState(50);
  const [newCouponMaxUses, setNewCouponMaxUses] = useState(10);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [copiedCouponId, setCopiedCouponId] = useState<string | null>(null);

  // Premium PRO & VIP Features State
  const [isPremium, setIsPremium] = useState(false);
  const [isStudioVip, setIsStudioVip] = useState(false);
  const [vipPromoPreset, setVipPromoPreset] = useState<QuickPreset | null>(null);
  const [ownedShopIds, setOwnedShopIds] = useState<string[]>([]);
  const [shopThemePromo, setShopThemePromo] = useState<QuickPreset | null>(null);
  const [schedStart, setSchedStart] = useState('');
  const [schedEnd, setSchedEnd] = useState('');
  const [schedReason, setSchedReason] = useState('');
  const [schedTemplate, setSchedTemplate] = useState<MaintenanceBannerTemplate>('hazard');
  const [schedReasonTag, setSchedReasonTag] = useState<MaintenanceReasonTag>('update');
  const [schedWarnMins, setSchedWarnMins] = useState<number>(30);
  const [maintPhase, setMaintPhase] = useState<MaintenancePhase>(2);
  const [schedSavedMsg, setSchedSavedMsg] = useState<string | null>(null);
  const [endDevlogText, setEndDevlogText] = useState('');
  const [endingWithDevlog, setEndingWithDevlog] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<GameAnalyticsData>({
    plays: 0,
    totalSeconds: 0,
    dailyPlays: [0, 0, 0, 0, 0, 0, 0],
  });
  const [trailerUrl, setTrailerUrl] = useState('');
  const [screenshotsInput, setScreenshotsInput] = useState('');
  const [mediaSavedMsg, setMediaSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    const updatePrem = () => {
      setIsPremium(isPremiumUser());
      setIsStudioVip(isStudioVipUser());
      setOwnedShopIds(getOwnedItemIds());
    };
    updatePrem();
    window.addEventListener('mich-premium-updated', updatePrem);
    window.addEventListener('mich-coins-updated', updatePrem);
    return () => {
      window.removeEventListener('mich-premium-updated', updatePrem);
      window.removeEventListener('mich-coins-updated', updatePrem);
    };
  }, []);

  useEffect(() => {
    if (game?.id) {
      setDevCoupons(getGameCoupons(game.id));
      const win = getGameMaintenanceWindow(game.id);
      if (win) {
        setSchedStart(toDatetimeLocalValue(win.startIso));
        setSchedEnd(toDatetimeLocalValue(win.endIso));
        setSchedReason(win.reason || '');
        if (win.bannerTemplate) setSchedTemplate(win.bannerTemplate);
        if (win.reasonTag) setSchedReasonTag(win.reasonTag);
        if (win.warnMinutesBefore) setSchedWarnMins(win.warnMinutesBefore);
      }
      fetchGameMaintLiveMeta(supabase, game.id).then((m) => {
        setMaintPhase(m.phase);
        setSchedTemplate(m.template);
        setSchedReasonTag(m.reasonTag);
      });
      fetchGameDevBuildConfig(game.id).then((cfg) => {
        if (cfg) {
          setDevZipEnabled(cfg.enabled);
          setDevZipUrl(cfg.devZipUrl);
          setDevZipName(cfg.devZipName || 'dev-build.zip');
          setDevZipPassword(cfg.devZipPassword);
          setDevZipVersion(cfg.version || 'dev');
        }
      });
    }
  }, [game?.id]);

  // 1. Fetch Auth & Game
  useEffect(() => {
    async function loadGameData() {
      try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user || null;
        setCurrentUser(user);

        // Fetch game by id or slug
        let query = supabase
          .from('games')
          .select('*, files:game_files(*)');

        // Check if gameIdentifier is a UUID
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(gameIdentifier);
        if (isUUID) {
          query = query.eq('id', gameIdentifier);
        } else {
          query = query.eq('slug', gameIdentifier);
        }

        const { data: gameData, error: gameErr } = await query.single();

        if (gameErr || !gameData) {
          throw new Error(gameErr?.message || 'Spiel wurde nicht gefunden.');
        }

        const g = gameData as Game;
        setGame(g);

        // STRICT ACCESS CONTROL: Only the game owner can edit!
        if (!user || user.id !== g.creator_id) {
          setIsUnauthorized(true);
          setError('Zugriff verweigert: Nur der Ersteller und Besitzer dieses Spiels darf es bearbeiten oder neue Updates hochladen.');
          return;
        }

        setTitle(g.title);
        setSlug(g.slug);
        setTagline(g.tagline || '');
        setDescription(g.description || '');
        setGenre(g.genre || 'Action');
        setTagsInput(g.tags ? g.tags.join(', ') : '');
        setPricingType(g.pricing_type || 'free');
        setMinPrice(String(g.min_price || '0'));
        setSuggestedPrice(String(g.suggested_price || '0'));
        const discCfg = getGameDiscount(g.id, (g as any).discount_percent);
        setDiscountPercent(discCfg.discountPercent);
        const relIso = getGameReleaseAt(g.id, (g as any).release_at);
        setScheduledReleaseAt(toDatetimeLocalValue(relIso));
        setDemoDuringComingSoon(
          getGameDemoOnlyComingSoon(g.id, (g as any).demo_during_coming_soon)
        );
        setAllowDemoPlay(getGameDemoEnabled(g.id, (g as any).allow_demo_play));
        fetchFreeWeekend(supabase, g.id).then((fw) => setFreeWeekend(fw));
        setIsPublished(g.is_published ?? true);
        let localDevStatus: DevStatus | null = null;
        if (typeof window !== 'undefined') {
          try {
            const rawStatus = localStorage.getItem(`mich_game_dev_status_${g.id}`);
            if (rawStatus) localDevStatus = rawStatus as DevStatus;
          } catch {}
        }
        setDevStatus((g.dev_status || localDevStatus || 'released') as DevStatus);

        // Load Alpha/Beta Keys config
        const betaCfg = getGameBetaConfig(g.id, g.is_beta_locked, g.beta_keys);
        setIsBetaLocked(betaCfg.isBetaLocked);
        setBetaKeys(betaCfg.betaKeys);

        // Downtime / Maintenance Mode
        setIsDowntime(g.is_downtime ?? false);
        setDowntimeReason(g.downtime_reason || '');
        if (g.downtime_estimated_end) {
          try {
            const d = new Date(g.downtime_estimated_end);
            setDowntimeEstimatedEnd(d.toISOString().slice(0, 16));
          } catch {}
        }

        // Extended Page Theme Properties (with local storage fallback)
        let localTheme: any = null;
        if (typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem(`mich_game_theme_${g.id}`);
            if (raw) localTheme = JSON.parse(raw);
          } catch {}
        }

        setBgColor(g.theme_bg_color || localTheme?.bgColor || '#0f172a');
        setTextColor(g.theme_text_color || localTheme?.textColor || '#f8fafc');
        setAccentColor(g.theme_accent_color || localTheme?.accentColor || '#fa5c5c');
        setThemeFont(g.theme_font || localTheme?.themeFont || 'inter');
        setThemePattern(g.theme_pattern || localTheme?.themePattern || 'none');
        setThemeBgImage(g.theme_bg_image || localTheme?.themeBgImage || '');
        setThemeBgDim(g.theme_bg_dim ?? localTheme?.themeBgDim ?? 0);
        setThemeBorderStyle(g.theme_border_style || localTheme?.themeBorderStyle || 'rounded');
        fetchGameButtonStyle(supabase, g.id).then((s) => setButtonStyle(s));
        fetchGameUiStyles(supabase, g.id).then((styles) => {
          setPlayerFrame(styles.playerFrame);
          setBadgeStyle(styles.badgeStyle);
        });

        if (g.cover_url) {
          setCoverPreview(g.cover_url);
        }

        if (g.files) {
          setExistingFiles(g.files);
        }

        // Load Pro Analytics & Media Showcase
        setAnalyticsData(getGameAnalytics(g.slug || g.title));
        const media = getGameMediaShowcase(g.id);
        setTrailerUrl(media.trailerUrl || '');
        const shots = media.screenshots?.length > 0 ? media.screenshots : (g.screenshots || []);
        setScreenshotsInput(shots.join('\n'));

        // Fetch custom achievements for this game
        try {
          const achs = await fetchGameCustomAchievements(g.id, g.slug, g.title);
          setCustomAchievements(achs);
        } catch (e) {
          console.warn('Could not load custom achievements:', e);
        }

        // Fetch DLCs & Passes for this game
        try {
          const loadedDlcs = await fetchGameDlcs(supabase, g.id);
          setDlcs(loadedDlcs);
        } catch {}
      } catch (err: any) {
        console.error('Error loading game for edit:', err);
        setError(err.message || 'Fehler beim Laden des Spiels.');
      } finally {
        setLoadingInitial(false);
      }
    }

    loadGameData();
  }, [gameIdentifier]);

  const EMOJI_PRESETS = [
    '🏆', '⚔️', '💎', '🚀', '👑', '👻', '🎯', '🔥', '💀', '🛡️',
    '⭐', '🍕', '⚡', '🥇', '🕹️', '🗝️', '💥', '🧟', '🧪', '🔮'
  ];

  const handleAchTitleChange = (val: string) => {
    setAchTitle(val);
    if (!achKeyEdited) {
      const generated = val
        .toLowerCase()
        .replace(/[äÄ]/g, 'ae')
        .replace(/[öÖ]/g, 'oe')
        .replace(/[üÜ]/g, 'ue')
        .replace(/[ß]/g, 'ss')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setAchKey(generated);
    }
  };

  const handleRarityChange = (r: TrophyRarity) => {
    setAchRarity(r);
    setAchXp(DEFAULT_XP_BY_RARITY[r]);
  };

  const handleCreateAchievement = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!game || !currentUser) return;

    if (!achTitle.trim()) {
      setAchError('Bitte gib einen Titel für den Erfolg ein.');
      return;
    }
    const cleanKey = (achKey || achTitle)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-');
    if (!cleanKey) {
      setAchError('Bitte gib einen eindeutigen Erfolgs-Key an.');
      return;
    }

    setSavingAchievement(true);
    setAchError(null);

    try {
      const res = await saveGameCustomAchievement(
        game.id,
        currentUser.id,
        {
          achievement_key: cleanKey,
          title: achTitle.trim(),
          description: achDesc.trim() || 'Schalte diesen Erfolg im Spiel frei!',
          icon: achIcon.trim() || '🏆',
          rarity: achRarity,
          xp: Number(achXp) || 50,
          is_secret: achIsSecret,
        },
        game.title,
        game.slug
      );

      if (!res.success) {
        throw new Error(res.error || 'Fehler beim Speichern des Erfolgs');
      }

      // Refresh list
      const refreshed = await fetchGameCustomAchievements(game.id, game.slug, game.title);
      setCustomAchievements(refreshed);

      // Reset form
      setAchTitle('');
      setAchKey('');
      setAchKeyEdited(false);
      setAchDesc('');
      setAchIcon('🏆');
      setAchRarity('bronze');
      setAchXp(50);
      setAchIsSecret(false);
      setShowAddAchievement(false);

      setAchSuccess(`Erfolg "${res.achievement?.title}" wurde erfolgreich angelegt!`);
      setTimeout(() => setAchSuccess(null), 4000);
    } catch (err: any) {
      setAchError(err.message || 'Fehler beim Erstellen des Erfolgs.');
    } finally {
      setSavingAchievement(false);
    }
  };

  const handleDeleteAchievement = async (achievementKey: string, achName: string) => {
    if (!game) return;
    if (!confirm(`Möchtest du den Erfolg "${achName}" wirklich löschen?`)) return;

    try {
      await deleteGameCustomAchievement(game.id, achievementKey);
      setCustomAchievements((prev) => prev.filter((a) => a.id !== achievementKey));
      setAchSuccess(`Erfolg "${achName}" wurde gelöscht.`);
      setTimeout(() => setAchSuccess(null), 3000);
    } catch (err: any) {
      alert('Fehler beim Löschen: ' + err.message);
    }
  };

  const handleTestUnlock = (achId: string) => {
    const unlocked = unlockAchievement(achId);
    if (!unlocked) {
      setAchSuccess(`Erfolg "${achId}" ist in deinem Browser bereits als freigeschaltet markiert!`);
      setTimeout(() => setAchSuccess(null), 3000);
    }
  };

  const handleCopyCode = (key: string) => {
    const code = `window.parent.postMessage({ type: 'UNLOCK_ACHIEVEMENT', achievementId: '${key}' }, '*');`;
    navigator.clipboard.writeText(code);
    setCopiedCodeKey(key);
    setTimeout(() => setCopiedCodeKey(null), 2500);
  };

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  // Delete an existing build file
  const handleDeleteFile = async (fileId: string) => {
    if (!confirm('Diesen Build wirklich löschen?')) return;
    try {
      const { error: delErr } = await supabase
        .from('game_files')
        .delete()
        .eq('id', fileId);

      if (delErr) throw delErr;

      setExistingFiles((prev) => prev.filter((f) => f.id !== fileId));
      setSuccessMessage('Build erfolgreich entfernt!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      alert('Fehler beim Löschen des Builds: ' + err.message);
    }
  };

  // Add a new build to existing game
  const handleAddNewBuild = async () => {
    if (!game) return;
    if (buildSourceType === 'upload' && !buildFile) {
      setError('Bitte wähle eine Datei zum Hochladen aus.');
      return;
    }
    if ((buildSourceType === 'url' || buildSourceType === 'itch') && !externalBuildUrl) {
      setError(buildSourceType === 'itch' ? 'Bitte gib einen itch.io-Link oder Embed-Code ein.' : 'Bitte gib einen Download-Link ein.');
      return;
    }

    setSaving(true);
    setStatusMessage('Neuen Build hochladen / registrieren...');
    setError(null);

    try {
      let finalBuildUrl = '';
      let finalFileSize = 0;
      let finalDisplayName = '';

      if (buildSourceType === 'upload' && buildFile) {
        finalBuildUrl = await uploadBuildFileSmart(
          supabase,
          'game-builds',
          `${game.creator_id}/${game.slug}`,
          buildFile,
          (msg) => setStatusMessage(msg)
        );
        finalFileSize = buildFile.size;
        finalDisplayName = buildFile.name;
      } else {
        finalBuildUrl = normalizeExternalBuildUrl(externalBuildUrl);
        finalDisplayName =
          externalBuildName.trim() ||
          (buildSourceType === 'itch' ? `${title} (itch.io)` : `${title} Update Build`);
        finalFileSize = 0;
      }

      const isItchLink = buildSourceType === 'itch' || getItchIoInfo(finalBuildUrl).isItch;
      const hoster = buildSourceType === 'url' && !isItchLink ? detectExternalFileHoster(finalBuildUrl) : null;
      const effectiveWebPlayable = isItchLink ? true : hoster ? false : buildPlatform === 'web' || isWebPlayable;
      const effectivePlatform = isItchLink ? 'web' : buildPlatform;

      const finalNameWithDemo =
        isDemoBuild && !/^\[DEMO\]/i.test(finalDisplayName)
          ? `[DEMO] ${finalDisplayName}`
          : finalDisplayName;

      const baseInsertPayload = {
        game_id: game.id,
        display_name: finalNameWithDemo,
        file_url: finalBuildUrl,
        file_size: finalFileSize,
        platform: effectivePlatform,
        is_web_playable: effectiveWebPlayable,
        version: buildVersion,
      };

      // Insert record into game_files
      let { data: newFileRecord, error: fileInsertErr } = await supabase
        .from('game_files')
        .insert({ ...baseInsertPayload, is_demo: isDemoBuild })
        .select()
        .single();

      if (fileInsertErr && /is_demo/i.test(fileInsertErr.message || '')) {
        const fallbackRes = await supabase
          .from('game_files')
          .insert(baseInsertPayload)
          .select()
          .single();
        newFileRecord = fallbackRes.data;
        fileInsertErr = fallbackRes.error;
      }

      if (fileInsertErr) throw fileInsertErr;

      if (newFileRecord?.id && isDemoBuild) {
        setDemoFileOverride(game.id, newFileRecord.id, true);
      }

      setExistingFiles((prev) => [...prev, { ...(newFileRecord as GameFile), is_demo: isDemoBuild }]);
      recordBuildUpdate(supabase, game.id, {
        version: buildVersion || '1.0.0',
        fileName: finalNameWithDemo,
        platform: buildPlatform,
        fileSize: finalFileSize,
      }).catch(() => {});
      setShowAddBuild(false);
      setBuildFile(null);
      setExternalBuildUrl('');
      setExternalBuildName('');
      setIsDemoBuild(false);
      setSuccessMessage('Neuer Build wurde erfolgreich hinzugefügt!');
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Fehler beim Hinzufügen des neuen Builds.');
    } finally {
      setSaving(false);
      setStatusMessage(null);
    }
  };

  // Save all updated metadata & settings
  const handleUpdateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!game) return;

    const ruleFindings = evaluateGameAgainstRules({
      id: game.id,
      title,
      slug,
      tagline,
      description,
      tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
      pricing_type: pricingType,
      min_price: parseFloat(minPrice) || 0,
      is_published: isPublished,
      cover_url: game.cover_url,
    });
    const critical = ruleFindings.filter((v) => v.severity === 'critical');
    if (critical.length > 0) {
      setError(`Regelwerk-Verstoß [${critical[0].ruleCode}]: ${critical[0].message}`);
      return;
    }

    setSaving(true);
    setError(null);
    setStatusMessage('Speichere Änderungen...');

    try {
      let finalCoverUrl = game.cover_url;

      // 1. Upload new cover image if selected
      if (coverFile) {
        setStatusMessage('Lade neues Cover-Bild hoch...');
        const fileExt = coverFile.name.split('.').pop();
        const coverPath = `${game.creator_id}/${slug}-cover-${Date.now()}.${fileExt}`;
        const { error: coverErr } = await supabase.storage
          .from('game-media')
          .upload(coverPath, coverFile, { upsert: true });

        if (coverErr) throw coverErr;

        const { data: publicUrlData } = supabase.storage
          .from('game-media')
          .getPublicUrl(coverPath);
        finalCoverUrl = publicUrlData.publicUrl;
      }

      // 2. Process tags
      const tagsArray = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      // Save theme, dev_status & beta keys to localStorage immediately for instant client fallback
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(`mich_game_dev_status_${game.id}`, devStatus);
          saveGameBetaConfig(game.id, isBetaLocked, betaKeys);
          localStorage.setItem(
            `mich_game_theme_${game.id}`,
            JSON.stringify({
              bgColor,
              textColor,
              accentColor,
              themeFont,
              themePattern,
              themeBgImage,
              themeBgDim,
              themeBorderStyle,
              buttonStyle,
              playerFrame,
              badgeStyle,
            })
          );
        } catch {}
      }

      // Save discount & scheduled release locally as well
      saveGameDiscount(game.id, pricingType === 'paid' ? discountPercent : 0);
      const releaseIso = scheduledReleaseAt
        ? new Date(scheduledReleaseAt).toISOString()
        : null;
      saveGameReleaseAt(game.id, releaseIso);
      saveGameDemoOnlyComingSoon(game.id, demoDuringComingSoon);
      saveGameDemoEnabled(game.id, pricingType === 'paid' && allowDemoPlay);

      // 3. Update game in Supabase
      setStatusMessage('Aktualisiere Spieldatenbank...');
      const updatePayload: any = {
        title,
        slug,
        tagline,
        description,
        genre,
        tags: tagsArray,
        cover_url: finalCoverUrl,
        pricing_type: pricingType,
        min_price: parseFloat(minPrice) || 0,
        suggested_price: parseFloat(suggestedPrice) || 0,
        discount_percent: pricingType === 'paid' ? discountPercent : 0,
        release_at: releaseIso,
        demo_during_coming_soon: demoDuringComingSoon,
        allow_demo_play: pricingType === 'paid' && allowDemoPlay,
        theme_bg_color: bgColor,
        theme_text_color: textColor,
        theme_accent_color: accentColor,
        theme_font: themeFont,
        theme_pattern: themePattern,
        theme_bg_image: themeBgImage.trim() || null,
        theme_bg_dim: Number(themeBgDim) || 0,
        theme_border_style: themeBorderStyle,
        is_published: isPublished,
        dev_status: devStatus,
        is_beta_locked: isBetaLocked,
        beta_keys: betaKeys,
        is_downtime: isDowntime,
        downtime_reason: isDowntime ? (downtimeReason || 'Wartungsarbeiten aktiv') : null,
        downtime_estimated_end: isDowntime && downtimeEstimatedEnd ? new Date(downtimeEstimatedEnd).toISOString() : null,
        updated_at: new Date().toISOString(),
      };

      let { data: updatedGame, error: updateErr } = await supabase
        .from('games')
        .update(updatePayload)
        .eq('id', game.id)
        .select()
        .single();

      // If error mentions theme, dev_status or beta columns (in case SQL migration not yet executed), fallback gracefully
      if (
        updateErr &&
        (updateErr.message?.includes('theme_') ||
          updateErr.message?.includes('dev_status') ||
          updateErr.message?.includes('beta_') ||
          updateErr.message?.includes('discount_percent') ||
          updateErr.message?.includes('release_at') ||
          updateErr.message?.includes('demo_during_coming_soon') ||
          updateErr.message?.includes('allow_demo_play'))
      ) {
        console.warn('Supabase optional columns notice:', updateErr.message);
        const fallbackPayload = { ...updatePayload };
        delete fallbackPayload.theme_font;
        delete fallbackPayload.theme_pattern;
        delete fallbackPayload.theme_bg_image;
        delete fallbackPayload.theme_bg_dim;
        delete fallbackPayload.theme_border_style;
        delete fallbackPayload.dev_status;
        delete fallbackPayload.is_beta_locked;
        delete fallbackPayload.beta_keys;
        delete fallbackPayload.discount_percent;
        delete fallbackPayload.release_at;
        delete fallbackPayload.demo_during_coming_soon;
        delete fallbackPayload.allow_demo_play;

        const fallbackRes = await supabase
          .from('games')
          .update(fallbackPayload)
          .eq('id', game.id)
          .select()
          .single();
        updateErr = fallbackRes.error;
      }

      if (updateErr) throw updateErr;

      setSuccessMessage('Spiel erfolgreich aktualisiert!');
      setTimeout(() => {
        router.push(`/games/${slug}`);
      }, 1200);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Fehler beim Speichern der Änderungen.');
    } finally {
      setSaving(false);
      setStatusMessage(null);
    }
  };

  // Delete Game Completely
  const handleDeleteGame = async () => {
    if (!game) return;
    const confirmName = prompt(
      `Um das Spiel endgültig zu löschen, tippe den Spieltitel ein: "${game.title}"`
    );
    if (confirmName !== game.title) {
      if (confirmName !== null) alert('Titel stimmte nicht überein. Löschung abgebrochen.');
      return;
    }

    try {
      const { error: delErr } = await supabase.from('games').delete().eq('id', game.id);
      if (delErr) throw delErr;
      alert('Spiel wurde erfolgreich gelöscht.');
      router.push('/');
    } catch (err: any) {
      alert('Fehler beim Löschen des Spiels: ' + err.message);
    }
  };

  if (loadingInitial) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-[#fa5c5c] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white">Lade Spieldaten...</h2>
        <p className="text-xs text-zinc-400 mt-1">Spieldetails werden für den Editor vorbereitet.</p>
      </div>
    );
  }

  if (error && !game) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 inline-block mb-4">
          <AlertCircle className="w-8 h-8 mx-auto" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Spiel nicht gefunden</h2>
        <p className="text-zinc-400 text-sm mb-6">{error}</p>
        <Link
          href="/"
          className="bg-white/10 hover:bg-white/20 px-5 py-2.5 rounded-xl font-bold text-xs text-white"
        >
          Zurück zur Startseite
        </Link>
      </div>
    );
  }

  // 403 Unauthorized Screen
  if (isUnauthorized) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <div className="w-16 h-16 rounded-3xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-red-500/10">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <span className="inline-block bg-red-500/20 text-red-300 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full border border-red-500/30 mb-3">
          Zugriff verweigert
        </span>
        <h2 className="text-3xl font-black text-white mb-3">
          Nur der Besitzer darf dieses Spiel bearbeiten
        </h2>
        <p className="text-zinc-400 text-sm max-w-md mx-auto mb-8 leading-relaxed">
          Du bist nicht als der Entwickler dieses Spiels angemeldet. Auf mich.io kann jeder Entwickler ausschließlich seine eigenen Spiele aktualisieren, anpassen und verwalten.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href={`/games/${game?.slug || slug || ''}`}
            className="bg-white/10 hover:bg-white/15 px-6 py-3 rounded-xl font-bold text-xs text-white border border-white/10 transition-colors"
          >
            Zurück zur Spieleseite
          </Link>
          <Link
            href="/auth"
            className="bg-[#fa5c5c] hover:bg-[#e04848] px-6 py-3 rounded-xl font-bold text-xs text-white transition-all shadow-lg"
          >
            Mit anderem Account einloggen
          </Link>
        </div>
      </div>
    );
  }

  if (!game) {
    return null;
  }

  const handleSaveDevBuild = async () => {
    if (!game) return;
    setSavingDevZip(true);
    setDevZipNotice(null);
    setError(null);
    try {
      let finalUrl = devZipUrl.trim();
      let finalName = devZipName.trim() || 'dev-build.zip';

      if (devZipFile) {
        finalUrl = await uploadBuildFileSmart(
          supabase,
          'game-builds',
          `${game.id}/dev`,
          devZipFile,
          (msg) => setDevZipNotice(msg)
        );
        finalName = devZipFile.name;
        setDevZipUrl(finalUrl);
        setDevZipName(finalName);
        setDevZipFile(null);
      } else {
        finalUrl = normalizeExternalBuildUrl(finalUrl);
        setDevZipUrl(finalUrl);
      }

      if (devZipEnabled && !finalUrl) {
        throw new Error('Bitte lade zuerst eine Dev-ZIP hoch oder gib eine URL ein.');
      }
      if (devZipEnabled && !devZipPassword.trim()) {
        throw new Error('Bitte lege ein Passwort für den Dev-Build fest.');
      }

      const { savedToSupabase } = await saveGameDevBuildConfig(game.id, {
        enabled: devZipEnabled,
        devZipUrl: finalUrl,
        devZipName: finalName,
        devZipPassword: devZipPassword.trim(),
        version: devZipVersion.trim() || 'dev',
      });

      setDevZipNotice(
        devZipEnabled
          ? `🔒 Dev-Build gespeichert & aktiv! Tester können ihn mit dem Passwort "${devZipPassword.trim()}" im Browser starten.${savedToSupabase ? '' : ' (Lokal gespeichert)'}`
          : 'Dev-Build deaktiviert.'
      );
    } catch (err: any) {
      setError(err?.message || 'Fehler beim Speichern des Dev-Builds.');
    } finally {
      setSavingDevZip(false);
    }
  };

  const studioTabs: {
    id: EditStudioTab;
    label: string;
    shortDesc: string;
    emoji: string;
    badge?: string | number;
    alert?: boolean;
  }[] = [
    { id: 'info', label: 'Basis & Website', shortDesc: 'Titel, Cover, KI-Builder', emoji: '📝' },
    { id: 'builds', label: 'Builds & SDK', shortDesc: 'ZIPs, Web-Build, Bot-SDK', emoji: '📦', badge: existingFiles.length },
    { id: 'design', label: 'Design & UI', shortDesc: '15 Vorlagen, Farben, Live', emoji: '🎨', badge: 'NEU' },
    { id: 'pricing', label: 'Shop & Release', shortDesc: 'Preis, Coupons, Weekend', emoji: '💶', badge: devCoupons.length > 0 ? devCoupons.length : undefined },
    { id: 'content', label: 'Erfolge & DLCs', shortDesc: 'Trophäen, Season-Pässe', emoji: '🏆', badge: customAchievements.length + dlcs.length || undefined },
    { id: 'ops', label: 'Wartung & Stats', shortDesc: 'Downtime, Analytics, Löschen', emoji: '🛠️', alert: isDowntime },
  ];

  const freeWeekendLive = isFreeWeekendActive(freeWeekend);

  return (
    <div className="min-h-screen bg-[#070b12] text-[#e2e8f0] relative">
      {/* Subtle Ambient Accent Glow */}
      <div
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[900px] h-[340px] rounded-full blur-[130px] opacity-[0.14] z-0"
        style={{ backgroundColor: accentColor }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-28 space-y-5">
        {/* DEV STUDIO 3.0 — Glassmorphic Command Header */}
        <header className="relative overflow-hidden rounded-2xl bg-[#0e1522]/90 backdrop-blur-xl border border-[#2a475e]/70 p-4 sm:p-5 shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
          {/* Top Utility Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-white/[0.07]">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c7d5e0] hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 px-3 py-1.5 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>
              <Link
                href={`/games/${game?.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c7d5e0] hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 px-3 py-1.5 rounded-lg transition-colors"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-[#66c0f4]" />
                <span>Spieleseite</span>
              </Link>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-[#64748b] pl-1">
                DEV STUDIO 3.0
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                  isPublished
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                    : 'bg-slate-800/80 text-slate-300 border-white/10'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isPublished ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                {isPublished ? 'Live & Öffentlich' : 'Entwurf'}
              </span>
              {isDowntime && (
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border bg-amber-500/15 text-amber-300 border-amber-400/50">
                  🛠️ Wartung aktiv
                </span>
              )}
              {freeWeekendLive && (
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/50">
                  🎉 Free-Weekend
                </span>
              )}
              <Link
                href={`/games/${game?.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-white/[0.06] hover:bg-white/[0.12] px-3 py-1.5 rounded-lg border border-white/15 transition-colors"
              >
                <Eye className="w-3.5 h-3.5 text-[#66c0f4]" />
                <span>Live ansehen</span>
                <ExternalLink className="w-3 h-3 text-[#8f98a0]" />
              </Link>
            </div>
          </div>

          {/* Identity + Primary Save Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl border border-white/15 bg-[#090d14] overflow-hidden shrink-0 shadow-lg">
                {coverPreview ? (
                  <img src={coverPreview} alt={title || game.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl">🎮</div>
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-widest text-[#66c0f4]">
                  <span>{genre}</span>
                  <span className="text-[#475569]">•</span>
                  <span className="text-[#94a3b8]">/{game?.slug}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight truncate">
                  <ScrambleText text={title || game.title} />
                </h1>
                <p className="text-[#8f98a0] text-xs sm:text-sm truncate max-w-2xl">
                  {tagline || 'Verwalte Builds, Design, Preise, USK-Altersstufe, Erfolge, DLCs & Wartung.'}
                </p>
              </div>
            </div>

            <button
              onClick={handleUpdateGame}
              disabled={saving}
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 24px ${accentColor}55`,
              }}
              className="px-6 py-3 rounded-xl text-white font-black uppercase tracking-wider text-xs sm:text-sm flex items-center justify-center gap-2 border border-white/25 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Speichert...' : 'Änderungen speichern'}</span>
            </button>
          </div>

          {/* 4-Column Quick KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-white/[0.07]">
            <div className="rounded-xl bg-[#070b12]/70 border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Builds</div>
                <div className="text-lg font-black text-white tabular-nums">{existingFiles.length}</div>
              </div>
              <span className="text-xl opacity-80">📦</span>
            </div>
            <div className="rounded-xl bg-[#070b12]/70 border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Trophäen</div>
                <div className="text-lg font-black text-amber-300 tabular-nums">{customAchievements.length}</div>
              </div>
              <span className="text-xl opacity-80">🏆</span>
            </div>
            <div className="rounded-xl bg-[#070b12]/70 border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">DLCs</div>
                <div className="text-lg font-black text-emerald-300 tabular-nums">{dlcs.length}</div>
              </div>
              <span className="text-xl opacity-80">🧩</span>
            </div>
            <div className="rounded-xl bg-[#070b12]/70 border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Plays</div>
                <div className="text-lg font-black text-[#66c0f4] tabular-nums">{analyticsData.plays.toLocaleString('de-DE')}</div>
              </div>
              <span className="text-xl opacity-80">🎮</span>
            </div>
          </div>
        </header>

        {/* Notifications */}
        {successMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-400/40 text-emerald-200 text-xs sm:text-sm font-semibold flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMessage}</span>
          </div>
        )}

        {statusMessage && (
          <div className="p-3.5 rounded-xl bg-sky-500/12 border border-sky-400/40 text-sky-200 text-xs sm:text-sm font-semibold flex items-center gap-3">
            <div className="w-4 h-4 border-2 border-sky-400 border-t-transparent rounded-full animate-spin shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-400/40 text-rose-200 text-xs sm:text-sm font-semibold flex items-center gap-3">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Mobile Horizontal Studio Tab Bar */}
        <div className="lg:hidden flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {studioTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#66c0f4] text-[#06101e] border-[#66c0f4] shadow-[0_0_16px_rgba(102,192,244,0.35)]'
                    : 'bg-[#0e1522] text-[#c7d5e0] border-white/10 hover:border-white/25'
                }`}
              >
                <span>{tab.emoji}</span>
                <span>{tab.label}</span>
                {tab.alert && <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />}
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                      active ? 'bg-black/20 text-[#06101e]' : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main Studio Workspace: Clean Sidebar + Content */}
        <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-5 items-start">
          {/* Desktop Sticky Studio Navigation */}
          <aside className="hidden lg:block sticky top-20 space-y-4">
            <nav className="rounded-2xl bg-[#0e1522]/90 backdrop-blur-xl border border-[#2a475e]/70 p-2.5 shadow-xl space-y-1">
              <div className="px-3 pt-1.5 pb-2 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#64748b]">
                Studio-Module
              </div>
              {studioTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    style={
                      active
                        ? {
                            borderColor: `${accentColor}aa`,
                            background: `linear-gradient(90deg, ${accentColor}26 0%, rgba(15,23,42,0.8) 100%)`,
                          }
                        : undefined
                    }
                    className={`w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'text-white shadow-lg'
                        : 'bg-transparent text-[#cbd5e1] border-transparent hover:bg-white/[0.05] hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base shrink-0">{tab.emoji}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-tight truncate">{tab.label}</div>
                        <div className={`text-[10px] truncate mt-0.5 ${active ? 'text-[#cbd5e1]' : 'text-[#64748b]'}`}>
                          {tab.shortDesc}
                        </div>
                      </div>
                    </div>
                    {tab.alert ? (
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                    ) : tab.badge !== undefined ? (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                          active ? 'bg-white/20 text-white' : 'bg-white/[0.07] text-[#94a3b8]'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            {/* Compact Active Theme Info */}
            <div className="rounded-2xl bg-[#0e1522]/85 border border-[#2a475e]/60 p-3.5 space-y-2 text-[11px]">
              <div className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#64748b]">
                Aktives Design
              </div>
              <div className="flex items-center justify-between text-[#94a3b8]">
                <span>UI-Style</span>
                <span className="font-bold text-white truncate max-w-[120px]">{buttonStyle}</span>
              </div>
              <div className="flex items-center justify-between text-[#94a3b8]">
                <span>Akzent</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-white">
                  <span
                    className="w-3 h-3 rounded-full border border-white/30"
                    style={{ backgroundColor: accentColor }}
                  />
                  {accentColor}
                </span>
              </div>
            </div>
          </aside>

          <form onSubmit={handleUpdateGame} className="space-y-6 min-w-0">
            {/* TAB: BUILDS & SDK */}
            <div className={activeTab === 'builds' ? 'space-y-6' : 'hidden'}>
        {/* SECTION 1: Existing Builds & Update Versions */}
        <div id="sec-builds" className="scroll-mt-36 bg-[#181826] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FileArchive className="w-5 h-5 text-[#fa5c5c]" />
                <span>Spiele-Builds & Versionen</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Verwalte deine bestehenden Spiel-Dateien oder lade ein neues Update hoch.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddBuild(!showAddBuild)}
              style={{ backgroundColor: accentColor }}
              className="px-4 py-2 rounded-xl text-white font-bold text-xs flex items-center gap-1.5 shadow hover:scale-105 transition-all self-start sm:self-auto cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddBuild ? 'Formular schließen' : '+ Neuen Build / Update hinzufügen'}</span>
            </button>
          </div>

          {/* List of current builds */}
          <div className="space-y-3">
            {existingFiles.length === 0 ? (
              <div className="text-center py-8 bg-black/20 rounded-2xl border border-white/5 text-zinc-400 text-xs">
                Keine Builds hinterlegt. Klicke oben auf "+ Neuen Build hinzufügen".
              </div>
            ) : (
              existingFiles.map((file) => (
                <div
                  key={file.id}
                  className="bg-black/30 border border-white/10 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-300">
                        {file.platform === 'web' || file.is_web_playable ? (
                          <Globe className="w-5 h-5 text-[#fa5c5c]" />
                        ) : file.platform === 'windows' ? (
                          <Monitor className="w-5 h-5 text-sky-400" />
                        ) : file.platform === 'mac' ? (
                          <Apple className="w-5 h-5 text-zinc-300" />
                        ) : (
                          <Terminal className="w-5 h-5 text-emerald-400" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-white text-sm">
                            {file.display_name}
                          </span>
                          <span className="bg-white/10 text-zinc-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                            {file.version || 'v1.0.0'}
                          </span>
                          {getItchIoInfo(file.file_url).isItch && (
                            <span className="bg-[#fa5c5c]/20 text-[#ff9b9b] border border-[#fa5c5c]/40 text-[10px] font-bold px-2 py-0.5 rounded">
                              {getItchIoInfo(file.file_url).canEmbed ? '🎮 itch.io Embed' : '🎮 itch.io Link'}
                            </span>
                          )}
                          {file.is_web_playable && !getItchIoInfo(file.file_url).isItch && (
                            <span className="bg-[#fa5c5c]/20 text-[#fa5c5c] text-[10px] font-bold px-2 py-0.5 rounded">
                              HTML5 Web Playable
                            </span>
                          )}
                          {isFileMarkedDemo(file, game?.id) && (
                            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold px-2 py-0.5 rounded">
                              🎮 Demo-Build (Gratis)
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-zinc-400 mt-1">
                          <span>Plattform: {file.platform}</span>
                          {file.file_size > 0 && <span>• {formatBytes(file.file_size)}</span>}
                          <span>• Hinzugefügt am {new Date(file.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          if (editingFileId === file.id) {
                            setEditingFileId(null);
                            return;
                          }
                          setEditingFileId(file.id);
                          setEditFileName(file.display_name || '');
                          setEditFileVersion(file.version || '1.0.0');
                          setEditFilePlatform(file.platform || 'web');
                          setEditFileUrl(file.file_url || '');
                          setEditFileWebPlayable(Boolean(file.is_web_playable));
                          setEditBuildUploadFile(null);
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 cursor-pointer"
                      >
                        {editingFileId === file.id ? 'Abbrechen' : '✏️ Bearbeiten'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!game) return;
                          const nextDemo = !isFileMarkedDemo(file, game.id);
                          setDemoFileOverride(game.id, file.id, nextDemo);
                          setExistingFiles((prev) =>
                            prev.map((f) => (f.id === file.id ? { ...f, is_demo: nextDemo } : f))
                          );
                          try {
                            await supabase
                              .from('game_files')
                              .update({ is_demo: nextDemo })
                              .eq('id', file.id);
                          } catch {}
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                          isFileMarkedDemo(file, game?.id)
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/30'
                            : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {isFileMarkedDemo(file, game?.id) ? 'Demo ✓' : 'Als Demo'}
                      </button>
                      <a
                        href={file.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors text-xs flex items-center gap-1 font-semibold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Link</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteFile(file.id)}
                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer"
                        title="Build löschen"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {editingFileId === file.id && (
                    <div className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-4 space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          Anzeigename
                        </label>
                        <input
                          type="text"
                          value={editFileName}
                          onChange={(e) => setEditFileName(e.target.value)}
                          className="w-full bg-[#12121d] border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-sky-400"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          Version
                        </label>
                        <input
                          type="text"
                          value={editFileVersion}
                          onChange={(e) => setEditFileVersion(e.target.value)}
                          className="w-full bg-[#12121d] border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-sky-400"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          Plattform
                        </label>
                        <select
                          value={editFilePlatform}
                          onChange={(e) => setEditFilePlatform(e.target.value as GameFile['platform'])}
                          className="w-full bg-[#12121d] border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-sky-400"
                        >
                          <option value="web">Web (Browser / HTML5)</option>
                          <option value="windows">Windows (.exe / .zip)</option>
                          <option value="mac">macOS</option>
                          <option value="linux">Linux</option>
                          <option value="android">Android (.apk)</option>
                          <option value="ios">iOS</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3 flex items-end">
                        <label className="flex items-center gap-2 text-xs font-bold text-zinc-200 cursor-pointer pb-2">
                          <input
                            type="checkbox"
                            checked={editFileWebPlayable}
                            onChange={(e) => setEditFileWebPlayable(e.target.checked)}
                            className="rounded border-white/20"
                          />
                          <span>HTML5 Web Playable</span>
                        </label>
                      </div>

                      <div className="sm:col-span-9 space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          Neuer Download- / itch.io-Link oder Embed-Code
                        </label>
                        <input
                          type="text"
                          value={editFileUrl}
                          onChange={(e) => {
                            setEditFileUrl(e.target.value);
                            if (editBuildUploadFile) setEditBuildUploadFile(null);
                          }}
                          placeholder="https://name.itch.io/game, itch.io Embed-Code oder MediaFire-/ZIP-URL"
                          className="w-full bg-[#12121d] border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                        />
                        {(() => {
                          const info = getItchIoInfo(editFileUrl);
                          if (info.canEmbed) {
                            return (
                              <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-[11px] text-emerald-200">
                                ✅ Direkter itch.io Embed-Link erkannt — startet direkt im mich.io Browser-Player!
                              </div>
                            );
                          }
                          if (info.isItch) {
                            return (
                              <div className="p-2.5 rounded-xl bg-[#fa5c5c]/15 border border-[#fa5c5c]/35 text-[11px] text-zinc-200">
                                ℹ️ itch.io Game-Seite erkannt — wird als „Auf itch.io spielen ↗“ Launchpad angezeigt. Für direktes Iframe-Play den <code className="text-white">itch.io/embed-upload/...</code> Link nutzen.
                              </div>
                            );
                          }
                          if (detectExternalFileHoster(editFileUrl) && editFileWebPlayable) {
                            return (
                              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-[11px] text-amber-200 flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  ⚠️ {detectExternalFileHoster(editFileUrl)}-Links sind nur für den Download geeignet und können nicht direkt im Browser entpackt werden.
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setEditFileWebPlayable(false)}
                                  className="px-2.5 py-1 rounded-lg bg-amber-400 text-black font-black text-[10px] cursor-pointer"
                                >
                                  Nur Download (Web-Play aus)
                                </button>
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>

                      <div className="sm:col-span-9 space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          Oder neue Datei / ZIP direkt hochladen (bis 250 MB)
                        </label>
                        <div className="flex items-center gap-2 flex-wrap">
                          <input
                            type="file"
                            accept=".zip,.html,.htm,.exe,.dmg,.appimage,.apk,.rar,.7z"
                            onChange={(e) => {
                              const picked = e.target.files?.[0] || null;
                              setEditBuildUploadFile(picked);
                              if (picked && !editFileName.trim()) {
                                setEditFileName(picked.name);
                              }
                            }}
                            className="text-xs text-zinc-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-500/20 file:text-emerald-300 hover:file:bg-emerald-500/30 cursor-pointer"
                          />
                          {editBuildUploadFile && (
                            <span className="text-[11px] font-bold text-emerald-300">
                              ✓ {editBuildUploadFile.name} ({formatBytes(editBuildUploadFile.size)}) — wird beim Speichern hochgeladen
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="sm:col-span-3 flex items-end">
                        <button
                          type="button"
                          disabled={savingFileEdit || (!editFileUrl.trim() && !editBuildUploadFile)}
                          onClick={async () => {
                            if (!game) return;
                            setSavingFileEdit(true);
                            setError(null);
                            try {
                              let nextUrl = normalizeExternalBuildUrl(editFileUrl);
                              let nextSize = file.file_size || 0;
                              let nextName = editFileName.trim() || file.display_name;
                              let nextWebPlayable = editFileWebPlayable;

                              if (editBuildUploadFile) {
                                try {
                                  nextUrl = await uploadBuildFileSmart(
                                    supabase,
                                    'game-builds',
                                    `${game.creator_id}/${game.slug}`,
                                    editBuildUploadFile,
                                    (msg) => setStatusMessage(msg)
                                  );
                                } catch (upErr: any) {
                                  alert('Upload-Fehler: ' + (upErr?.message || 'Unbekannter Fehler'));
                                  return;
                                }
                                nextSize = editBuildUploadFile.size;
                                if (!editFileName.trim()) {
                                  nextName = editBuildUploadFile.name;
                                }
                              } else if (getItchIoInfo(nextUrl).isItch) {
                                nextWebPlayable = true;
                              } else if (detectExternalFileHoster(nextUrl)) {
                                nextWebPlayable = false;
                              }

                              const payload = {
                                display_name: nextName,
                                version: editFileVersion.trim() || '1.0.0',
                                platform: getItchIoInfo(nextUrl).isItch ? 'web' : editFilePlatform,
                                file_url: nextUrl,
                                file_size: nextSize,
                                is_web_playable: nextWebPlayable,
                              };
                              const { data: updatedRows, error: updErr } = await supabase
                                .from('game_files')
                                .update(payload)
                                .eq('id', file.id)
                                .select('*');

                              let savedRow: GameFile | null =
                                Array.isArray(updatedRows) && updatedRows.length > 0
                                  ? (updatedRows[0] as GameFile)
                                  : null;

                              if (updErr || !savedRow) {
                                // Fallback falls UPDATE-Policy auf game_files fehlt: neu anlegen + alten Eintrag entfernen
                                const { data: insertedRow, error: insErr } = await supabase
                                  .from('game_files')
                                  .insert({
                                    game_id: game.id,
                                    ...payload,
                                    is_demo: file.is_demo ?? false,
                                  })
                                  .select('*')
                                  .single();
                                if (insErr || !insertedRow) {
                                  alert(
                                    'Fehler beim Aktualisieren des Builds: ' +
                                      (updErr?.message || insErr?.message || 'Keine Schreibrechte auf game_files')
                                  );
                                  return;
                                }
                                await supabase.from('game_files').delete().eq('id', file.id);
                                savedRow = insertedRow as GameFile;
                              }

                              setExistingFiles((prev) =>
                                prev.map((f) => (f.id === file.id ? (savedRow as GameFile) : f))
                              );
                              setEditBuildUploadFile(null);
                              setEditingFileId(null);
                              setSuccessMessage('Public Build erfolgreich gespeichert!');
                              setTimeout(() => setSuccessMessage(null), 4000);
                            } finally {
                              setSavingFileEdit(false);
                            }
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-black font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingFileEdit ? 'Lade hoch...' : 'Build speichern'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Form to add a new build */}
          {showAddBuild && (
            <div className="mt-6 p-6 rounded-2xl bg-[#12121e] border-2 border-[#fa5c5c]/40 space-y-5 animate-in fade-in">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#fa5c5c]" />
                <span>Neues Update / Build-Paket hinzufügen</span>
              </h4>

              {/* Source Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setBuildSourceType('itch');
                    setBuildPlatform('web');
                    setIsWebPlayable(true);
                  }}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${
                    buildSourceType === 'itch'
                      ? 'bg-[#fa5c5c]/20 border-[#fa5c5c] text-white ring-2 ring-[#fa5c5c]/30'
                      : 'bg-black/30 border-[#fa5c5c]/30 text-zinc-200 hover:text-white'
                  }`}
                >
                  🎮 itch.io Link / Embed
                  <span className="block text-[10px] text-zinc-300 font-normal mt-0.5">
                    Game-URL oder &lt;iframe&gt;-Code
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setBuildSourceType('url')}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${
                    buildSourceType === 'url'
                      ? 'bg-[#fa5c5c]/15 border-[#fa5c5c] text-white'
                      : 'bg-black/30 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  Externer Download-Link
                  <span className="block text-[10px] text-zinc-400 font-normal mt-0.5">
                    MediaFire, Google Drive, Dropbox
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setBuildSourceType('upload')}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${
                    buildSourceType === 'upload'
                      ? 'bg-[#fa5c5c]/15 border-[#fa5c5c] text-white'
                      : 'bg-black/30 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  Direkter Datei-Upload (.zip)
                  <span className="block text-[10px] text-zinc-400 font-normal mt-0.5">
                    Bis 250 MB direkt im Browser spielbar (ab 45 MB Auto-Split)
                  </span>
                </button>
              </div>

              {/* URL, itch.io or Upload Inputs */}
              {buildSourceType === 'itch' ? (
                <div className="space-y-3 p-4 rounded-xl bg-[#fa5c5c]/10 border border-[#fa5c5c]/30">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#ff9b9b] mb-1">
                      itch.io Game-Link oder Embed-Code *
                    </label>
                    <input
                      type="text"
                      value={externalBuildUrl}
                      onChange={(e) => setExternalBuildUrl(e.target.value)}
                      placeholder='https://deinname.itch.io/spiel oder <iframe src="https://itch.io/embed-upload/..."></iframe>'
                      className="w-full bg-[#181826] border border-[#fa5c5c]/40 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                    />
                    {(() => {
                      const info = getItchIoInfo(externalBuildUrl);
                      if (!externalBuildUrl.trim()) {
                        return (
                          <p className="text-[11px] text-zinc-300 mt-1.5">
                            Füge den Link zu deiner itch.io-Seite oder den Embed-Code (<code className="text-white">itch.io/embed-upload/...</code>) ein. <code className="text-white">&lt;iframe&gt;</code>-Tags werden automatisch extrahiert!
                          </p>
                        );
                      }
                      if (info.canEmbed) {
                        return (
                          <p className="text-[11px] text-emerald-300 mt-1.5 font-semibold">
                            ✅ Direkter itch.io Embed-Link erkannt — läuft direkt im mich.io Browser-Player!
                          </p>
                        );
                      }
                      if (info.isItch) {
                        return (
                          <p className="text-[11px] text-amber-300 mt-1.5 font-semibold">
                            ℹ️ itch.io Game-Seite erkannt — wird mit „Auf itch.io spielen ↗“ Launchpad verlinkt. Für direktes Iframe-Play den <code className="text-white">itch.io/embed-upload/...</code> Link nutzen.
                          </p>
                        );
                      }
                      return (
                        <p className="text-[11px] text-red-300 mt-1.5 font-semibold">
                          ⚠️ Keine gültige itch.io-URL erkannt (Beispiel: <code className="text-white">https://name.itch.io/spiel</code>).
                        </p>
                      );
                    })()}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-1">
                      Anzeigename (optional)
                    </label>
                    <input
                      type="text"
                      value={externalBuildName}
                      onChange={(e) => setExternalBuildName(e.target.value)}
                      placeholder="z. B. MeinSpiel (itch.io)"
                      className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                    />
                  </div>
                </div>
              ) : buildSourceType === 'url' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                      Download-URL (MediaFire, Google Drive, itch.io, Dropbox) *
                    </label>
                    <input
                      type="text"
                      value={externalBuildUrl}
                      onChange={(e) => setExternalBuildUrl(e.target.value)}
                      placeholder="https://www.mediafire.com/file/... oder https://name.itch.io/spiel"
                      className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                    />
                    {(() => {
                      const info = getItchIoInfo(externalBuildUrl);
                      if (info.canEmbed) {
                        return (
                          <p className="text-[11px] text-emerald-300 mt-1.5 font-semibold">
                            ✅ Direkter itch.io Embed-Link erkannt — startet direkt im Browser-Player!
                          </p>
                        );
                      }
                      if (info.isItch) {
                        return (
                          <p className="text-[11px] text-amber-300 mt-1.5 font-semibold">
                            ℹ️ itch.io Game-Seite erkannt — wird als „Auf itch.io spielen ↗“ Launchpad angezeigt.
                          </p>
                        );
                      }
                      if (detectExternalFileHoster(externalBuildUrl)) {
                        return (
                          <p className="text-[11px] text-amber-300 mt-1.5 font-semibold">
                            ℹ️ Hinweis: {detectExternalFileHoster(externalBuildUrl)}-Links funktionieren als Download-Button. Für direktes Browser-Spielen („Run“) wähle oben bitte „Direkter Datei-Upload (.zip)“ oder „itch.io Link / Embed“.
                          </p>
                        );
                      }
                      return null;
                    })()}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                      Dateiname zur Anzeige (optional)
                    </label>
                    <input
                      type="text"
                      value={externalBuildName}
                      onChange={(e) => setExternalBuildName(e.target.value)}
                      placeholder="z. B. Mineblock_Chapter_8.zip"
                      className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    ZIP-Datei auswählen (bis 250 MB)
                  </label>
                  <input
                    type="file"
                    accept=".zip,.rar,.7z"
                    onChange={(e) => setBuildFile(e.target.files?.[0] || null)}
                    className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl p-2 text-sm text-zinc-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#fa5c5c] file:text-white hover:file:bg-[#e04848] cursor-pointer"
                  />
                </div>
              )}

              {/* Platform, Version & Web Playable */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    Plattform
                  </label>
                  <select
                    value={buildPlatform}
                    onChange={(e: any) => setBuildPlatform(e.target.value)}
                    className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                  >
                    <option value="web">Web (Browser / HTML5)</option>
                    <option value="windows">Windows</option>
                    <option value="mac">macOS</option>
                    <option value="linux">Linux</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    Versionsnummer
                  </label>
                  <input
                    type="text"
                    value={buildVersion}
                    onChange={(e) => setBuildVersion(e.target.value)}
                    placeholder="z. B. 1.2.0 oder Chapter 8"
                    className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-2 bg-[#181826] border border-[#2d2d3f] rounded-xl px-3 py-2 text-xs text-white cursor-pointer hover:border-white/20">
                    <input
                      type="checkbox"
                      checked={isWebPlayable}
                      onChange={(e) => setIsWebPlayable(e.target.checked)}
                      className="rounded accent-[#fa5c5c]"
                    />
                    <span>Im Browser spielbar</span>
                  </label>
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 cursor-pointer">
                <div>
                  <div className="text-xs font-extrabold text-emerald-300">
                    🎮 Als kostenlose Demo-Datei markieren
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Dieser Build bleibt auch bei kostenpflichtigen Spielen oder „Coming Soon + Nur Demo“ gratis herunterladbar.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isDemoBuild}
                  onChange={(e) => setIsDemoBuild(e.target.checked)}
                  className="w-4 h-4 accent-emerald-400 cursor-pointer shrink-0"
                />
              </label>

              {/* Action */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddBuild(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleAddNewBuild}
                  disabled={saving}
                  style={{ backgroundColor: accentColor }}
                  className="px-5 py-2 rounded-xl text-white font-bold text-xs shadow hover:scale-105 transition-all cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Wird gespeichert...' : 'Build speichern'}
                </button>
              </div>
            </div>
          )}

          {/* 2. ZIP: Password-Protected Dev Build */}
          <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#1f1630]/80 to-[#12121e] border border-purple-400/30 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-black text-white flex items-center gap-2">
                  <span>🔒 2. ZIP: Passwort-geschützter Dev-Build</span>
                  <span
                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                      devZipEnabled
                        ? 'bg-purple-500/20 text-purple-200 border-purple-400/40'
                        : 'bg-white/5 text-zinc-400 border-white/10'
                    }`}
                  >
                    {devZipEnabled ? 'Aktiv' : 'Aus'}
                  </span>
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Lade zusätzlich zur öffentlichen ZIP eine interne Dev-ZIP hoch. Nur wer das Passwort kennt, kann sie auswählen und im Browser auf „Run“ drücken.
                </p>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-purple-200 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={devZipEnabled}
                  onChange={(e) => setDevZipEnabled(e.target.checked)}
                  className="w-4 h-4 accent-purple-400 cursor-pointer"
                />
                <span>Dev-Build aktivieren</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Dev-ZIP Datei auswählen (bis 500 MB)
                </label>
                <input
                  type="file"
                  accept=".zip,.html,.htm"
                  onChange={(e) => setDevZipFile(e.target.files?.[0] || null)}
                  className="w-full bg-[#11111a] border border-white/10 rounded-xl p-2 text-xs text-zinc-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-purple-500 file:text-white hover:file:bg-purple-400 cursor-pointer"
                />
                {devZipFile && (
                  <p className="text-[11px] text-purple-300 mt-1 truncate">
                    Ausgewählt: {devZipFile.name} (wird beim Speichern hochgeladen)
                  </p>
                )}
                {devZipUrl && !devZipFile && (
                  <p className="text-[11px] text-emerald-300 mt-1 truncate">
                    Aktuelle Dev-ZIP: {devZipName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Oder Dev-ZIP URL (optional)
                </label>
                <input
                  type="url"
                  value={devZipUrl}
                  onChange={(e) => {
                    setDevZipUrl(e.target.value);
                    if (devZipFile) setDevZipFile(null);
                  }}
                  placeholder="https://..."
                  className="w-full bg-[#11111a] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-400"
                />
                {detectExternalFileHoster(devZipUrl) && !devZipFile && (
                  <p className="text-[11px] text-amber-300 mt-1 font-semibold">
                    ⚠️ {detectExternalFileHoster(devZipUrl)}-Links können nicht direkt im Browser entpackt werden (nur Download). Für Browser-„Run“ lade die .zip links direkt hoch.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Passwort für Dev-Build *
                </label>
                <input
                  type="text"
                  value={devZipPassword}
                  onChange={(e) => setDevZipPassword(e.target.value)}
                  placeholder="z. B. test1234"
                  className="w-full bg-[#11111a] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-purple-200 focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Dev-Version Label
                </label>
                <input
                  type="text"
                  value={devZipVersion}
                  onChange={(e) => setDevZipVersion(e.target.value)}
                  placeholder="z. B. dev-0.9.5"
                  className="w-full bg-[#11111a] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-400"
                />
              </div>
            </div>

            {devZipNotice && (
              <div className="p-3 rounded-xl bg-purple-500/15 border border-purple-400/35 text-xs font-bold text-purple-200">
                {devZipNotice}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingDevZip}
                onClick={handleSaveDevBuild}
                className="px-5 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-xs transition-all cursor-pointer disabled:opacity-50"
              >
                {savingDevZip ? 'Speichere Dev-Build...' : '🔒 Dev-Build & Passwort speichern'}
              </button>
            </div>
          </div>
        </div>

        {/* Playtest-ZIP (Community-Testversion) */}
        <GamePlaytestEditor supabase={supabase} gameId={game.id} />

        {/* Live-Spieler & Ingame-Bots JS-SDK */}
        <div className="bg-[#181826] border border-emerald-400/25 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="text-lg font-black text-white">
                🤖 Live-Spieler &amp; Ingame-Bots JavaScript-SDK
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Sende aus deinem Spiel (z. B. Mineblock mit Bots) per 1-Zeilen-JavaScript die aktuellen Spieler- und Bot-Zahlen direkt an die öffentliche Statistik-Karte auf deiner Spieleseite.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(LIVE_PLAYERS_JS_SNIPPET)}
              className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-xs font-black text-emerald-200 cursor-pointer shrink-0"
            >
              JS-Code kopieren
            </button>
          </div>
          <pre className="bg-[#0b0b14] border border-white/10 rounded-2xl p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
            {LIVE_PLAYERS_JS_SNIPPET}
          </pre>
        </div>

            </div>

            {/* TAB: BASIS & WEBSITE */}
            <div className={activeTab === 'info' ? 'space-y-6' : 'hidden'}>
              <GameAgeRatingEditor supabase={supabase} gameId={game.id} />
        {/* Spieleseite umbauen: Freie Reihenfolge, Ein/Aus & Custom-Widgets */}
        <GamePageLayoutEditor supabase={supabase} gameId={game.id} />

        {/* KI Website Baukasten (Wix-Style) */}
        <GameWebsiteBuilderPanel
          gameId={game.id}
          gameTitle={title || game.title}
          gameGenre={genre || game.genre || 'Indie'}
          defaultAccentColor={accentColor}
        />

        {/* SECTION 2: General Information */}
        <div id="sec-info" className="scroll-mt-36 bg-[#181826] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <h3 className="text-lg font-bold text-white flex items-center gap-2 pb-4 border-b border-white/10">
            <Gamepad2 className="w-5 h-5 text-[#fa5c5c]" />
            <span>Allgemeine Spiel-Informationen</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Spieltitel *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                URL-Slug *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Kurzbeschreibung (Tagline)
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Ein prägnanter Satz, der dein Spiel beschreibt..."
              className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Ausführliche Beschreibung (About the game)
            </label>
            <textarea
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl p-4 text-sm text-white focus:outline-none focus:border-[#fa5c5c] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Genre
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Tags (kommagetrennt)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="2D, Pixel Art, Retro, Multiplayer"
                className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: Cover & Media */}
        <div id="sec-cover" className="scroll-mt-36 bg-[#181826] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <h3 className="text-lg font-bold text-white flex items-center gap-2 pb-4 border-b border-white/10">
            <ImageIcon className="w-5 h-5 text-[#fa5c5c]" />
            <span>Cover-Artwork</span>
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative aspect-[16/9] w-64 rounded-2xl bg-black/40 border border-white/15 overflow-hidden flex items-center justify-center shrink-0 shadow-lg">
              {coverPreview ? (
                <img
                  src={coverPreview}
                  alt="Cover Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-4 text-zinc-500 text-xs">
                  Kein Cover hinterlegt
                </div>
              )}
            </div>

            <div className="space-y-3 flex-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Neues Cover-Bild hochladen
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverSelect}
                className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl p-2 text-sm text-zinc-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#fa5c5c] file:text-white hover:file:bg-[#e04848] cursor-pointer"
              />
              <p className="text-[11px] text-zinc-400">
                Empfohlenes Format: 16:9 oder 2:1 (z. B. 1280x720). PNG, JPG oder WebP.
              </p>
            </div>
          </div>
        </div>
            </div>

            {/* TAB: DESIGN & UI */}
            <div className={activeTab === 'design' ? 'space-y-6' : 'hidden'}>
              <GameLoaderEditor
                supabase={supabase}
                gameId={game.id}
                gameTitle={title || game.title}
                defaultAccentColor={accentColor}
                defaultCoverUrl={coverPreview || game.cover_url}
              />
              <GameCardStyleEditor
                supabase={supabase}
                gameId={game.id}
                gameTitle={title || game.title}
                gameGenre={genre}
                coverUrl={coverPreview || game.cover_url}
              />
        {/* SECTION 4: itch.io Theme Customizer & Studio */}
        <div id="sec-theme" className="scroll-mt-36 bg-[#181826] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-8 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Palette className="w-5 h-5 text-[#fa5c5c]" />
                <span>Erweiterter itch.io Page-Styler & Theme-Studio</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Verwandle deine Spieleseite in eine einzigartige Welt mit Retro-Fonts, Cyber-Grids, CRT-Scanlines und Wallpaper.
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] bg-white/5 border border-white/10 px-3 py-1 rounded-full text-zinc-300">
              <Wand2 className="w-3.5 h-3.5 text-amber-400" />
              <span>itch.io Style</span>
            </div>
          </div>

          {/* 1. Quick Presets Bar */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>1-Klick Themen-Vorlagen (Presets)</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {QUICK_THEME_PRESETS.filter(
                (p) => !p.exclusiveOnly || (p.shopItemId && ownedShopIds.includes(p.shopItemId))
              ).map((p) => {
                const lockedVip = Boolean(p.vipOnly && !isStudioVip);
                const lockedShop = Boolean(p.shopItemId && !ownedShopIds.includes(p.shopItemId));
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      if (lockedVip) {
                        setShopThemePromo(null);
                        setVipPromoPreset(p);
                        return;
                      }
                      if (lockedShop) {
                        setVipPromoPreset(null);
                        setShopThemePromo(p);
                        return;
                      }
                      setBgColor(p.bgColor);
                      setTextColor(p.textColor);
                      setAccentColor(p.accentColor);
                      setThemeFont(p.font);
                      setThemePattern(p.pattern);
                      setThemeBorderStyle(p.borderStyle);
                    }}
                    className={`relative p-3 rounded-2xl border transition-all text-left flex flex-col items-start gap-1 cursor-pointer group hover:scale-[1.02] ${
                      p.exclusiveOnly
                        ? 'border-cyan-300/80 bg-gradient-to-br from-[#0e1033] via-[#132459] to-[#2c1258] shadow-[0_0_20px_rgba(56,189,248,0.28)] hover:border-white'
                        : p.vipOnly
                        ? 'border-cyan-400/35 bg-gradient-to-br from-[#0b1f33]/80 to-[#141422] hover:border-cyan-300/60'
                        : p.shopItemId
                        ? 'border-amber-400/35 bg-gradient-to-br from-[#23190c]/80 to-[#141422] hover:border-amber-300/60'
                        : 'border-white/10 bg-black/40 hover:bg-white/10 hover:border-white/20'
                    }`}
                  >
                    {p.vipOnly && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-cyan-400/20 border border-cyan-300/40 text-cyan-200">
                        {lockedVip ? <Lock className="w-2.5 h-2.5" /> : '💎'}
                        <span>VIP</span>
                      </span>
                    )}
                    {p.exclusiveOnly ? (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-purple-400 text-[#071022]">
                        <span>1/1</span>
                      </span>
                    ) : (
                      p.shopItemId && (
                        <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200">
                          {lockedShop ? <Lock className="w-2.5 h-2.5" /> : '✓'}
                          <span>SHOP</span>
                        </span>
                      )
                    )}
                    <span className="text-lg group-hover:scale-110 transition-transform">{p.icon}</span>
                    <span className="text-xs font-bold text-white leading-tight mt-0.5 pr-6">{p.name}</span>
                    <div className="flex items-center gap-1 mt-1">
                      <span style={{ backgroundColor: p.bgColor }} className="w-2.5 h-2.5 rounded-full border border-white/20" />
                      <span style={{ backgroundColor: p.accentColor }} className="w-2.5 h-2.5 rounded-full border border-white/20" />
                    </div>
                  </button>
                );
              })}
            </div>

            {shopThemePromo && (
              <div className="mt-4 rounded-2xl bg-gradient-to-r from-[#261a0c] via-[#1b1525] to-[#141828] border-2 border-amber-400/45 p-5 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-black">
                      🪙 SHOP SPIEL-THEME
                    </span>
                    <span className="text-xs font-bold text-amber-200">
                      {shopThemePromo.icon} {shopThemePromo.name}
                    </span>
                  </div>
                  <h4 className="text-sm sm:text-base font-black text-white">
                    Dieses Spiel-Hintergrund-Theme gibt es im MichCoins-Shop!
                  </h4>
                  <p className="text-xs text-zinc-300 max-w-xl leading-relaxed">
                    Schalte das Theme <strong>{shopThemePromo.name}</strong> einmalig mit MichCoins im Shop frei – danach kannst du es für alle deine Spiele nutzen!
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href="/shop"
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow-lg whitespace-nowrap"
                  >
                    🪙 Im Shop freischalten →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShopThemePromo(null)}
                    className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-zinc-300 cursor-pointer"
                  >
                    Später
                  </button>
                </div>
              </div>
            )}

            {vipPromoPreset && (
              <div className="mt-4 rounded-2xl bg-gradient-to-r from-[#0a2239] via-[#13182d] to-[#1a1030] border-2 border-cyan-400/45 p-5 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-400 text-black">
                      💎 NUR FÜR TEAM VIP
                    </span>
                    <span className="text-xs font-bold text-cyan-200">
                      {vipPromoPreset.icon} {vipPromoPreset.name}
                    </span>
                  </div>
                  <h4 className="text-sm sm:text-base font-black text-white">
                    Hol dir 💎 Studio VIP / Ultra für exklusive VIP-Themes!
                  </h4>
                  <p className="text-xs text-zinc-300 max-w-xl leading-relaxed">
                    Mit <strong>Studio VIP / Ultra (19,99 € / Woche)</strong> schaltest du sofort alle 6 VIP-Design-Vorlagen, 1x wöchentlichen Startseiten-Spotlight, Early Access zu Live-Events und alle PRO-Funktionen frei!
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href="/premium"
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:brightness-110 text-black font-black text-xs shadow-lg whitespace-nowrap"
                  >
                    💎 Jetzt VIP holen →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setVipPromoPreset(null)}
                    className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-zinc-300 cursor-pointer"
                  >
                    Später
                  </button>
                </div>
              </div>
            )}


          </div>

          {/* 2. Colors */}
          <div className="pt-2 border-t border-white/10">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[#fa5c5c]" />
              <span>Farbschema anpassen</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-black/30 p-3.5 rounded-2xl border border-white/5">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Hintergrundfarbe
                </span>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-3 py-1.5 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div className="bg-black/30 p-3.5 rounded-2xl border border-white/5">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Textfarbe
                </span>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-3 py-1.5 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div className="bg-black/30 p-3.5 rounded-2xl border border-white/5">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Akzentfarbe (Buttons & Badges)
                </span>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0 shrink-0"
                  />
                  <input
                    type="text"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-3 py-1.5 text-xs text-white font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Typography (Google Fonts) */}
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center justify-between mb-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-sky-400" />
                <span>Schriftart für Titel & Überschriften</span>
              </label>
              <span className="text-[11px] text-zinc-400">Google Fonts integriert</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {THEME_FONTS.map((font) => (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => setThemeFont(font.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between h-24 ${
                    themeFont === font.id
                      ? 'bg-sky-500/15 border-sky-400 shadow-md shadow-sky-500/15'
                      : 'bg-black/30 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold text-white truncate">{font.label}</span>
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                      {font.category}
                    </span>
                  </div>
                  <div
                    style={{ fontFamily: font.fontFamily }}
                    className="text-xs text-zinc-200 truncate mt-1 leading-snug"
                  >
                    {font.previewSample}
                  </div>
                  <div className="text-[10px] text-zinc-500 font-mono">
                    font-family: {font.id}
                  </div>
                </button>
              ))}
            </div>


          </div>

          {/* 4. Background Pattern & Texture */}
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center justify-between mb-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Layout className="w-3.5 h-3.5 text-purple-400" />
                <span>Hintergrund-Muster & Textur</span>
              </label>
              <span className="text-[11px] text-zinc-400">Nahtlose CSS-Effekte</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {THEME_PATTERNS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setThemePattern(p.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[76px] ${
                    themePattern === p.id
                      ? 'bg-purple-500/20 border-purple-400 shadow-md shadow-purple-500/15'
                      : 'bg-black/30 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">{p.icon}</span>
                    <span className="text-xs font-bold text-white">{p.label}</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 line-clamp-1 mt-1">
                    {p.description}
                  </span>
                </button>
              ))}
            </div>


          </div>

          {/* 5. Custom Wallpaper URL & Dimmer Slider */}
          <div className="pt-2 border-t border-white/10 space-y-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Eigenes Hintergrundbild (Wallpaper) & Abdunklung</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <input
                  type="url"
                  value={themeBgImage}
                  onChange={(e) => setThemeBgImage(e.target.value)}
                  placeholder="https://example.com/mein-game-wallpaper.jpg (optional)"
                  className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#fa5c5c]"
                />
                <span className="text-[11px] text-zinc-500 mt-1 block">
                  Direktlink zu einem Artwork oder Screenshot. Wird über dem Farbton zentriert dargestellt.
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-zinc-300 mb-1">
                  <span>Hintergrund-Dimmer:</span>
                  <span className="font-bold text-amber-400">{themeBgDim}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={themeBgDim}
                  onChange={(e) => setThemeBgDim(Number(e.target.value))}
                  className="w-full accent-[#fa5c5c] cursor-pointer"
                />
                <span className="text-[10px] text-zinc-500 block">
                  Dunkelt das Wallpaper ab, damit Text optimal lesbar bleibt.
                </span>
              </div>
            </div>
          </div>

          {/* 6. Border Styles */}
          <div className="pt-2 border-t border-white/10">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              <span>Karten-, Ecken- & Rahmenstil</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {THEME_BORDER_STYLES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setThemeBorderStyle(b.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    themeBorderStyle === b.id
                      ? 'bg-amber-400/15 border-amber-400 shadow-md shadow-amber-400/15'
                      : 'bg-black/30 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">{b.icon}</span>
                    <span className="text-xs font-bold text-white">{b.label}</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 mt-1 line-clamp-2">
                    {b.description}
                  </span>
                </button>
              ))}
            </div>


          </div>

          {/* 6b. 5 Custom Button & UI Templates */}
          <div className="pt-4 border-t border-white/10">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>Button- &amp; UI-Vorlagen (5 Styles für deine Spieleseite)</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {THEME_BUTTON_STYLES.map((st) => {
                const active = buttonStyle === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={async () => {
                      setButtonStyle(st.id);
                      if (game?.id) {
                        await saveGameButtonStyle(supabase, game.id, st.id);
                        setSuccessMessage(`🎨 Button-Vorlage „${st.label}“ gespeichert!`);
                        setTimeout(() => setSuccessMessage(null), 2500);
                      }
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      active
                        ? 'bg-cyan-400/15 border-cyan-400 shadow-md shadow-cyan-400/15'
                        : 'bg-black/30 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base">{st.icon}</span>
                        <span className="text-xs font-black text-white">{st.label}</span>
                      </div>
                      <p className="text-[10px] text-zinc-400 leading-snug">
                        {st.description}
                      </p>
                    </div>

                    <div
                      style={{ backgroundColor: accentColor }}
                      className={`py-1.5 px-2.5 text-center text-[10px] text-white ${st.previewClass}`}
                    >
                      ▶ PLAY
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6c. 5 Custom Player Frame Templates */}
          <div className="pt-4 border-t border-white/10">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3 flex items-center gap-1.5">
              <Gamepad2 className="w-3.5 h-3.5 text-amber-300" />
              <span>Player-Rahmen-Vorlagen (5 Styles rund um „Run Game“)</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {THEME_PLAYER_FRAMES.map((pf) => {
                const active = playerFrame === pf.id;
                return (
                  <button
                    key={pf.id}
                    type="button"
                    onClick={async () => {
                      setPlayerFrame(pf.id);
                      if (game?.id) {
                        await saveGameUiStyles(supabase, game.id, { playerFrame: pf.id });
                        setSuccessMessage(`🕹️ Player-Rahmen „${pf.label}“ gespeichert!`);
                        setTimeout(() => setSuccessMessage(null), 2500);
                      }
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      active
                        ? 'bg-amber-400/15 border-amber-400 shadow-md shadow-amber-400/15'
                        : 'bg-black/30 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base">{pf.icon}</span>
                        <span className="text-xs font-black text-white">{pf.label}</span>
                      </div>
                      <p className="text-[10px] text-zinc-400 leading-snug">
                        {pf.description}
                      </p>
                    </div>
                    <div
                      className={`h-10 w-full flex items-center justify-center text-[9px] font-mono font-black text-zinc-300 ${pf.previewClass}`}
                    >
                      16:9 STAGE
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6d. 5 Custom Badge & Sticker Templates */}
          <div className="pt-4 border-t border-white/10">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-pink-300" />
              <span>Badge- &amp; Preis-Sticker-Vorlagen (5 Styles)</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {THEME_BADGE_STYLES.map((bs) => {
                const active = badgeStyle === bs.id;
                return (
                  <button
                    key={bs.id}
                    type="button"
                    onClick={async () => {
                      setBadgeStyle(bs.id);
                      if (game?.id) {
                        await saveGameUiStyles(supabase, game.id, { badgeStyle: bs.id });
                        setSuccessMessage(`🏷️ Badge-Stil „${bs.label}“ gespeichert!`);
                        setTimeout(() => setSuccessMessage(null), 2500);
                      }
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      active
                        ? 'bg-pink-500/15 border-pink-400 shadow-md shadow-pink-500/15'
                        : 'bg-black/30 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base">{bs.icon}</span>
                        <span className="text-xs font-black text-white">{bs.label}</span>
                      </div>
                      <p className="text-[10px] text-zinc-400 leading-snug">
                        {bs.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-center">
                      <span
                        style={{ backgroundColor: accentColor }}
                        className={`px-2.5 py-1 text-[10px] text-white ${bs.previewClass}`}
                      >
                        ACTION · 14,99 €
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7. Interactive Live-Preview Studio */}
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                <span>Live-Vorschau deiner Spieleseite (Echtzeit-Render)</span>
              </span>
              <span className="text-[11px] font-mono text-zinc-500">
                Font: {themeFont} • Pattern: {themePattern} • Style: {themeBorderStyle}
              </span>
            </div>

            {/* Studio Frame */}
            <div
              style={{
                backgroundColor: bgColor,
                color: textColor,
                ...getPatternStyles(themePattern, themeBgImage, themeBgDim),
              }}
              className="p-6 sm:p-8 rounded-3xl border border-white/15 transition-all shadow-2xl relative overflow-hidden"
            >
              <div
                style={{
                  borderColor:
                    themeBorderStyle === 'glow' ? `${accentColor}80` : undefined,
                  boxShadow:
                    themeBorderStyle === 'glow' ? `0 0 25px ${accentColor}25` : undefined,
                }}
                className={`p-5 sm:p-6 transition-all ${
                  themeBorderStyle === 'sharp'
                    ? 'rounded-none border-2 border-white/30 bg-black/40'
                    : themeBorderStyle === 'glass'
                    ? 'rounded-3xl border border-white/20 bg-white/5 backdrop-blur-xl'
                    : themeBorderStyle === 'glow'
                    ? 'rounded-2xl border-2 bg-black/50 backdrop-blur-md'
                    : 'rounded-2xl border border-white/15 bg-black/40 backdrop-blur-md'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span
                        style={{ backgroundColor: accentColor }}
                        className="text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow"
                      >
                        {genre || 'Indie'}
                      </span>
                      <span className="text-[10px] text-zinc-300 bg-white/10 px-2 py-0.5 rounded">
                        HTML5 Web
                      </span>
                    </div>

                    <h4
                      style={{
                        fontFamily:
                          THEME_FONTS.find((f) => f.id === themeFont)?.fontFamily || 'inherit',
                      }}
                      className="text-2xl sm:text-3xl font-black tracking-tight"
                    >
                      {title || 'Dein Spiel-Titel'}
                    </h4>

                    <p className="text-xs opacity-75 mt-1 max-w-md line-clamp-1">
                      {tagline || 'Erlebe ein packendes Indie-Abenteuer direkt in deinem Browser.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      style={{ backgroundColor: accentColor }}
                      className={`px-5 py-2.5 text-white text-xs transition-transform hover:scale-105 ${
                        THEME_BUTTON_STYLES.find((s) => s.id === buttonStyle)?.previewClass ||
                        'rounded-xl font-extrabold shadow-lg'
                      }`}
                    >
                      ▶ Play Game
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
            </div>

            {/* TAB: SHOP & RELEASE */}
            <div className={activeTab === 'pricing' ? 'space-y-6' : 'hidden'}>
        {/* SECTION 5: Pricing & Visibility */}
        <div id="sec-pricing" className="scroll-mt-36 bg-[#181826] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <h3 className="text-lg font-bold text-white flex items-center gap-2 pb-4 border-b border-white/10">
            <DollarSign className="w-5 h-5 text-[#fa5c5c]" />
            <span>Preise & Sichtbarkeit</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { id: 'free', label: 'Kostenlos', desc: 'Jeder kann das Spiel gratis spielen.' },
              { id: 'pwyw', label: 'Zahl was du willst', desc: 'Gratis mit freiwilliger Spende.' },
              { id: 'paid', label: 'Kaufpreis', desc: 'Fester Mindestpreis erforderlich.' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPricingType(p.id as any)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  pricingType === p.id
                    ? 'bg-[#fa5c5c]/15 border-[#fa5c5c] text-white shadow-md'
                    : 'bg-black/30 border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                <span className="block font-bold text-sm text-white mb-0.5">{p.label}</span>
                <span className="block text-xs text-zinc-400">{p.desc}</span>
              </button>
            ))}
          </div>

          {/* Price Input for Paid / PWYW */}
          {pricingType === 'paid' && (
            <div className="space-y-4">
              <div className="bg-black/30 border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-sm font-bold text-white block">Kaufpreis in Euro / MichCoins</span>
                  <span className="text-xs text-zinc-400">
                    Spieler schalten dein Spiel direkt mit MichCoins frei (1 € = 100 🪙, z. B. 14,99 € = 1.499 🪙) – ganz ohne Stripe.
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    min="0.50"
                    step="0.50"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-28 bg-[#11111a] border border-[#2d2d3f] rounded-xl px-3.5 py-2 text-sm font-bold text-emerald-300 focus:outline-none focus:border-[#fa5c5c]"
                  />
                  <span className="text-sm font-black text-zinc-300">€</span>
                </div>
              </div>

              {/* Developer Game Discount / Sale */}
              <div className="bg-gradient-to-r from-rose-500/10 to-amber-500/10 border border-rose-500/30 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-extrabold text-white flex items-center gap-2">
                      <span>🔥 Rabatt / Sale auf Kaufpreis</span>
                      {discountPercent > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                          -{discountPercent}% AKTIV
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-zinc-400 block mt-0.5">
                      Reduziere den Preis vorübergehend für Aktionen – wird direkt im Marktplatz & Stripe Checkout angewendet.
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min="0"
                      max="90"
                      value={discountPercent}
                      onChange={(e) =>
                        setDiscountPercent(Math.max(0, Math.min(90, Number(e.target.value) || 0)))
                      }
                      className="w-20 bg-[#11111a] border border-rose-500/40 rounded-xl px-3 py-1.5 text-sm font-black text-rose-300 text-center focus:outline-none focus:border-rose-400"
                    />
                    <span className="text-sm font-black text-zinc-300">%</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[0, 10, 20, 30, 50, 75].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDiscountPercent(pct)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        discountPercent === pct
                          ? 'bg-rose-500 border-rose-400 text-white shadow'
                          : 'bg-black/40 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {pct === 0 ? 'Kein Rabatt (0%)' : `-${pct}%`}
                    </button>
                  ))}
                </div>

                {discountPercent > 0 && (
                  <div className="text-xs font-bold text-zinc-200 bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 flex items-center justify-between">
                    <span>Aktueller Sale-Preis für Käufer:</span>
                    <span className="flex items-center gap-2">
                      <span className="line-through text-zinc-500">
                        {(parseFloat(minPrice) || 0).toFixed(2).replace('.', ',')} €
                      </span>
                      <span className="text-emerald-300 font-black text-sm">
                        {calculateDiscountedPrice(parseFloat(minPrice) || 0, discountPercent)
                          .toFixed(2)
                          .replace('.', ',')}{' '}
                        €
                      </span>
                    </span>
                  </div>
                )}

                <GameVipDiscountEditor supabase={supabase} gameId={game.id} />
              </div>

              {/* Demo gratis, Vollversion per Stripe */}
              <div className="bg-emerald-500/10 border border-emerald-400/30 rounded-2xl p-4 sm:p-5 space-y-3">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <span className="text-sm font-extrabold text-white block">
                      🔐 Demo gratis, Vollversion per MichCoins (In-Game Upgrade)
                    </span>
                    <span className="text-xs text-zinc-300 block mt-0.5">
                      Erlaubt Spielern, dein HTML5-Spiel als Demo im Browser zu starten. Sobald dein Spiel im Code{' '}
                      <code className="text-emerald-300">MICH_OPEN_CHECKOUT</code> sendet, öffnet sich automatisch der MichCoins-Kauf-Dialog!
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={allowDemoPlay}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setAllowDemoPlay(next);
                      if (game?.id) saveGameDemoEnabled(game.id, next);
                    }}
                    className="w-5 h-5 accent-emerald-400 shrink-0"
                  />
                </label>

                {allowDemoPlay && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                        JavaScript-Bridge für dein Spiel (einfach kopieren)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(DEMO_UPGRADE_SNIPPET);
                          setCopiedDemoSnippet(true);
                          setTimeout(() => setCopiedDemoSnippet(false), 2000);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedDemoSnippet ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedDemoSnippet ? 'Kopiert ✓' : 'Code kopieren'}</span>
                      </button>
                    </div>
                    <pre className="bg-black/60 border border-white/10 rounded-xl p-3 font-mono text-[11px] text-emerald-200 overflow-x-auto">
                      {DEMO_UPGRADE_SNIPPET}
                    </pre>
                  </div>
                )}
              </div>

              {/* Free-Weekend-Modus (Fr-So automatisch gratis) */}
              <div className="bg-gradient-to-r from-cyan-500/10 via-emerald-500/10 to-indigo-500/10 border border-cyan-400/35 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-sm font-extrabold text-white flex items-center gap-2 flex-wrap">
                      <span>🎉 Free-Weekend-Modus (Kostenloses Wochenende)</span>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          isFreeWeekendActive(freeWeekend)
                            ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/45'
                            : isFreeWeekendUpcoming(freeWeekend)
                            ? 'bg-amber-400/20 text-amber-200 border-amber-400/40'
                            : 'bg-white/10 text-zinc-400 border-white/15'
                        }`}
                      >
                        {isFreeWeekendActive(freeWeekend)
                          ? '● JETZT GRATIS'
                          : isFreeWeekendUpcoming(freeWeekend)
                          ? '⏳ GEPLANT'
                          : 'AUS'}
                      </span>
                    </span>
                    <span className="text-xs text-zinc-300 block mt-0.5">
                      Schaltet dein kostenpflichtiges Spiel für einen festen Zeitraum automatisch für alle gratis frei. Danach aktiviert sich die Paywall wieder von selbst.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={freeWeekend.enabled}
                    onChange={(e) =>
                      setFreeWeekend((prev) => ({ ...prev, enabled: e.target.checked }))
                    }
                    className="w-5 h-5 accent-cyan-400 shrink-0 cursor-pointer"
                  />
                </div>

                {freeWeekend.enabled && (
                  <div className="space-y-3 pt-3 border-t border-white/10">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const win = getNextWeekendWindow();
                          setFreeWeekend((prev) => ({
                            ...prev,
                            enabled: true,
                            startsAt: win.startsAt,
                            endsAt: win.endsAt,
                          }));
                        }}
                        className="px-3 py-1.5 rounded-xl bg-cyan-400/20 hover:bg-cyan-400/30 border border-cyan-300/40 text-cyan-200 text-xs font-black cursor-pointer"
                      >
                        ⚡ Dieses Wochenende (Fr 18:00 – So 23:59)
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                          Start
                        </label>
                        <input
                          type="datetime-local"
                          value={freeWeekend.startsAt}
                          onChange={(e) =>
                            setFreeWeekend((prev) => ({ ...prev, startsAt: e.target.value }))
                          }
                          className="w-full bg-[#11111a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                          Ende (Paywall wieder aktiv)
                        </label>
                        <input
                          type="datetime-local"
                          value={freeWeekend.endsAt}
                          onChange={(e) =>
                            setFreeWeekend((prev) => ({ ...prev, endsAt: e.target.value }))
                          }
                          className="w-full bg-[#11111a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={freeWeekendSaving || !game?.id}
                        onClick={async () => {
                          if (!game?.id) return;
                          setFreeWeekendSaving(true);
                          const res = await saveFreeWeekend(supabase, game.id, freeWeekend);
                          setFreeWeekendSaving(false);
                          setSuccessMessage(
                            res.savedToSupabase
                              ? '🎉 Free-Weekend-Modus gespeichert & für alle Spieler live!'
                              : '🎉 Free-Weekend-Modus lokal gespeichert!'
                          );
                          setTimeout(() => setSuccessMessage(null), 3500);
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs cursor-pointer disabled:opacity-50"
                      >
                        {freeWeekendSaving ? 'Speichere...' : 'Free-Weekend speichern'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {pricingType === 'pwyw' && (
            <div className="bg-black/30 border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-sm font-bold text-white block">Vorgeschlagene Spende (€)</span>
                <span className="text-xs text-zinc-400">
                  Spieler können gratis spielen oder dir freiwillig MichCoins spenden (1 € = 100 🪙).
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="number"
                  min="1.00"
                  step="0.50"
                  value={suggestedPrice}
                  onChange={(e) => setSuggestedPrice(e.target.value)}
                  className="w-28 bg-[#11111a] border border-[#2d2d3f] rounded-xl px-3.5 py-2 text-sm font-bold text-amber-300 focus:outline-none focus:border-[#fa5c5c]"
                />
                <span className="text-sm font-black text-zinc-300">€</span>
              </div>
            </div>
          )}

          {/* Entwicklungsstatus (Release / In Entwicklung / Prototyp / Pausiert / Eingestellt) */}
          <div className="pt-4 border-t border-white/10 space-y-3">
            <div>
              <span className="text-sm font-bold text-white block">Entwicklungsstatus</span>
              <span className="text-xs text-zinc-400">
                Zeige Spielern, in welchem Stadium sich dein Spiel befindet (z. B. Veröffentlicht oder In Entwicklung).
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {DEV_STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDevStatus(opt.id)}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                    devStatus === opt.id
                      ? 'bg-[#fa5c5c]/15 border-[#fa5c5c] text-white shadow-md'
                      : 'bg-black/30 border-white/10 text-zinc-400 hover:text-white hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">{opt.icon}</span>
                    <span className="font-bold text-xs text-white leading-tight">{opt.shortLabel}</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 line-clamp-2 leading-snug">
                    {opt.description}
                  </span>
                </button>
              ))}
            </div>

            {/* Geplante Veröffentlichung (Coming Soon & Countdown) */}
            <div className="pt-4 mt-4 border-t border-white/10 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-bold text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-400" />
                    <span>Geplante Veröffentlichung (Coming Soon & Countdown)</span>
                  </span>
                  <span className="text-xs text-zinc-400 block mt-0.5">
                    Lade deine ZIPs schon jetzt hoch! Wenn ein Zukunftsdatum gesetzt ist, erscheint das Spiel mit „Coming Soon“ & Live-Countdown und wird erst zum Termin spielbar/downloadbar.
                  </span>
                </div>
              </div>

              <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <input
                  type="datetime-local"
                  value={scheduledReleaseAt}
                  onChange={(e) => setScheduledReleaseAt(e.target.value)}
                  className="bg-[#11111a] border border-indigo-500/40 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-400"
                />

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { label: '+1 Std', hours: 1 },
                    { label: '+24 Std', hours: 24 },
                    { label: '+3 Tage', hours: 72 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const dt = new Date(Date.now() + preset.hours * 3600 * 1000);
                        setScheduledReleaseAt(toDatetimeLocalValue(dt.toISOString()));
                      }}
                      className="px-3 py-1.5 rounded-xl bg-black/40 hover:bg-indigo-500/25 border border-white/10 text-xs font-bold text-indigo-200 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                  {scheduledReleaseAt && (
                    <button
                      type="button"
                      onClick={() => setScheduledReleaseAt('')}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-bold text-rose-300 cursor-pointer"
                    >
                      Sofort freigeben
                    </button>
                  )}
                </div>
              </div>

              {scheduledReleaseAt && (
                <label className="flex items-center justify-between gap-4 bg-black/35 border border-indigo-400/25 rounded-2xl p-4 cursor-pointer">
                  <div>
                    <span className="text-xs sm:text-sm font-extrabold text-white block">
                      🎮 Nur Demo spielbar — Vollversion Coming Soon
                    </span>
                    <span className="text-[11px] text-zinc-400 block mt-0.5">
                      Besucher können die Web-Demo bereits jetzt spielen, während die Vollversion & Downloads bis zum Countdown-Ende gesperrt bleiben.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={demoDuringComingSoon}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setDemoDuringComingSoon(next);
                      if (game?.id) saveGameDemoOnlyComingSoon(game.id, next);
                    }}
                    className="w-5 h-5 accent-indigo-400 shrink-0"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Geschlossene Alpha / Beta Keys */}
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-sm font-bold text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-amber-400" />
                  <span>Geschlossene Alpha / Beta-Keys</span>
                </span>
                <span className="text-xs text-zinc-400 block mt-0.5">
                  Ideal für Spiele „In Entwicklung“: Nur Spieler mit einem gültigen Key können starten & herunterladen.
                </span>
              </div>

              <label className="flex items-center gap-2.5 bg-black/40 border border-white/10 px-4 py-2 rounded-xl text-xs text-white cursor-pointer self-start sm:self-auto">
                <input
                  type="checkbox"
                  checked={isBetaLocked}
                  onChange={(e) => setIsBetaLocked(e.target.checked)}
                  className="rounded accent-amber-400"
                />
                <span className="font-bold">
                  {isBetaLocked ? '🔒 Mit Beta-Key gesperrt' : 'Offen für alle'}
                </span>
              </label>
            </div>

            {isBetaLocked && (
              <div className="bg-[#12121d] border border-amber-400/25 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    value={newBetaKeyInput}
                    onChange={(e) => setNewBetaKeyInput(e.target.value.toUpperCase())}
                    placeholder="Eigener Key (z. B. ALPHA-2026)"
                    className="flex-1 bg-[#181826] border border-[#2d2d3f] rounded-xl px-4 py-2 text-xs text-amber-300 font-mono uppercase focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newBetaKeyInput.trim().toUpperCase();
                      if (!clean) return;
                      if (!betaKeys.includes(clean)) {
                        setBetaKeys([...betaKeys, clean]);
                      }
                      setNewBetaKeyInput('');
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs cursor-pointer"
                  >
                    + Key hinzufügen
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const randomKey = generateRandomBetaKey(
                        devStatus === 'prototype' ? 'ALPHA' : 'BETA'
                      );
                      setBetaKeys([...betaKeys, randomKey]);
                    }}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/10 cursor-pointer"
                  >
                    🎲 Zufalls-Key
                  </button>
                </div>

                {betaKeys.length === 0 ? (
                  <p className="text-xs text-zinc-400">
                    Noch keine Keys angelegt. Klicke auf <strong>„🎲 Zufalls-Key“</strong>, um deinen ersten Tester-Key zu erstellen!
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {betaKeys.map((k) => (
                      <div
                        key={k}
                        className="flex items-center gap-2 bg-black/50 border border-amber-400/30 rounded-xl px-3 py-1.5 text-xs"
                      >
                        <code className="font-mono font-bold text-amber-300">{k}</code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(k);
                            setCopiedBetaKey(k);
                            setTimeout(() => setCopiedBetaKey(null), 2000);
                          }}
                          className="text-zinc-400 hover:text-white cursor-pointer"
                          title="Key kopieren"
                        >
                          {copiedBetaKey === k ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setBetaKeys(betaKeys.filter((item) => item !== k))}
                          className="text-zinc-500 hover:text-red-400 cursor-pointer"
                          title="Key löschen"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Status Toggle */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-white block">Sichtbarkeit des Spiels</span>
              <span className="text-xs text-zinc-400">
                {isPublished ? 'Öffentlich im Marktplatz gelistet' : 'Privater Entwurf (nur für dich sichtbar)'}
              </span>
            </div>

            <label className="flex items-center gap-2 bg-black/40 border border-white/10 px-4 py-2 rounded-xl text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="rounded accent-[#fa5c5c]"
              />
              <span className="font-semibold">{isPublished ? 'Öffentlich' : 'Entwurf'}</span>
            </label>
          </div>
        </div>
            </div>

            {/* TAB: WARTUNG & STATS */}
            <div className={activeTab === 'ops' ? 'space-y-6' : 'hidden'}>
        {/* SECTION 6: Downtime & Wartungsmodus */}
        <div id="sec-downtime" className={`scroll-mt-36 border-2 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl transition-all ${
          isDowntime
            ? 'bg-[#1e1914] border-amber-500/60 shadow-amber-500/10'
            : 'bg-[#181826] border-white/10'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                isDowntime
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                  : 'bg-white/5 text-zinc-400 border border-white/10'
              }`}>
                <Wrench className={`w-5 h-5 ${isDowntime ? 'animate-pulse' : ''}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white">
                    Wartungsmodus & Downtime (Spiel deaktivieren)
                  </h3>
                  {isDowntime && (
                    <span className="bg-amber-400 text-black text-[10px] font-black uppercase px-2 py-0.5 rounded shadow">
                      Aktiv
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Deaktiviere das Spiel vorübergehend für Spieler während großer Updates oder Fehlerbehebungen.
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer self-start sm:self-auto">
              <input
                type="checkbox"
                checked={isDowntime}
                onChange={(e) => setIsDowntime(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-14 h-7 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[4px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>

          {isDowntime ? (
            <div className="space-y-5 animate-in fade-in">
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 text-xs text-amber-200 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold block text-amber-300">
                    Das Spiel ist für Besucher aktuell pausiert!
                  </span>
                  <p className="text-zinc-300 leading-relaxed">
                    Besucher sehen anstelle des Spiels ein gut sichtbares Wartungsbanner mit deinem Grund. Du als Besitzer kannst das Spiel weiterhin testen.
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                    Grund für die Wartung / Downtime-Meldung *
                  </label>
                  <span className="text-[11px] text-zinc-400">Wird Spielern im Wartungsbanner angezeigt</span>
                </div>
                <textarea
                  rows={3}
                  value={downtimeReason}
                  onChange={(e) => setDowntimeReason(e.target.value)}
                  placeholder="z. B. Wir spielen gerade das große Chapter 8 Update ein und optimieren die Shader. Wir sind in Kürze wieder da!"
                  className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-400 resize-none"
                />

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-[11px] text-zinc-400">Vorlagen:</span>
                  <button
                    type="button"
                    onClick={() => setDowntimeReason('Wir spielen gerade ein großes neues Inhalts-Update ein. Gleich wieder online!')}
                    className="text-[10px] bg-white/5 hover:bg-white/10 text-zinc-300 px-2.5 py-1 rounded-lg border border-white/10 transition-colors"
                  >
                    🚀 Großes Update
                  </button>
                  <button
                    type="button"
                    onClick={() => setDowntimeReason('Geplante Server-Wartungsarbeiten und Fehlerbehebungen. Wir sind in wenigen Minuten zurück!')}
                    className="text-[10px] bg-white/5 hover:bg-white/10 text-zinc-300 px-2.5 py-1 rounded-lg border border-white/10 transition-colors"
                  >
                    🛠️ Server-Wartung
                  </button>
                  <button
                    type="button"
                    onClick={() => setDowntimeReason('Dringender Bugfix-Patch zur Behebung von Grafik- und Performancefehlern.')}
                    className="text-[10px] bg-white/5 hover:bg-white/10 text-zinc-300 px-2.5 py-1 rounded-lg border border-white/10 transition-colors cursor-pointer"
                  >
                    🐛 Dringender Bugfix
                  </button>
                  <button
                    type="button"
                    onClick={() => setDowntimeReason('Vorbereitung für das nächste Turnier / den nächsten Cup. Gleich startet die Lobby!')}
                    className="text-[10px] bg-white/5 hover:bg-white/10 text-zinc-300 px-2.5 py-1 rounded-lg border border-white/10 transition-colors cursor-pointer"
                  >
                    🏆 Cup-Vorbereitung
                  </button>
                  <button
                    type="button"
                    onClick={() => setDowntimeReason('Wichtiges Sicherheits-Update wird eingespielt. Eure Spielstände bleiben sicher!')}
                    className="text-[10px] bg-white/5 hover:bg-white/10 text-zinc-300 px-2.5 py-1 rounded-lg border border-white/10 transition-colors cursor-pointer"
                  >
                    🛡️ Sicherheits-Fix
                  </button>
                  <button
                    type="button"
                    onClick={() => setDowntimeReason('Performance-Boost & kürzere Ladezeiten werden gerade aktiviert!')}
                    className="text-[10px] bg-white/5 hover:bg-white/10 text-zinc-300 px-2.5 py-1 rounded-lg border border-white/10 transition-colors cursor-pointer"
                  >
                    ⚡ Performance-Boost
                  </button>
                </div>
              </div>

              {/* Live Wartungs-Phase (1/4 - 4/4) & Banner-Optik */}
              <div className="bg-[#0f1722] border border-[#2a475e] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase text-[#66c0f4]">
                    📊 Live-Wartungsphase (auf /games/{game.slug} sichtbar)
                  </span>
                  <span className="font-mono text-xs font-black text-[#beee11]">
                    {MAINT_PHASES[maintPhase].pct}% · Phase {maintPhase}/4
                  </span>
                </div>
                <div className="h-2 bg-black/50 border border-[#2a475e] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${MAINT_PHASES[maintPhase].pct}%`,
                      background: 'linear-gradient(90deg, #66c0f4 0%, #a4d007 100%)',
                    }}
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {([1, 2, 3, 4] as MaintenancePhase[]).map((ph) => {
                    const active = maintPhase === ph;
                    return (
                      <button
                        key={ph}
                        type="button"
                        onClick={() => {
                          setMaintPhase(ph);
                          saveGameMaintLiveMeta(supabase, game.id, {
                            phase: ph,
                            template: schedTemplate,
                            reasonTag: schedReasonTag,
                          });
                        }}
                        className={`p-2 text-left text-[11px] font-bold border cursor-pointer ${
                          active
                            ? 'bg-[#2a475e] border-[#66c0f4] text-white'
                            : 'bg-[#16202d] border-[#2a475e] text-[#8f98a0] hover:text-white'
                        }`}
                      >
                        <div className="text-[9px] font-mono opacity-80">{ph}/4 · {MAINT_PHASES[ph].pct}%</div>
                        <div className="truncate">{MAINT_PHASES[ph].label}</div>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <select
                    value={schedTemplate}
                    onChange={(e) => {
                      const nextTpl = e.target.value as MaintenanceBannerTemplate;
                      setSchedTemplate(nextTpl);
                      saveGameMaintLiveMeta(supabase, game.id, { template: nextTpl });
                    }}
                    className="w-full px-3 py-1.5 text-xs"
                  >
                    {(Object.keys(MAINT_BANNER_TEMPLATES) as MaintenanceBannerTemplate[]).map((k) => (
                      <option key={k} value={k}>
                        Design: {MAINT_BANNER_TEMPLATES[k].label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={schedReasonTag}
                    onChange={(e) => {
                      const nextTag = e.target.value as MaintenanceReasonTag;
                      setSchedReasonTag(nextTag);
                      saveGameMaintLiveMeta(supabase, game.id, { reasonTag: nextTag });
                    }}
                    className="w-full px-3 py-1.5 text-xs"
                  >
                    {(Object.keys(MAINT_REASON_TAGS) as MaintenanceReasonTag[]).map((k) => (
                      <option key={k} value={k}>
                        Tag: {MAINT_REASON_TAGS[k].icon} {MAINT_REASON_TAGS[k].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Voraussichtliches Ende der Downtime (optional · Auto-Ende)</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="datetime-local"
                    value={downtimeEstimatedEnd}
                    onChange={(e) => setDowntimeEstimatedEnd(e.target.value)}
                    className="w-full sm:w-72 bg-[#11111a] border border-[#2d2d3f] rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                  {[
                    ['+15 Min', 15],
                    ['+30 Min', 30],
                    ['+1 Std', 60],
                    ['+2 Std', 120],
                  ].map(([label, mins]) => (
                    <button
                      key={String(label)}
                      type="button"
                      onClick={() =>
                        setDowntimeEstimatedEnd(
                          toDatetimeLocalValue(new Date(Date.now() + Number(mins) * 60000).toISOString())
                        )
                      }
                      className="px-2.5 py-2 bg-[#16202d] border border-[#2a475e] hover:border-[#66c0f4] text-[11px] font-bold text-[#66c0f4] cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1-Klick: Wartung beenden + Update-Devlog */}
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/35 p-4 space-y-3">
                <div className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                  <span>🔄 Wartung beenden &amp; Update-Devlog in 1 Klick</span>
                </div>
                <input
                  type="text"
                  value={endDevlogText}
                  onChange={(e) => setEndDevlogText(e.target.value)}
                  placeholder="Was wurde im Update geändert? (z. B. v1.2: Neue Level & Bugfixes)"
                  className="w-full bg-[#11111a] border border-emerald-400/30 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="button"
                  disabled={endingWithDevlog}
                  onClick={async () => {
                    if (!game) return;
                    setEndingWithDevlog(true);
                    try {
                      await supabase
                        .from('games')
                        .update({
                          is_downtime: false,
                          downtime_reason: null,
                          downtime_estimated_end: null,
                        })
                        .eq('id', game.id);
                      saveGameMaintenanceWindow(game.id, null);
                      setIsDowntime(false);
                      setDowntimeReason('');
                      setDowntimeEstimatedEnd('');
                      setSchedStart('');
                      setSchedEnd('');

                      await supabase.from('devlogs').insert({
                        game_id: game.id,
                        creator_id: game.creator_id,
                        title: '🛠️ Update & Wartung abgeschlossen',
                        content:
                          endDevlogText.trim() ||
                          'Die Wartungsarbeiten wurden erfolgreich abgeschlossen. Viel Spaß beim Spielen!',
                      });
                      setEndDevlogText('');
                      setStatusMessage('✅ Wartung beendet & Update-Devlog veröffentlicht!');
                    } finally {
                      setEndingWithDevlog(false);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  {endingWithDevlog ? 'Speichere...' : '✅ Wartung beenden & Devlog posten'}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-400 leading-relaxed">
              Wartungsmodus ist aktuell deaktiviert. Dein Spiel kann normal von allen Besuchern gespielt und heruntergeladen werden.
            </p>
          )}

          {/* Geplantes Wartungsfenster (Auto-Start & Auto-Ende) */}
          <div className="pt-4 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>📅 Geplantes Wartungsfenster (Auto-Start &amp; Auto-Ende)</span>
              </div>
              <span className="text-[11px] text-zinc-400">
                15 Min vorher erscheint automatisch ein Warnbanner für Spieler
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Start</label>
                <input
                  type="datetime-local"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  className="w-full bg-[#11111a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Ende</label>
                <input
                  type="datetime-local"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  className="w-full bg-[#11111a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Grund</label>
                <input
                  type="text"
                  value={schedReason}
                  onChange={(e) => setSchedReason(e.target.value)}
                  placeholder="z. B. Patch v1.3"
                  className="w-full bg-[#11111a] border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Grund-Tag</label>
                <select
                  value={schedReasonTag}
                  onChange={(e) => setSchedReasonTag(e.target.value as MaintenanceReasonTag)}
                  className="w-full bg-[#11111a] border border-white/15 px-3 py-2 text-xs text-white"
                >
                  {(Object.keys(MAINT_REASON_TAGS) as MaintenanceReasonTag[]).map((k) => (
                    <option key={k} value={k}>
                      {MAINT_REASON_TAGS[k].icon} {MAINT_REASON_TAGS[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Banner-Vorlage</label>
                <select
                  value={schedTemplate}
                  onChange={(e) => setSchedTemplate(e.target.value as MaintenanceBannerTemplate)}
                  className="w-full bg-[#11111a] border border-white/15 px-3 py-2 text-xs text-white"
                >
                  {(Object.keys(MAINT_BANNER_TEMPLATES) as MaintenanceBannerTemplate[]).map((k) => (
                    <option key={k} value={k}>
                      {MAINT_BANNER_TEMPLATES[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Vorwarn-Banner</label>
                <select
                  value={schedWarnMins}
                  onChange={(e) => setSchedWarnMins(Number(e.target.value))}
                  className="w-full bg-[#11111a] border border-white/15 px-3 py-2 text-xs text-white"
                >
                  <option value={15}>15 Min. vorher</option>
                  <option value={30}>30 Min. vorher</option>
                  <option value={60}>60 Min. vorher</option>
                </select>
              </div>
            </div>
            {/* Live Banner Preview */}
            <div
              className={`px-4 py-2.5 text-xs font-bold flex flex-wrap items-center gap-2 ${MAINT_BANNER_TEMPLATES[schedTemplate].containerClass} ${MAINT_BANNER_TEMPLATES[schedTemplate].textClass}`}
            >
              <span
                className={`text-[10px] font-black uppercase px-2 py-0.5 ${MAINT_BANNER_TEMPLATES[schedTemplate].badgeClass}`}
              >
                {MAINT_REASON_TAGS[schedReasonTag].icon} {MAINT_REASON_TAGS[schedReasonTag].label}
              </span>
              <span>
                Vorschau: Geplante Wartung startet in <strong>{schedWarnMins} Min</strong>
                {schedReason ? ` (${schedReason})` : ''} — bitte Fortschritt speichern!
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  if (!game || !schedStart || !schedEnd) return;
                  saveGameMaintenanceWindow(game.id, {
                    startIso: new Date(schedStart).toISOString(),
                    endIso: new Date(schedEnd).toISOString(),
                    reason: schedReason.trim() || 'Geplante Wartung',
                    bannerTemplate: schedTemplate,
                    reasonTag: schedReasonTag,
                    warnMinutesBefore: schedWarnMins,
                  });
                  setSchedSavedMsg('📅 Wartungsfenster gespeichert (Auto-Start & Auto-Ende aktiv)!');
                  setTimeout(() => setSchedSavedMsg(null), 3000);
                }}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs cursor-pointer"
              >
                📅 Wartungsfenster speichern
              </button>
              {schedStart && (
                <button
                  type="button"
                  onClick={() => {
                    if (!game) return;
                    saveGameMaintenanceWindow(game.id, null);
                    setSchedStart('');
                    setSchedEnd('');
                    setSchedReason('');
                    setSchedSavedMsg('🗑️ Geplantes Wartungsfenster gelöscht.');
                    setTimeout(() => setSchedSavedMsg(null), 2500);
                  }}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Löschen
                </button>
              )}
              {schedSavedMsg && (
                <span className="text-xs font-bold text-emerald-300">{schedSavedMsg}</span>
              )}
            </div>
          </div>
        </div>
            </div>

            {/* TAB: ERFOLGE & DLCS */}
            <div className={activeTab === 'content' ? 'space-y-6' : 'hidden'}>
        {/* SECTION 7: In-Game Achievements & Custom Trophies */}
        <div id="achievements" className="bg-[#181826] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <span>Eigene In-Game Erfolge & Trophäen</span>
                {customAchievements.length > 0 && (
                  <span className="text-xs bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full font-bold">
                    {customAchievements.length} erstellt
                  </span>
                )}
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Erstelle eigene Trophäen mit XP für dein Spiel. Web-Games können Erfolge per JavaScript <code className="text-amber-300">postMessage</code> live beim Spielen freischalten!
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAddAchievement(!showAddAchievement);
                setAchError(null);
              }}
              style={{ backgroundColor: accentColor }}
              className="px-4 py-2 rounded-xl text-white font-bold text-xs flex items-center gap-1.5 shadow hover:scale-105 transition-all self-start sm:self-auto cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddAchievement ? 'Formular schließen' : '+ Neuen Erfolg erstellen'}</span>
            </button>
          </div>

          {/* Feedback messages for achievements */}
          {achSuccess && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{achSuccess}</span>
            </div>
          )}

          {achError && (
            <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{achError}</span>
            </div>
          )}

          {/* New Achievement Form */}
          {showAddAchievement && (
            <div className="bg-[#12121d] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="font-extrabold text-white text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Neuen Erfolg anlegen
                </span>
                <span className="text-[11px] text-zinc-400">
                  Gilt speziell für dieses Spiel
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-1.5">
                    Titel des Erfolgs *
                  </label>
                  <input
                    type="text"
                    value={achTitle}
                    onChange={(e) => handleAchTitleChange(e.target.value)}
                    placeholder="z. B. Drache bezwungen oder Highscore 10.000"
                    className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* Key / Code */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-1.5 flex items-center justify-between">
                    <span>Erfolgs-Key (ID für Code) *</span>
                    <span className="text-[10px] text-zinc-500 lowercase">nur a-z, 0-9, Bindestrich</span>
                  </label>
                  <div className="relative">
                    <Key className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={achKey}
                      onChange={(e) => {
                        setAchKeyEdited(true);
                        setAchKey(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-'));
                      }}
                      placeholder="z. B. defeat-dragon"
                      className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl pl-9 pr-4 py-2 text-sm text-amber-300 font-mono focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-1.5">
                  Beschreibung
                </label>
                <textarea
                  rows={2}
                  value={achDesc}
                  onChange={(e) => setAchDesc(e.target.value)}
                  placeholder="z. B. Schließe Welt 4 ohne Schaden ab und finde den geheimen Schalter."
                  className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-400 resize-none"
                />
              </div>

              {/* Icon / Emoji Picker */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-2">
                  Icon / Emoji auswählen
                </label>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  {EMOJI_PRESETS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setAchIcon(emoji)}
                      className={`w-9 h-9 rounded-xl border text-lg flex items-center justify-center transition-all cursor-pointer ${
                        achIcon === emoji
                          ? 'bg-amber-400/20 border-amber-400 scale-110 shadow'
                          : 'bg-black/30 border-white/10 hover:border-white/30 hover:scale-105'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                  <div className="flex items-center gap-1.5 ml-2">
                    <span className="text-[11px] text-zinc-400">Custom:</span>
                    <input
                      type="text"
                      maxLength={4}
                      value={achIcon}
                      onChange={(e) => setAchIcon(e.target.value)}
                      className="w-12 bg-[#181826] border border-[#2d2d3f] rounded-xl text-center py-1 text-sm text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* Rarity & XP */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-2">
                    Seltenheit (Rarity)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['bronze', 'silver', 'gold', 'platinum'] as TrophyRarity[]).map((r) => {
                      const cfg = RARITY_CONFIG[r];
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => handleRarityChange(r)}
                          className={`p-2.5 rounded-xl border flex items-center justify-between text-xs font-bold transition-all cursor-pointer ${
                            achRarity === r
                              ? `${cfg.bg} ${cfg.border} text-white shadow`
                              : 'bg-black/30 border-white/10 text-zinc-400 hover:text-white'
                          }`}
                        >
                          <span style={{ color: cfg.color }}>{cfg.label}</span>
                          <span className="text-[10px] text-zinc-400">+{DEFAULT_XP_BY_RARITY[r]} XP</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-1.5 flex items-center justify-between">
                      <span>Gamer XP Belohnung</span>
                      <span className="text-[10px] text-zinc-400">Punkte für Spieler-Rang</span>
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={1000}
                      step={10}
                      value={achXp}
                      onChange={(e) => setAchXp(Number(e.target.value))}
                      className="w-full bg-[#181826] border border-[#2d2d3f] rounded-xl px-4 py-2 text-sm text-amber-300 font-bold focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/10">
                    <div>
                      <span className="text-xs font-bold text-white block">Geheimer Erfolg?</span>
                      <span className="text-[10px] text-zinc-400">
                        Wird bis zur Freischaltung als "???" maskiert
                      </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={achIsSecret}
                        onChange={(e) => setAchIsSecret(e.target.checked)}
                        className="rounded accent-amber-400 w-4 h-4 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowAddAchievement(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  disabled={savingAchievement}
                  onClick={handleCreateAchievement}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-400/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{savingAchievement ? 'Wird gespeichert...' : 'Erfolg erstellen'}</span>
                </button>
              </div>
            </div>
          )}

          {/* List of Custom Achievements */}
          <div className="space-y-3">
            {customAchievements.length === 0 ? (
              <div className="text-center py-10 bg-black/20 rounded-2xl border border-white/5 text-zinc-400 text-xs space-y-2">
                <Trophy className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="font-semibold text-zinc-300">Noch keine eigenen Erfolge für dieses Spiel angelegt.</p>
                <p className="text-[11px] text-zinc-500 max-w-sm mx-auto">
                  Belohne deine Spieler für das Meistern schwieriger Level, das Finden von Geheimnissen oder das Erreichen hoher Punktzahlen!
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddAchievement(true)}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs border border-white/10 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Ersten Erfolg erstellen</span>
                </button>
              </div>
            ) : (
              customAchievements.map((ach) => {
                const rarity = RARITY_CONFIG[ach.rarity];
                const isCopied = copiedCodeKey === ach.id;

                return (
                  <div
                    key={ach.id}
                    className={`rounded-2xl border p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#141422] ${rarity.border}`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        style={{ borderColor: rarity.color }}
                        className={`w-12 h-12 rounded-xl border flex items-center justify-center text-2xl shrink-0 select-none ${rarity.bg}`}
                      >
                        {ach.icon}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-black text-sm text-white truncate">{ach.title}</h4>
                          <span
                            style={{ color: rarity.color }}
                            className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full border border-white/10 bg-black/40"
                          >
                            {rarity.label}
                          </span>
                          <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20">
                            +{ach.xp} XP
                          </span>
                          {ach.isSecret && (
                            <span className="text-[9px] font-bold text-purple-300 bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 rounded-full">
                              Geheim
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-zinc-400 mt-1 line-clamp-1">{ach.description}</p>

                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-[10px] text-zinc-500 font-mono">Key:</span>
                          <code className="text-[10px] font-mono text-amber-300 bg-black/40 px-2 py-0.5 rounded border border-white/10">
                            {ach.id}
                          </code>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {/* Test Unlock */}
                      <button
                        type="button"
                        onClick={() => handleTestUnlock(ach.id)}
                        className="px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm hover:scale-105"
                        title="Simuliert die Freischaltung im Browser mit Sound & Toast"
                      >
                        <Play className="w-3 h-3" />
                        <span>Testen</span>
                      </button>

                      {/* Copy JS postMessage code */}
                      <button
                        type="button"
                        onClick={() => handleCopyCode(ach.id)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                          isCopied
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                            : 'bg-white/5 hover:bg-white/10 border-white/10 text-zinc-300'
                        }`}
                        title="Kopiert das JavaScript postMessage Code-Snippet für dein Spiel"
                      >
                        {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{isCopied ? 'Kopiert!' : 'Code'}</span>
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => handleDeleteAchievement(ach.id, ach.title)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                        title="Erfolg löschen"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Developer Integration Code Box */}
          <div className="rounded-2xl bg-black/40 border border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-300 flex items-center gap-2">
                <Code className="w-4 h-4 text-[#fa5c5c]" />
                <span>Wie schaltet dein Spiel Erfolge frei?</span>
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">HTML5 / WebGL / Godot / Unity</span>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Wenn dein Web-Spiel im mich.io Browser-Player läuft, kann dein Spiel ganz einfach per JavaScript einen Erfolg auslösen:
            </p>

            <div className="relative bg-[#0d0d16] rounded-xl border border-white/10 p-3.5 font-mono text-xs text-zinc-300 overflow-x-auto">
              <pre className="text-amber-300">
{`window.parent.postMessage({
  type: 'UNLOCK_ACHIEVEMENT',
  achievementId: '${customAchievements[0]?.id || 'dein-erfolgs-key'}'
}, '*');`}
              </pre>
              <button
                type="button"
                onClick={() =>
                  handleCopyCode(customAchievements[0]?.id || 'dein-erfolgs-key')
                }
                className="absolute top-3 right-3 text-[10px] font-bold bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded-lg border border-white/15 transition-all flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Kopieren</span>
              </button>
            </div>

            <p className="text-[11px] text-zinc-500">
              💡 <strong>Tipp:</strong> Funktioniert sofort mit Unity WebGL (<code className="text-zinc-400">Application.ExternalEval</code>), Godot Web (<code className="text-zinc-400">JavaScriptBridge.eval</code>), Construct 3, Phaser oder nativem JavaScript!
            </p>
          </div>
        </div>

        {/* SECTION 7B: DLCs, Season-Pässe & Zusatzpakete */}
        <div id="sec-dlcs" className="scroll-mt-36 bg-[#181826] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <span>🎟️</span>
                <span>DLCs, Season-Pässe & Zusatzpakete</span>
                {dlcs.length > 0 && (
                  <span className="text-[11px] font-black bg-amber-400/15 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
                    {dlcs.length} aktiv
                  </span>
                )}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Biete Erweiterungen, Season-Pässe, Soundtracks oder Skin-Pakete für 🪙 MichCoins direkt auf deiner Spieleseite an.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddDlc((prev) => !prev)}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs flex items-center gap-1.5 shadow cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddDlc ? 'Schließen' : '+ DLC / Pass erstellen'}</span>
            </button>
          </div>

          {showAddDlc && (
            <div className="bg-black/35 border border-amber-400/25 rounded-2xl p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Titel *
                  </label>
                  <input
                    type="text"
                    value={dlcTitle}
                    onChange={(e) => setDlcTitle(e.target.value)}
                    placeholder="z. B. Winter-DLC: Eis-Fabrik oder Season Pass 1"
                    className="w-full bg-[#141422] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Typ
                  </label>
                  <select
                    value={dlcType}
                    onChange={(e) => setDlcType(e.target.value as DlcType)}
                    className="w-full bg-[#141422] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="dlc">DLC-Erweiterung</option>
                    <option value="season_pass">Season-Pass</option>
                    <option value="soundtrack">Soundtrack</option>
                    <option value="cosmetic_pack">Skin-Paket</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Icon
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {['🎟️', '📦', '🎵', '✨', '⚔️', '👑'].map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setDlcIcon(ic)}
                        className={`w-9 h-9 rounded-lg border text-base cursor-pointer ${
                          dlcIcon === ic
                            ? 'bg-amber-400/20 border-amber-400'
                            : 'bg-[#141422] border-white/10'
                        }`}
                      >
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Preis (🪙 MichCoins)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={dlcPriceCoins}
                    onChange={(e) => setDlcPriceCoins(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-[#141422] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Bonus-Download URL (optional)
                  </label>
                  <input
                    type="url"
                    value={dlcDownloadUrl}
                    onChange={(e) => setDlcDownloadUrl(e.target.value)}
                    placeholder="https://... (z. B. Soundtrack ZIP)"
                    className="w-full bg-[#141422] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Banner-Bild URL (optional)
                  </label>
                  <input
                    type="url"
                    value={dlcBannerUrl}
                    onChange={(e) => setDlcBannerUrl(e.target.value)}
                    placeholder="https://.../dlc-banner.png"
                    className="w-full bg-[#141422] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Release-Datum (optional)
                  </label>
                  <input
                    type="date"
                    value={dlcReleaseDate}
                    onChange={(e) => setDlcReleaseDate(e.target.value)}
                    className="w-full bg-[#141422] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Status
                  </label>
                  <select
                    value={dlcStatus}
                    onChange={(e) => setDlcStatus(e.target.value as DlcStatus)}
                    className="w-full bg-[#141422] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="live">✓ Live (sofort kaufbar)</option>
                    <option value="coming_soon">⏳ Bald verfügbar</option>
                    <option value="beta">🧪 Beta-Zugang</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Beschreibung
                </label>
                <textarea
                  rows={2}
                  value={dlcDesc}
                  onChange={(e) => setDlcDesc(e.target.value)}
                  placeholder="Was schaltet dieses Paket frei?"
                  className="w-full bg-[#141422] border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Live Preview Card */}
              <div className="rounded-2xl bg-black/50 border-2 border-amber-400/35 overflow-hidden">
                {dlcBannerUrl.trim() && (
                  <img
                    src={dlcBannerUrl.trim()}
                    alt="DLC Banner Vorschau"
                    className="w-full h-28 object-cover border-b border-white/10"
                  />
                )}
                <div className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg">{dlcIcon}</span>
                      <span className="text-sm font-black text-white truncate">
                        {dlcTitle.trim() || 'Live-Vorschau deines DLCs'}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${DLC_STATUS_LABELS[dlcStatus].colorClass}`}
                      >
                        {DLC_STATUS_LABELS[dlcStatus].label}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                      {dlcDesc.trim() || 'Beschreibung erscheint hier...'}
                      {dlcReleaseDate ? ` · Release: ${dlcReleaseDate}` : ''}
                    </div>
                  </div>
                  <span className="text-xs font-black text-amber-300 shrink-0">
                    {dlcPriceCoins} 🪙
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    if (!game || !dlcTitle.trim()) return;
                    setSavingDlc(true);
                    try {
                      const created = await createGameDlc(supabase, {
                        game_id: game.id,
                        title: dlcTitle.trim(),
                        description: dlcDesc.trim(),
                        type: dlcType,
                        icon: dlcIcon,
                        price_coins: dlcPriceCoins,
                        download_url: dlcDownloadUrl.trim() || null,
                        banner_url: dlcBannerUrl.trim() || null,
                        release_date: dlcReleaseDate || null,
                        status: dlcStatus,
                      });
                      setDlcs((prev) => [created, ...prev]);
                      setDlcTitle('');
                      setDlcDesc('');
                      setDlcDownloadUrl('');
                      setDlcBannerUrl('');
                      setDlcReleaseDate('');
                      setDlcStatus('live');
                      setShowAddDlc(false);
                    } finally {
                      setSavingDlc(false);
                    }
                  }}
                  disabled={savingDlc || !dlcTitle.trim()}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  {savingDlc ? 'Speichere...' : 'DLC / Pass veröffentlichen'}
                </button>
              </div>
            </div>
          )}

          {dlcs.length === 0 ? (
            <div className="text-center py-6 bg-black/20 rounded-2xl border border-white/5 text-xs text-zinc-400">
              Noch keine DLCs oder Season-Pässe angelegt.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {dlcs.map((d) => {
                const badge = DLC_TYPE_LABELS[d.type] || DLC_TYPE_LABELS.dlc;
                const statusBadge = DLC_STATUS_LABELS[d.status || 'live'];
                return (
                  <div
                    key={d.id}
                    className="rounded-2xl bg-black/30 border border-white/10 overflow-hidden flex flex-col justify-between"
                  >
                    {d.banner_url && (
                      <img
                        src={d.banner_url}
                        alt={d.title}
                        className="w-full h-24 object-cover border-b border-white/10"
                      />
                    )}
                    <div className="p-4 flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-lg">{d.icon}</span>
                          <span className="font-bold text-sm text-white truncate">{d.title}</span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${badge.colorClass}`}>
                            {badge.label}
                          </span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${statusBadge.colorClass}`}>
                            {statusBadge.label}
                          </span>
                        </div>
                        {d.release_date && (
                          <div className="text-[10px] font-bold text-sky-300">
                            📅 Release: {d.release_date}
                          </div>
                        )}
                        {d.description && (
                          <p className="text-xs text-zinc-400 line-clamp-2">{d.description}</p>
                        )}
                        <div className="text-xs font-black text-amber-300 pt-1">
                          {d.price_coins} 🪙 MichCoins
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <button
                            type="button"
                            onClick={() => navigator.clipboard?.writeText(d.id)}
                            className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-400 hover:text-white bg-white/5 px-2 py-0.5 rounded-md cursor-pointer"
                            title="DLC-ID kopieren"
                          >
                            <Copy className="w-3 h-3" />
                            <span>ID: {d.id}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigator.clipboard?.writeText(
                                `if (window.MichSDK?.hasDlc('${d.id}')) { /* ${d.title} aktiv! */ }`
                              )
                            }
                            className="inline-flex items-center gap-1 text-[10px] font-mono text-sky-300 hover:text-white bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 rounded-md cursor-pointer"
                            title="1-Zeilen MichSDK-Check kopieren"
                          >
                            <Code className="w-3 h-3" />
                            <span>JS-Check</span>
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!game) return;
                          await removeGameDlc(supabase, game.id, d.id);
                          setDlcs((prev) => prev.filter((item) => item.id !== d.id));
                        }}
                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl cursor-pointer shrink-0"
                        title="Entfernen"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* JavaScript SDK Snippet (MichSDK) for DLCs, /library Checkbox Sync, PRO & VIP */}
          <div className="rounded-2xl bg-black/45 border border-sky-400/25 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-black text-sky-300">
                <Code className="w-4 h-4" />
                <span>⚡ MichSDK 1-Zeilen-Snippet (inkl. /library-Checkbox-Sync)</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const sampleId = dlcs[0]?.id || 'DEINE_DLC_ID';
                  const snippet = `<script>\nwindow.MichSDK = (() => {\n  let state = { ownedDlcIds: [], enabledDlcIds: [], disabledDlcIds: [], isPro: false, isStudioVip: false, hasFullVersion: true, coins: 0 };\n  const cbs = [];\n  window.addEventListener('message', (e) => {\n    if (e.data?.type === 'MICH_OWNERSHIP_STATUS') {\n      state = { ...state, ...e.data };\n      cbs.forEach((fn) => fn(state));\n    }\n  });\n  const api = {\n    hasDlc: (id) => state.enabledDlcIds.includes(id),\n    isOwned: (id) => state.ownedDlcIds.includes(id),\n    isDisabled: (id) => state.disabledDlcIds.includes(id),\n    ready: (fn) => { cbs.push(fn); api.requestCheck(); },\n    requestCheck: () => window.parent.postMessage({ type: 'MICH_CHECK_DLCS' }, '*'),\n  };\n  return api;\n})();\n\n// Nutzung (1 Zeile! Respektiert Kauf UND /library An/Aus-Checkbox):\nMichSDK.ready((s) => {\n  if (MichSDK.hasDlc('${sampleId}')) console.log('DLC aktiv!');\n  console.log('PRO:', s.isPro, 'VIP:', s.isStudioVip, 'Coins:', s.coins);\n});\n</script>`;
                  navigator.clipboard?.writeText(snippet);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 text-[11px] font-bold cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>MichSDK kopieren</span>
              </button>
            </div>
            <p className="text-[11px] text-zinc-400">
              <strong className="text-sky-300">MichSDK.hasDlc(id)</strong> ist nur dann <code className="text-emerald-300">true</code>, wenn das DLC gekauft <strong>und</strong> in <code className="text-white">/library</code> angehakt ist!
            </p>
            <pre className="bg-[#080b14] border border-white/10 rounded-xl p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">{`MichSDK.ready((s) => {
  if (MichSDK.hasDlc('${dlcs[0]?.id || 'DEINE_DLC_ID'}')) {
    // ✅ Gekauft UND in /library aktiviert!
  }
  if (MichSDK.isDisabled('${dlcs[0]?.id || 'DEINE_DLC_ID'}')) {
    // ⏸️ Gekauft, aber in /library ausgeschaltet
  }
  console.log('PRO:', s.isPro, 'VIP:', s.isStudioVip, 'Coins:', s.coins);
});`}</pre>
          </div>
        </div>

        {/* In-Game-Währung für MichCoins anbieten */}
        <GameCurrencyEditor supabase={supabase} gameId={game.id} />

        {/* Steam-Style Patch-Notes-Timeline & UPDATE-Ping */}
        <GamePatchNotesEditor supabase={supabase} gameId={game.id} />
            </div>

            {/* Dev-Coupons (inside SHOP & RELEASE tab) */}
            <div className={activeTab === 'pricing' ? 'space-y-6' : 'hidden'}>
        {/* SECTION 7B: Dev-Coupons & Rabattcodes */}
        <div className="bg-[#181826] border border-emerald-400/25 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Tag className="w-5 h-5 text-emerald-400" />
                <span>🎟️ Dev-Coupons &amp; Rabattcodes</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Erstelle eigene Gutscheincodes (z. B. WINTER50 oder FREEVIP) für dein Spiel &amp; DLCs. Bei 100 % Rabatt wird das Spiel gratis freigeschaltet!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-black/30 border border-white/10 rounded-2xl p-4">
            <div className="sm:col-span-4 space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Code
              </label>
              <input
                type="text"
                value={newCouponCode}
                onChange={(e) => {
                  setNewCouponCode(e.target.value.toUpperCase());
                  setCouponError(null);
                }}
                placeholder="z. B. WINTER50"
                className="w-full bg-[#12121d] border border-white/15 rounded-xl px-3 py-2 text-xs font-black tracking-wider text-white uppercase focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Rabatt (%)
              </label>
              <select
                value={newCouponDiscount}
                onChange={(e) => setNewCouponDiscount(Number(e.target.value))}
                className="w-full bg-[#12121d] border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
              >
                <option value={25}>-25 % Rabatt</option>
                <option value={50}>-50 % Rabatt</option>
                <option value={75}>-75 % Rabatt</option>
                <option value={100}>100 % (Gratis!)</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Max. Einlösungen
              </label>
              <input
                type="number"
                min={0}
                max={9999}
                value={newCouponMaxUses}
                onChange={(e) => setNewCouponMaxUses(Math.max(0, Number(e.target.value) || 0))}
                title="0 = Unbegrenzt"
                className="w-full bg-[#12121d] border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="sm:col-span-3 flex items-end">
              <button
                type="button"
                onClick={() => {
                  if (!game) return;
                  const res = createGameCoupon(game.id, newCouponCode, newCouponDiscount, newCouponMaxUses);
                  if (!res.success) {
                    setCouponError(res.error || 'Coupon konnte nicht erstellt werden.');
                    return;
                  }
                  setDevCoupons(getGameCoupons(game.id));
                  setNewCouponCode('');
                  setCouponError(null);
                }}
                className="w-full py-2 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Code erstellen</span>
              </button>
            </div>
          </div>

          {couponError && (
            <div className="text-xs font-bold text-red-300 bg-red-500/15 border border-red-400/30 px-3 py-2 rounded-xl">
              {couponError}
            </div>
          )}

          {devCoupons.length === 0 ? (
            <div className="text-center py-5 bg-black/20 rounded-2xl border border-white/5 text-xs text-zinc-400">
              Noch keine Dev-Coupons erstellt.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {devCoupons.map((cpn) => (
                <div
                  key={cpn.id}
                  className="rounded-2xl bg-black/30 border border-emerald-400/25 p-4 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-black text-sm text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 rounded-lg">
                        {cpn.code}
                      </span>
                      <span className="text-xs font-black text-white">
                        {cpn.discountPercent >= 100 ? '🎁 100 % GRATIS' : `-${cpn.discountPercent} %`}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Eingelöst: {cpn.usedCount} / {cpn.maxUses > 0 ? cpn.maxUses : '∞'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(cpn.code);
                        setCopiedCouponId(cpn.id);
                        setTimeout(() => setCopiedCouponId(null), 1500);
                      }}
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
                      title="Code kopieren"
                    >
                      {copiedCouponId === cpn.id ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!game) return;
                        deleteGameCoupon(game.id, cpn.id);
                        setDevCoupons(getGameCoupons(game.id));
                      }}
                      className="p-2 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                      title="Coupon löschen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
            </div>

            {/* Analytics & Gallery (inside WARTUNG & STATS tab) */}
            <div className={activeTab === 'ops' ? 'space-y-6' : 'hidden'}>
        {/* SECTION 8: PREMIUM FEATURE 1 - Pro Creator Analytics */}
        <div id="sec-analytics" className="scroll-mt-36 relative bg-[#181826] border border-amber-400/25 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-amber-400" />
                <span>Pro Creator Analytics</span>
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  PRO
                </span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Echtzeit-Statistiken zu Spielstarts, Spielzeit und 7-Tage-Aktivität.
              </p>
            </div>
          </div>

          {isPremium ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-black/35 border border-white/10 rounded-2xl p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">
                    Spielstarts (Run Game)
                  </span>
                  <span className="text-3xl font-black text-white mt-1 block">
                    {analyticsData.plays}
                  </span>
                </div>
                <div className="bg-black/35 border border-white/10 rounded-2xl p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">
                    Gesamte Spielzeit
                  </span>
                  <span className="text-3xl font-black text-amber-300 mt-1 block">
                    {Math.floor(analyticsData.totalSeconds / 60)}m {analyticsData.totalSeconds % 60}s
                  </span>
                </div>
                <div className="bg-black/35 border border-white/10 rounded-2xl p-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">
                    Ø Spielzeit / Session
                  </span>
                  <span className="text-3xl font-black text-emerald-400 mt-1 block">
                    {analyticsData.plays > 0
                      ? `${Math.round(analyticsData.totalSeconds / analyticsData.plays)}s`
                      : '0s'}
                  </span>
                </div>
              </div>

              {/* 7-Day Activity Bar Chart */}
              <div className="bg-black/30 border border-white/10 rounded-2xl p-5 space-y-3">
                <span className="text-xs font-bold text-zinc-300 block">
                  7-Tage Aktivitäts-Verlauf (Spielstarts)
                </span>
                <div className="flex items-end gap-2 h-24 pt-2">
                  {(analyticsData.dailyPlays || [0, 0, 0, 0, 0, 0, 0]).map((val, idx) => {
                    const maxVal = Math.max(1, ...analyticsData.dailyPlays);
                    const pct = Math.max(8, Math.round((val / maxVal) * 100));
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[10px] font-bold text-zinc-400">{val}</span>
                        <div
                          style={{ height: `${pct}%`, backgroundColor: accentColor }}
                          className="w-full rounded-t-lg opacity-85 transition-all"
                        />
                        <span className="text-[9px] text-zinc-500">
                          {idx === 6 ? 'Heute' : `T-${6 - idx}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="relative rounded-2xl border border-amber-400/30 bg-black/50 p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-400 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-black text-white">
                  Pro Creator Analytics ist eine exklusive Premium-Funktion
                </h4>
                <p className="text-xs text-zinc-400 max-w-md mx-auto mt-1 leading-relaxed">
                  Schalte mich.io PRO für <strong className="text-amber-300">11,99 € / Monat</strong> frei, um detaillierte Spielstarts, Spielzeiten und Diagramme zu sehen.
                </p>
              </div>
              <Link
                href="/premium"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black text-xs shadow-lg hover:scale-105 transition-transform"
              >
                <Crown className="w-4 h-4" />
                <span>Jetzt Premium freischalten (11,99 € / Mo)</span>
              </Link>
            </div>
          )}
        </div>

        {/* SECTION 9: PREMIUM FEATURE 2 - Trailer & Screenshot Gallery */}
        <div className="relative bg-[#181826] border border-amber-400/25 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Film className="w-5 h-5 text-purple-400" />
                <span>YouTube-Trailer & Screenshot-Galerie</span>
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  PRO
                </span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Bette einen Video-Trailer und HD-Screenshots direkt auf deiner Spieleseite ein.
              </p>
            </div>
          </div>

          {isPremium ? (
            <div className="space-y-4">
              {mediaSavedMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{mediaSavedMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-1.5">
                  YouTube-Trailer URL (optional)
                </label>
                <input
                  type="url"
                  value={trailerUrl}
                  onChange={(e) => setTrailerUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-1.5">
                  Screenshot Bild-URLs (eine URL pro Zeile, max. 4)
                </label>
                <textarea
                  rows={4}
                  value={screenshotsInput}
                  onChange={(e) => setScreenshotsInput(e.target.value)}
                  placeholder={"https://example.com/screenshot1.png\nhttps://example.com/screenshot2.png"}
                  className="w-full bg-[#11111a] border border-[#2d2d3f] rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:border-amber-400 resize-y"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const shots = screenshotsInput
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .slice(0, 4);
                    saveGameMediaShowcase(game.id, {
                      trailerUrl: trailerUrl.trim(),
                      screenshots: shots,
                    });
                    setMediaSavedMsg('Trailer & Screenshots wurden gespeichert!');
                    setTimeout(() => setMediaSavedMsg(null), 3500);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Trailer & Screenshots speichern</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="relative rounded-2xl border border-amber-400/30 bg-black/50 p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-400/30 text-purple-300 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-black text-white">
                  Trailer & Screenshot-Galerie ist eine exklusive Premium-Funktion
                </h4>
                <p className="text-xs text-zinc-400 max-w-md mx-auto mt-1 leading-relaxed">
                  Mit mich.io PRO (<strong className="text-amber-300">11,99 € / Monat</strong>) kannst du YouTube-Trailer und klickbare Screenshot-Galerien auf deiner Spieleseite anzeigen.
                </p>
              </div>
              <Link
                href="/premium"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black text-xs shadow-lg hover:scale-105 transition-transform"
              >
                <Crown className="w-4 h-4" />
                <span>Jetzt Premium freischalten (11,99 € / Mo)</span>
              </Link>
            </div>
          )}
        </div>

        {/* DANGER ZONE: Delete Game */}
        <div className="pt-4 border-t-2 border-red-500/25">
          <div className="bg-red-500/5 border-2 border-red-500/30 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-[4px_4px_0_rgba(0,0,0,0.35)]">
            <div>
              <h4 className="text-sm font-black uppercase tracking-wider text-red-400">Gefahrenzone: Spiel löschen</h4>
              <p className="text-xs text-zinc-400 mt-0.5">
                Löscht dieses Spiel und alle zugehörigen Dateien unwiderruflich aus der Datenbank.
              </p>
            </div>

            <button
              type="button"
              onClick={handleDeleteGame}
              className="px-4 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border-2 border-red-500/50 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
            >
              Spiel endgültig löschen
            </button>
          </div>
        </div>
            </div>

            {/* Sticky Bottom Studio Save Bar */}
            <div className="sticky bottom-4 z-30 rounded-2xl bg-[#131320]/95 backdrop-blur-md border-2 border-white/20 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[6px_6px_0_rgba(0,0,0,0.55)]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-lg">
                  {studioTabs.find((t) => t.id === activeTab)?.emoji}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black uppercase tracking-wider text-white truncate">
                    {studioTabs.find((t) => t.id === activeTab)?.label}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    Änderungen gelten für das gesamte Spiel.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Link
                  href={`/games/${game.slug}`}
                  className="px-3.5 py-2 rounded-xl border-2 border-white/15 bg-white/[0.04] hover:bg-white/10 text-xs font-bold text-zinc-300 hover:text-white transition-colors"
                >
                  Abbrechen
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ backgroundColor: accentColor }}
                  className="px-5 py-2.5 rounded-xl text-white font-black uppercase tracking-wider text-xs flex items-center gap-2 border-2 border-black shadow-[3px_3px_0_#000] hover:translate-x-[-1px] hover:translate-y-[-1px] active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Speichert...' : 'Alle Änderungen speichern'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
