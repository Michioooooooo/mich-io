'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { FREE_GAME_SLOT_LIMIT } from '@/lib/realMoneyItems';
import { getExtraGameSlots, addExtraGameSlots } from '@/lib/coinsStore';
import { isPremiumUser } from '@/lib/premiumStore';
import { saveGameDiscount } from '@/lib/discountStore';
import { saveGameReleaseAt, toDatetimeLocalValue } from '@/lib/releaseScheduleStore';
import { setDemoFileOverride } from '@/lib/demoUpgradeStore';
import { LIVE_PLAYERS_JS_SNIPPET } from '@/lib/publicAnalyticsStore';
import {
  detectExternalFileHoster,
  getItchIoInfo,
  normalizeExternalBuildUrl,
  uploadBuildFileSmart,
} from '@/lib/buildUrlHelper';
import {
  acceptPlatformRules,
  evaluateGameAgainstRules,
  hasAcceptedPlatformRules,
} from '@/lib/rulesEngine';
import { Game } from '@/types/database';
import {
  UploadCloud,
  FileArchive,
  Image as ImageIcon,
  Palette,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Monitor,
  Apple,
  Terminal,
  Globe,
  Crown,
  CreditCard,
  Lock,
  Loader2,
  Gamepad2,
  Settings,
  ExternalLink,
  Edit3,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Layers,
} from 'lucide-react';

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

type StudioView = 'upload' | 'games';
type WizardStep = 1 | 2 | 3 | 4 | 5;

export default function UploadGamePage() {
  const router = useRouter();
  const supabase = createClient();

  const [user, setUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [studioView, setStudioView] = useState<StudioView>('upload');
  const [activeStep, setActiveStep] = useState<WizardStep>(1);
  const [showAllSteps, setShowAllSteps] = useState(false);

  // My Games
  const [myGames, setMyGames] = useState<Game[]>([]);

  // Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('Action');
  const [tagsInput, setTagsInput] = useState('2D, Indie, Pixel Art');
  const [pricingType, setPricingType] = useState<'free' | 'pwyw' | 'paid'>('free');
  const [minPrice, setMinPrice] = useState('0');
  const [suggestedPrice, setSuggestedPrice] = useState('5.00');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [scheduledReleaseAt, setScheduledReleaseAt] = useState<string>('');

  // Custom Theme Colors
  const [bgColor, setBgColor] = useState('#0f172a');
  const [textColor, setTextColor] = useState('#f8fafc');
  const [accentColor, setAccentColor] = useState('#fa5c5c');

  // Files
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [buildFile, setBuildFile] = useState<File | null>(null);
  const [buildSourceType, setBuildSourceType] = useState<'upload' | 'itch' | 'url'>('upload');
  const [externalBuildUrl, setExternalBuildUrl] = useState('');
  const [externalBuildName, setExternalBuildName] = useState('');
  const [buildPlatform, setBuildPlatform] = useState<'windows' | 'mac' | 'linux' | 'web'>('windows');
  const [buildVersion, setBuildVersion] = useState('1.0.0');
  const [isDemoBuild, setIsDemoBuild] = useState(false);

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [acceptedRules, setAcceptedRules] = useState(false);

  useEffect(() => {
    setAcceptedRules(hasAcceptedPlatformRules());
  }, []);

  // Game Slots & Upload Limit
  const [userGamesCount, setUserGamesCount] = useState(0);
  const [extraSlots, setExtraSlots] = useState(0);
  const [isPro, setIsPro] = useState(false);
  const [buyingSlot, setBuyingSlot] = useState(false);
  const [slotSuccessMsg, setSlotSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsPro(isPremiumUser());
    setExtraSlots(getExtraGameSlots());

    const params = new URLSearchParams(window.location.search);
    const shopPayment = params.get('shop_payment');
    const sessionId = params.get('session_id');
    if (shopPayment === 'success' && sessionId) {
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
            if (res.paid) {
              localStorage.setItem(claimedKey, JSON.stringify([...claimed, sessionId]));
              const newExtra = addExtraGameSlots(1);
              setExtraSlots(newExtra);
              setSlotSuccessMsg('🎮 +1 Game-Slot erfolgreich über Stripe freigeschaltet!');
            }
          })
          .catch(() => {});
      }
      window.history.replaceState({}, '', '/dashboard/upload');
    }

    async function checkUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      if (user) {
        const { data: userGames, count } = await supabase
          .from('games')
          .select('*', { count: 'exact' })
          .eq('creator_id', user.id)
          .order('created_at', { ascending: false });
        setMyGames((userGames || []) as Game[]);
        setUserGamesCount(count || userGames?.length || 0);
      }
      setCheckingAuth(false);
    }
    checkUser();
  }, [supabase]);

  const maxSlots = isPro ? Infinity : FREE_GAME_SLOT_LIMIT + extraSlots;
  const hasReachedLimit = !isPro && userGamesCount >= maxSlots;

  const handleBuyExtraSlot = async () => {
    setBuyingSlot(true);
    setError(null);
    try {
      const res = await fetch('/api/stripe/shop-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: 'real_game_slot', returnPath: '/dashboard/upload' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Stripe Checkout konnte nicht gestartet werden.');
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      setError('Stripe-Checkout ist auf rein statischem Hosting nicht verfügbar.');
    } finally {
      setBuyingSlot(false);
    }
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    const generated = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    setSlug(generated);
  };

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!acceptedRules) {
      setError('Bitte akzeptiere zuerst das mich.io Regelwerk, bevor du ein Spiel veröffentlichst.');
      return;
    }

    const previewViolations = evaluateGameAgainstRules({
      title,
      slug,
      tagline,
      description,
      tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
      pricing_type: pricingType,
      min_price: pricingType === 'free' ? 0 : parseFloat(minPrice) || 0,
      is_published: true,
      files:
        (buildSourceType === 'url' || buildSourceType === 'itch') && externalBuildUrl
          ? [
              {
                id: 'preview',
                game_id: 'preview',
                display_name: externalBuildName || (buildSourceType === 'itch' ? `${title} (itch.io)` : 'Build'),
                file_url: normalizeExternalBuildUrl(externalBuildUrl),
                file_size: 0,
                platform: buildSourceType === 'itch' ? 'web' : buildPlatform,
                is_web_playable: buildSourceType === 'itch' || buildPlatform === 'web',
                version: buildVersion,
                created_at: new Date().toISOString(),
              },
            ]
          : buildFile
          ? [
              {
                id: 'preview',
                game_id: 'preview',
                display_name: buildFile.name,
                file_url: 'https://supabase.local/build',
                file_size: buildFile.size,
                platform: buildPlatform,
                is_web_playable: buildPlatform === 'web',
                version: buildVersion,
                created_at: new Date().toISOString(),
              },
            ]
          : [],
    });
    const criticalViolations = previewViolations.filter((v) => v.severity === 'critical');
    if (criticalViolations.length > 0) {
      setError(
        `Regelwerk-Prüfung fehlgeschlagen [${criticalViolations[0].ruleCode}]: ${criticalViolations[0].message}`
      );
      return;
    }
    acceptPlatformRules();

    if (hasReachedLimit) {
      setError(
        `Du hast dein Limit von ${maxSlots} kostenlosen Spielen erreicht. Kaufe einen Extra-Slot oder werde mich.io PRO!`
      );
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage('Initialisiere Veröffentlichung...');

    try {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single();

      if (!existingProfile) {
        setStatusMessage('Erstelle Creator-Profil...');
        const fallbackUsername =
          user.user_metadata?.username ||
          user.email?.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '') ||
          `dev_${user.id.slice(0, 6)}`;

        await supabase.from('profiles').insert({
          id: user.id,
          username: fallbackUsername,
          display_name: user.user_metadata?.display_name || fallbackUsername,
        });
      }

      let uploadedCoverUrl = null;
      if (coverFile) {
        setStatusMessage('Lade Cover-Bild hoch...');
        const fileExt = coverFile.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}-cover.${fileExt}`;
        const { error: uploadErr } = await supabase.storage
          .from('game-media')
          .upload(fileName, coverFile);

        if (uploadErr) throw uploadErr;

        const { data: urlData } = supabase.storage.from('game-media').getPublicUrl(fileName);
        uploadedCoverUrl = urlData.publicUrl;
      }

      let uploadedBuildUrl = null;
      if (buildSourceType === 'url' || buildSourceType === 'itch') {
        if (externalBuildUrl) uploadedBuildUrl = normalizeExternalBuildUrl(externalBuildUrl);
      } else if (buildFile) {
        uploadedBuildUrl = await uploadBuildFileSmart(
          supabase,
          'game-builds',
          `${user.id}/${slug}`,
          buildFile,
          (msg) => setStatusMessage(msg)
        );
      }

      setStatusMessage('Speichere Spieldaten...');
      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      const { data: gameData, error: gameErr } = await supabase
        .from('games')
        .insert({
          creator_id: user.id,
          title,
          slug,
          tagline,
          description,
          genre,
          tags: parsedTags,
          cover_url: uploadedCoverUrl,
          pricing_type: pricingType,
          min_price: pricingType === 'free' ? 0 : parseFloat(minPrice) || 0,
          suggested_price: pricingType === 'free' ? 0 : parseFloat(suggestedPrice) || 5.0,
          theme_bg_color: bgColor,
          theme_text_color: textColor,
          theme_accent_color: accentColor,
          is_published: true,
        })
        .select()
        .single();

      if (gameErr) throw gameErr;

      if (gameData && pricingType === 'paid' && discountPercent > 0) {
        saveGameDiscount(gameData.id, discountPercent);
      }
      if (gameData && scheduledReleaseAt) {
        saveGameReleaseAt(gameData.id, new Date(scheduledReleaseAt).toISOString());
      }

      if (uploadedBuildUrl && gameData) {
        setStatusMessage('Registriere Build-Datei...');
        const isItchLink = buildSourceType === 'itch' || getItchIoInfo(uploadedBuildUrl).isItch;
        const displayNameToSave =
          buildSourceType === 'itch'
            ? externalBuildName.trim() || `${title} (itch.io)`
            : buildSourceType === 'url'
            ? externalBuildName || `${title} Package`
            : buildFile?.name || `${title} Build`;
        const sizeToSave = buildSourceType === 'upload' ? buildFile?.size || 0 : 0;
        const finalDisplayName =
          isDemoBuild && !/^\[DEMO\]/i.test(displayNameToSave)
            ? `[DEMO] ${displayNameToSave}`
            : displayNameToSave;

        const hoster =
          buildSourceType === 'url' && !isItchLink
            ? detectExternalFileHoster(uploadedBuildUrl)
            : null;
        const baseFilePayload = {
          game_id: gameData.id,
          display_name: finalDisplayName,
          file_url: uploadedBuildUrl,
          file_size: sizeToSave,
          platform: isItchLink ? 'web' : buildPlatform,
          is_web_playable: isItchLink ? true : hoster ? false : buildPlatform === 'web',
          version: buildVersion,
        };

        let { data: insertedFile, error: fileRecordErr } = await supabase
          .from('game_files')
          .insert({ ...baseFilePayload, is_demo: isDemoBuild })
          .select('id')
          .single();

        if (fileRecordErr && /is_demo/i.test(fileRecordErr.message || '')) {
          const fallbackRes = await supabase
            .from('game_files')
            .insert(baseFilePayload)
            .select('id')
            .single();
          insertedFile = fallbackRes.data;
          fileRecordErr = fallbackRes.error;
        }

        if (fileRecordErr) throw fileRecordErr;
        if (insertedFile?.id && isDemoBuild) {
          setDemoFileOverride(gameData.id, insertedFile.id, true);
        }
      }

      setStatusMessage('Fertig! Leite zur Spieleseite weiter...');
      router.push(`/games/${slug}`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Spiel konnte nicht veröffentlicht werden.');
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-zinc-400">
        Prüfe Creator-Berechtigung...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-[#141422] border border-white/10 rounded-3xl text-center shadow-2xl">
        <UploadCloud className="w-12 h-12 text-[#fa5c5c] mx-auto mb-4" />
        <h2 className="text-xl font-black text-white mb-2">Creator-Login erforderlich</h2>
        <p className="text-sm text-zinc-400 mb-6">
          Melde dich an, um Spiele im Entwickler-Studio hochzuladen und zu verwalten.
        </p>
        <button
          onClick={() => router.push('/auth')}
          className="bg-[#fa5c5c] hover:bg-[#e04848] text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer"
        >
          Zum Login
        </button>
      </div>
    );
  }

  const stepsMeta: { id: WizardStep; label: string; ok: boolean }[] = [
    { id: 1, label: '1. Basis-Infos', ok: Boolean(title && slug) },
    { id: 2, label: '2. Cover-Bild', ok: Boolean(coverPreview) },
    { id: 3, label: '3. Game-Build', ok: Boolean(buildFile || externalBuildUrl) },
    { id: 4, label: '4. Design', ok: true },
    { id: 5, label: '5. Preis & Release', ok: true },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6">
      {/* Top Studio Command Bento */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#211536] via-[#131320] to-[#0f172a] border border-white/12 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fa5c5c]/15 border border-[#fa5c5c]/30 text-[#ff8585] text-[11px] font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>mich.io Creator Studio</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Entwickler-Studio
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl">
              Veröffentliche HTML5-Browsergames, ZIP-Builds & kostenlose Demos oder verwalte deine bestehenden Projekte, DLCs und Updates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/profile"
              className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Profil-Studio</span>
            </Link>
            <Link
              href="/news"
              className="px-3.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/25 text-xs font-bold text-cyan-300"
            >
              📰 News & Slots
            </Link>
          </div>
        </div>

        {/* 3 Studio KPI Cards + Mode Switch */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => setStudioView('upload')}
            className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
              studioView === 'upload'
                ? 'bg-[#fa5c5c]/15 border-[#fa5c5c]/45'
                : 'bg-black/30 border-white/10 hover:bg-white/[0.04]'
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Modus
            </div>
            <div className="text-base font-black text-white mt-0.5 flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-[#fa5c5c]" />
              <span>+ Neues Spiel hochladen</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStudioView('games')}
            className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
              studioView === 'games'
                ? 'bg-sky-500/15 border-sky-400/45'
                : 'bg-black/30 border-white/10 hover:bg-white/[0.04]'
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Meine Projekte
            </div>
            <div className="text-base font-black text-white mt-0.5 flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-sky-400" />
              <span>{myGames.length} {myGames.length === 1 ? 'Spiel' : 'Spiele'} verwalten</span>
            </div>
          </button>

          <div className="rounded-2xl p-4 border border-white/10 bg-black/30 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Game-Slots
              </div>
              <div className="text-base font-black text-amber-300 mt-0.5">
                {isPro ? '∞ PRO Unbegrenzt' : `${userGamesCount} / ${maxSlots} genutzt`}
              </div>
            </div>
            {!isPro && (
              <Link
                href="/premium"
                className="px-3 py-1.5 rounded-xl bg-amber-400 text-black text-xs font-black shrink-0"
              >
                PRO
              </Link>
            )}
          </div>
        </div>
      </div>

      {slotSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{slotSuccessMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && loading && (
        <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm flex items-center gap-2 animate-pulse">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* VIEW 2: MY GAMES MANAGEMENT */}
      {studioView === 'games' ? (
        <div className="rounded-3xl bg-[#141422]/90 border border-white/10 p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400" />
              <span>Meine veröffentlichten Spiele ({myGames.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => setStudioView('upload')}
              className="px-4 py-2 rounded-xl bg-[#fa5c5c] hover:bg-[#e04848] text-white text-xs font-black cursor-pointer"
            >
              + Neues Spiel
            </button>
          </div>

          {myGames.length === 0 ? (
            <div className="text-center py-14 space-y-3 bg-black/25 rounded-2xl border border-white/5">
              <Gamepad2 className="w-12 h-12 mx-auto text-zinc-600" />
              <h3 className="text-base font-bold text-white">Noch keine Spiele hochgeladen</h3>
              <p className="text-xs text-zinc-400">
                Starte jetzt dein erstes Projekt im Upload-Studio!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {myGames.map((g) => (
                <div
                  key={g.id}
                  className="rounded-2xl bg-[#0e0e18] border border-white/10 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] bg-[#181826] relative">
                      {g.cover_url ? (
                        <img
                          src={g.cover_url}
                          alt={g.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                          <Gamepad2 className="w-10 h-10" />
                        </div>
                      )}
                      <span className="absolute top-2 left-2 text-[10px] font-black uppercase px-2 py-0.5 rounded bg-black/75 text-white border border-white/10">
                        {g.genre}
                      </span>
                    </div>
                    <div className="p-4 space-y-1">
                      <h3 className="font-black text-base text-white truncate">{g.title}</h3>
                      <p className="text-xs text-zinc-400 line-clamp-2">
                        {g.tagline || 'Keine Kurzbeschreibung'}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 pt-0 flex items-center gap-2">
                    <Link
                      href={`/dashboard/edit/${g.id}`}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#fa5c5c] hover:bg-[#e04848] text-white text-xs font-black flex items-center justify-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Bearbeiten & DLCs</span>
                    </Link>
                    <Link
                      href={`/games/${g.slug}`}
                      className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/15 border border-white/10 text-zinc-200"
                      title="Spieleseite öffnen"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* VIEW 1: INTERACTIVE UPLOAD WIZARD + LIVE SIDEBAR */
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Columns: Step Navigation + Active Step(s) */}
          <div className="lg:col-span-8 space-y-5">
            {/* Step Switcher Bar */}
            <div className="bg-[#141422]/90 border border-white/10 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {stepsMeta.map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => {
                      setShowAllSteps(false);
                      setActiveStep(step.id);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      !showAllSteps && activeStep === step.id
                        ? 'bg-[#fa5c5c] text-white shadow'
                        : step.ok
                        ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-400/25'
                        : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>{step.label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAllSteps((p) => !p)}
                className="text-[11px] font-bold text-zinc-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 cursor-pointer"
              >
                {showAllSteps ? 'Schritt-Ansicht' : 'Alle anzeigen'}
              </button>
            </div>

            {/* STEP 1: Project Information */}
            {(showAllSteps || activeStep === 1) && (
              <div className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
                <h2 className="text-lg font-black text-white">1. Projekt-Informationen</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Spieltitel *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="z. B. Pixel Dungeon Quest"
                      className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                      URL Slug *
                    </label>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="pixel-dungeon-quest"
                      className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-300 focus:outline-none focus:border-[#fa5c5c]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Kurzbeschreibung (Tagline)
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Ein kurzer Satz für die Startseiten-Kachel"
                    className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Genre
                    </label>
                    <select
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                    >
                      {GENRES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Tags (Kommagetrennt)
                    </label>
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="2D, Indie, Retro"
                      className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Ausführliche Beschreibung
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Erkläre Steuerung, Story und Besonderheiten deines Spiels..."
                    className="w-full bg-[#0e0e18] border border-white/10 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                  />
                </div>
              </div>
            )}

            {/* STEP 2: Cover Image */}
            {(showAllSteps || activeStep === 2) && (
              <div className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-[#fa5c5c]" />
                  <span>2. Cover-Bild</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Lade ein Titelbild im 16:9- oder 16:10-Format hoch (PNG, JPG oder WebP).
                </p>

                <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
                  <div className="w-52 h-32 rounded-2xl bg-[#0e0e18] border border-dashed border-white/15 flex items-center justify-center overflow-hidden shrink-0">
                    {coverPreview ? (
                      <img src={coverPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-zinc-500">Vorschau</span>
                    )}
                  </div>

                  <div className="flex-1 w-full">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverSelect}
                      className="block w-full text-sm text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#fa5c5c]/15 file:text-[#fa5c5c] hover:file:bg-[#fa5c5c]/25 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Build Upload / URL + Demo */}
            {(showAllSteps || activeStep === 3) && (
              <div className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <FileArchive className="w-5 h-5 text-[#fa5c5c]" />
                  <span>3. Spiel-Datei / Build (ZIP / EXE / HTML5)</span>
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBuildSourceType('upload')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      buildSourceType === 'upload'
                        ? 'bg-[#fa5c5c] text-white shadow'
                        : 'bg-[#0e0e18] text-zinc-400 border border-white/10'
                    }`}
                  >
                    Direkt-Upload (bis 250 MB)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBuildSourceType('itch');
                      setBuildPlatform('web');
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      buildSourceType === 'itch'
                        ? 'bg-[#fa5c5c] text-white shadow ring-2 ring-[#fa5c5c]/40'
                        : 'bg-[#0e0e18] text-zinc-300 border border-[#fa5c5c]/30 hover:border-[#fa5c5c]/60'
                    }`}
                  >
                    🎮 itch.io Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuildSourceType('url')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      buildSourceType === 'url'
                        ? 'bg-[#fa5c5c] text-white shadow'
                        : 'bg-[#0e0e18] text-zinc-400 border border-white/10'
                    }`}
                  >
                    Externer Download-Link (z. B. MediaFire)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Plattform
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { id: 'windows', label: 'Win', icon: Monitor },
                        { id: 'mac', label: 'Mac', icon: Apple },
                        { id: 'linux', label: 'Linux', icon: Terminal },
                        { id: 'web', label: 'HTML5', icon: Globe },
                      ].map((p) => {
                        const Icon = p.icon;
                        const isSelected = buildPlatform === p.id;
                        return (
                          <button
                            type="button"
                            key={p.id}
                            onClick={() => setBuildPlatform(p.id as any)}
                            className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-bold cursor-pointer ${
                              isSelected
                                ? 'border-[#fa5c5c] bg-[#fa5c5c]/15 text-white'
                                : 'border-white/10 bg-[#0e0e18] text-zinc-400 hover:text-white'
                            }`}
                          >
                            <Icon className="w-4 h-4 mb-1" />
                            <span>{p.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Version
                    </label>
                    <input
                      type="text"
                      value={buildVersion}
                      onChange={(e) => setBuildVersion(e.target.value)}
                      placeholder="1.0.0"
                      className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 cursor-pointer">
                  <div>
                    <div className="text-xs font-extrabold text-emerald-300">
                      🎮 Als kostenlose Demo-Datei markieren
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Demo-Builds sind auch bei kostenpflichtigen Spielen oder „Coming Soon + Nur Demo“ immer gratis herunterladbar.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={isDemoBuild}
                    onChange={(e) => setIsDemoBuild(e.target.checked)}
                    className="w-4 h-4 accent-emerald-400 cursor-pointer shrink-0"
                  />
                </label>

                {buildSourceType === 'upload' ? (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Build-Datei auswählen (.zip, .exe, .dmg, etc.)
                    </label>
                    <input
                      type="file"
                      onChange={(e) => setBuildFile(e.target.files?.[0] || null)}
                      className="block w-full text-sm text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#fa5c5c]/15 file:text-[#fa5c5c] hover:file:bg-[#fa5c5c]/25 cursor-pointer"
                    />
                  </div>
                ) : buildSourceType === 'itch' ? (
                  <div className="space-y-3 p-4 rounded-2xl bg-[#fa5c5c]/10 border border-[#fa5c5c]/30">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#ff9b9b] mb-1.5">
                        itch.io Game-Link oder Embed-Code *
                      </label>
                      <input
                        type="text"
                        required={buildSourceType === 'itch'}
                        value={externalBuildUrl}
                        onChange={(e) => setExternalBuildUrl(e.target.value)}
                        placeholder='https://deinname.itch.io/spiel oder <iframe src="https://itch.io/embed-upload/..."></iframe>'
                        className="w-full bg-[#0e0e18] border border-[#fa5c5c]/40 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                      />
                      {(() => {
                        const info = getItchIoInfo(externalBuildUrl);
                        if (!externalBuildUrl.trim()) {
                          return (
                            <p className="text-[11px] text-zinc-300 mt-1.5">
                              Tipp: Füge deinen normalen itch.io-Link (z. B. <code className="text-white">https://name.itch.io/spiel</code>) oder den HTML5 Embed-Code (<code className="text-white">https://itch.io/embed-upload/...</code>) ein — <code className="text-white">&lt;iframe&gt;</code>-Tags werden automatisch erkannt!
                            </p>
                          );
                        }
                        if (info.canEmbed) {
                          return (
                            <p className="text-[11px] text-emerald-300 mt-1.5 font-semibold">
                              ✅ Direkter itch.io Embed-Link erkannt — dein Spiel läuft direkt im mich.io Browser-Player!
                            </p>
                          );
                        }
                        if (info.isItch) {
                          return (
                            <p className="text-[11px] text-amber-300 mt-1.5 font-semibold">
                              ℹ️ itch.io Game-Seite erkannt — wird als schickes „Auf itch.io spielen ↗“ Launchpad angezeigt. Für direktes Einbetten im Player den <code className="text-white">itch.io/embed-upload/...</code> Link nutzen.
                            </p>
                          );
                        }
                        return (
                          <p className="text-[11px] text-red-300 mt-1.5 font-semibold">
                            ⚠️ Das sieht noch nicht nach einer itch.io-URL aus (z. B. <code className="text-white">https://name.itch.io/game</code>).
                          </p>
                        );
                      })()}
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                        Anzeigename (optional)
                      </label>
                      <input
                        type="text"
                        value={externalBuildName}
                        onChange={(e) => setExternalBuildName(e.target.value)}
                        placeholder="z. B. MeinSpiel (itch.io)"
                        className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                        Download-URL *
                      </label>
                      <input
                        type="text"
                        required={buildSourceType === 'url'}
                        value={externalBuildUrl}
                        onChange={(e) => setExternalBuildUrl(e.target.value)}
                        placeholder="https://www.mediafire.com/file/... oder https://name.itch.io/game"
                        className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                      />
                      {(() => {
                        const info = getItchIoInfo(externalBuildUrl);
                        if (info.canEmbed) {
                          return (
                            <p className="text-[11px] text-emerald-300 mt-1.5 font-semibold">
                              ✅ itch.io Embed-Link erkannt — wird direkt im Browser-Player gestartet!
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
                              ℹ️ {detectExternalFileHoster(externalBuildUrl)}-Links werden als Download-Link gespeichert (für direktes Browser-Spielen bitte „Datei hochladen“ oder „itch.io Link“ nutzen).
                            </p>
                          );
                        }
                        return null;
                      })()}
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                        Anzeigename
                      </label>
                      <input
                        type="text"
                        value={externalBuildName}
                        onChange={(e) => setExternalBuildName(e.target.value)}
                        placeholder="z. B. MeinSpiel_v1.0.zip"
                        className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: Theme & Design */}
            {(showAllSteps || activeStep === 4) && (
              <div className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Palette className="w-5 h-5 text-[#fa5c5c]" />
                  <span>4. Spieleseiten-Theme & Farben</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Hintergrundfarbe', val: bgColor, set: setBgColor },
                    { label: 'Textfarbe', val: textColor, set: setTextColor },
                    { label: 'Akzentfarbe', val: accentColor, set: setAccentColor },
                  ].map((c) => (
                    <div key={c.label}>
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                        {c.label}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={c.val}
                          onChange={(e) => c.set(e.target.value)}
                          className="w-10 h-10 rounded-lg border-0 cursor-pointer bg-transparent"
                        />
                        <input
                          type="text"
                          value={c.val}
                          onChange={(e) => c.set(e.target.value)}
                          className="flex-1 bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 5: Pricing & Scheduled Release */}
            {(showAllSteps || activeStep === 5) && (
              <div className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#fa5c5c]" />
                  <span>5. Preis & Veröffentlichung</span>
                </h2>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'free', label: '100% Kostenlos' },
                    { id: 'pwyw', label: 'Zahl was du willst' },
                    { id: 'paid', label: 'Festpreis / Kaufen' },
                  ].map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => setPricingType(p.id as any)}
                      className={`py-3 px-4 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer ${
                        pricingType === p.id
                          ? 'border-[#fa5c5c] bg-[#fa5c5c]/15 text-white'
                          : 'border-white/10 bg-[#0e0e18] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {pricingType !== 'free' && (
                  <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                          Mindestpreis (€)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={minPrice}
                          onChange={(e) => setMinPrice(e.target.value)}
                          className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                          Empfohlener Preis (€)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={suggestedPrice}
                          onChange={(e) => setSuggestedPrice(e.target.value)}
                          className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white"
                        />
                      </div>
                    </div>

                    {pricingType === 'paid' && (
                      <div className="bg-rose-500/10 border border-rose-500/25 rounded-2xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-white">🔥 Start-Rabatt (%)</span>
                          <span className="text-xs font-black text-rose-300">
                            {discountPercent > 0 ? `-${discountPercent}% aktiv` : 'Kein Rabatt'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[0, 10, 20, 30, 50, 75].map((pct) => (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => setDiscountPercent(pct)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                                discountPercent === pct
                                  ? 'bg-rose-500 border-rose-400 text-white'
                                  : 'bg-black/30 border-white/10 text-zinc-300'
                              }`}
                            >
                              {pct === 0 ? '0%' : `-${pct}%`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-4 border-t border-white/10 space-y-2.5">
                  <div className="text-xs font-extrabold text-white">
                    ⏰ Geplante Veröffentlichung (Coming Soon & Countdown)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="datetime-local"
                      value={scheduledReleaseAt}
                      onChange={(e) => setScheduledReleaseAt(e.target.value)}
                      className="bg-[#0e0e18] border border-indigo-500/40 rounded-xl px-3 py-2 text-xs text-white"
                    />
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
                        className="px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs font-bold text-indigo-200 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                    {scheduledReleaseAt && (
                      <button
                        type="button"
                        onClick={() => setScheduledReleaseAt('')}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs font-bold text-rose-300 cursor-pointer"
                      >
                        Löschen
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Wizard Navigation Footer */}
            {!showAllSteps && (
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  disabled={activeStep === 1}
                  onClick={() => setActiveStep((s) => Math.max(1, s - 1) as WizardStep)}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Zurück</span>
                </button>

                {activeStep < 5 ? (
                  <button
                    type="button"
                    onClick={() => setActiveStep((s) => Math.min(5, s + 1) as WizardStep)}
                    className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/20 text-xs font-black text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Weiter</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : null}
              </div>
            )}
          </div>

          {/* Right 4 Columns: Sticky Slots, Live Preview & Publish */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
            <div className="rounded-3xl bg-[#141422]/90 border border-white/10 p-5 space-y-3 shadow-xl">
              <div className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                Live Marktplatz-Vorschau
              </div>

              <div className="rounded-2xl overflow-hidden bg-[#0e0e18] border border-white/10">
                <div className="relative aspect-[16/10] bg-[#181826] overflow-hidden">
                  {coverPreview ? (
                    <img src={coverPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500 font-bold">
                      {title || 'Dein Cover-Bild'}
                    </div>
                  )}
                  <span
                    style={{ backgroundColor: accentColor }}
                    className="absolute top-2 left-2 text-[10px] font-black text-white px-2 py-0.5 rounded uppercase"
                  >
                    {genre}
                  </span>
                  <span className="absolute bottom-2 right-2 text-[11px] font-extrabold bg-black/80 text-white px-2 py-0.5 rounded border border-white/10">
                    {pricingType === 'free'
                      ? 'Free'
                      : pricingType === 'pwyw'
                      ? 'PWYW'
                      : `${Number(minPrice || 0).toFixed(2)} €`}
                  </span>
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="font-extrabold text-sm text-white truncate">
                    {title || 'Dein Spieltitel'}
                  </div>
                  <div className="text-[11px] text-zinc-400 line-clamp-2">
                    {tagline || 'Deine Kurzbeschreibung erscheint hier auf der Startseite.'}
                  </div>
                </div>
              </div>
            </div>

            {!isPro && (
              <div
                className={`rounded-3xl border p-5 space-y-3 shadow-xl ${
                  hasReachedLimit
                    ? 'bg-amber-500/10 border-amber-400/40'
                    : 'bg-[#141422]/90 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-zinc-300 flex items-center gap-1.5">
                    {hasReachedLimit ? (
                      <Lock className="w-3.5 h-3.5 text-amber-300" />
                    ) : (
                      <Crown className="w-3.5 h-3.5 text-amber-300" />
                    )}
                    <span>Game-Slots</span>
                  </span>
                  <span className="text-amber-300">
                    {userGamesCount} / {maxSlots}
                  </span>
                </div>
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 px-3 rounded-xl bg-white/5 border border-amber-400/30 text-amber-300 font-black text-xs flex items-center justify-center gap-1.5 cursor-not-allowed"
                >
                  <span>⏳ +1 Game-Slot · COMING SOON</span>
                </button>
              </div>
            )}

            <div className="rounded-3xl bg-[#12121e]/95 border border-emerald-400/25 p-5 space-y-3 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-emerald-300">
                  🤖 Live-Spieler &amp; Bot-SDK (JS)
                </span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(LIVE_PLAYERS_JS_SNIPPET)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-[10px] font-black text-emerald-200 cursor-pointer"
                >
                  Code kopieren
                </button>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Hat dein Spiel Ingame-Bots (wie Mineblock)? Sende die aktuelle Spieler- &amp; Bot-Anzahl per JavaScript an mich.io, damit sie öffentlich sichtbar wird:
              </p>
              <pre className="bg-[#090910] border border-white/10 rounded-xl p-3 text-[10px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                {LIVE_PLAYERS_JS_SNIPPET}
              </pre>
            </div>

            <div className="rounded-3xl bg-[#141422]/90 border border-white/10 p-5 space-y-3 shadow-xl">
              <label className="flex items-start gap-2.5 text-[11px] text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptedRules}
                  onChange={(e) => {
                    setAcceptedRules(e.target.checked);
                    if (e.target.checked) acceptPlatformRules();
                  }}
                  className="mt-0.5 rounded border-white/20 bg-black/50 accent-[#fa5c5c]"
                />
                <span>
                  Ich akzeptiere das{' '}
                  <Link href="/rules" target="_blank" className="text-[#fa5c5c] underline font-bold">
                    mich.io Regelwerk
                  </Link>{' '}
                  und die automatische 30-Sekunden-Kontrolle.
                </span>
              </label>

              <button
                type="submit"
                disabled={loading || hasReachedLimit || !acceptedRules}
                className="w-full bg-[#fa5c5c] hover:bg-[#e04848] text-white px-6 py-3.5 rounded-xl font-black text-sm shadow-xl shadow-[#fa5c5c]/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
              >
                <UploadCloud className="w-4 h-4" />
                <span>
                  {loading
                    ? 'Wird veröffentlicht...'
                    : hasReachedLimit
                    ? 'Slot-Limit erreicht'
                    : 'Spiel veröffentlichen'}
                </span>
              </button>
              <p className="text-[11px] text-zinc-500 text-center">
                Direkt auf mich.io &amp; Supabase veröffentlichen
              </p>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
