'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { FREE_GAME_SLOT_LIMIT } from '@/lib/realMoneyItems';
import { getExtraGameSlots, addExtraGameSlots } from '@/lib/coinsStore';
import { isPremiumUser } from '@/lib/premiumStore';
import { saveGameDiscount, calculateDiscountedPrice } from '@/lib/discountStore';
import { saveGameReleaseAt, toDatetimeLocalValue } from '@/lib/releaseScheduleStore';
import { setDemoFileOverride } from '@/lib/demoUpgradeStore';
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
  Crown,
  CreditCard,
  Lock,
  Loader2,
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
  'Other',
];

export default function UploadGamePage() {
  const router = useRouter();
  const supabase = createClient();

  const [user, setUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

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

  // Custom Theme Colors (itch.io style)
  const [bgColor, setBgColor] = useState('#0f172a');
  const [textColor, setTextColor] = useState('#f8fafc');
  const [accentColor, setAccentColor] = useState('#fa5c5c');

  // Files
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [buildFile, setBuildFile] = useState<File | null>(null);
  const [buildSourceType, setBuildSourceType] = useState<'upload' | 'url'>('upload');
  const [externalBuildUrl, setExternalBuildUrl] = useState('');
  const [externalBuildName, setExternalBuildName] = useState('');
  const [buildPlatform, setBuildPlatform] = useState<'windows' | 'mac' | 'linux' | 'web'>('windows');
  const [buildVersion, setBuildVersion] = useState('1.0.0');
  const [isDemoBuild, setIsDemoBuild] = useState(false);

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Game Slots & Upload Limit
  const [userGamesCount, setUserGamesCount] = useState(0);
  const [extraSlots, setExtraSlots] = useState(0);
  const [isPro, setIsPro] = useState(false);
  const [buyingSlot, setBuyingSlot] = useState(false);
  const [slotSuccessMsg, setSlotSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsPro(isPremiumUser());
    setExtraSlots(getExtraGameSlots());

    // Handle return from Stripe Game-Slot purchase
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
            if (res.paid && res.isShopItem && res.itemId === 'rm-game-slot') {
              claimed.push(sessionId);
              localStorage.setItem(claimedKey, JSON.stringify(claimed));
              const totalExtra = addExtraGameSlots(1);
              setExtraSlots(totalExtra);
              setSlotSuccessMsg('🎮 +1 Game-Slot erfolgreich per Stripe freigeschaltet!');
            }
          })
          .catch(() => {});
      }
      window.history.replaceState({}, '', '/dashboard/upload');
    }

    supabase.auth.getUser().then(async ({ data }) => {
      setUser(data.user);
      if (data.user) {
        const { count } = await supabase
          .from('games')
          .select('id', { count: 'exact', head: true })
          .eq('creator_id', data.user.id);
        setUserGamesCount(count || 0);
      }
      setCheckingAuth(false);
    });
  }, [supabase]);

  const maxSlots = FREE_GAME_SLOT_LIMIT + extraSlots;
  const hasReachedLimit = !isPro && userGamesCount >= maxSlots;

  const handleBuyExtraSlot = async () => {
    setBuyingSlot(true);
    setError(null);
    try {
      const res = await fetch('/api/stripe/shop-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: 'rm-game-slot',
          returnPath: '/dashboard/upload',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Stripe Checkout konnte nicht gestartet werden.');
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      setError('Verbindungsfehler beim Starten des Stripe Checkouts.');
    } finally {
      setBuyingSlot(false);
    }
  };

  // Auto-generate slug from title
  const handleTitleChange = (val: string) => {
    setTitle(val);
    const generated = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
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
    if (!user) {
      setError('Please log in first to publish your game.');
      return;
    }
    if (hasReachedLimit) {
      setError(
        `Du hast dein kostenloses Upload-Limit (${maxSlots} Spiele) erreicht. Kaufe einen +1 Game-Slot (2,99 €) oder upgrade auf mich.io PRO.`
      );
      return;
    }
    if (!title || !slug) {
      setError('Title and URL slug are required.');
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage('Preparing upload...');

    try {
      let uploadedCoverUrl: string | null = null;
      let uploadedBuildUrl: string | null = null;

      // 1. Upload Cover Image to Supabase Storage ('game-media')
      if (coverFile) {
        setStatusMessage('Uploading game cover to Supabase Storage...');
        const fileExt = coverFile.name.split('.').pop();
        const coverPath = `${user.id}/${slug}-cover-${Date.now()}.${fileExt}`;
        const { error: coverErr } = await supabase.storage
          .from('game-media')
          .upload(coverPath, coverFile, { upsert: true });

        if (coverErr) throw coverErr;

        const { data: publicUrlData } = supabase.storage
          .from('game-media')
          .getPublicUrl(coverPath);
        uploadedCoverUrl = publicUrlData.publicUrl;
      }

      // 2. Resolve Game Build (Upload to Supabase Storage OR External URL)
      if (buildSourceType === 'upload' && buildFile) {
        if (buildFile.size > 50 * 1024 * 1024) {
          throw new Error(
            `Die Datei ist mit ${(buildFile.size / (1024 * 1024)).toFixed(1)} MB zu groß für den kostenlosen Supabase-Speicher (maximal 50 MB pro Datei). Bitte wähle oben 'Externer Download-Link' (z. B. Google Drive, itch.io, GitHub, Mediafire)!`
          );
        }

        setStatusMessage(`Uploading game build (${buildFile.name})...`);
        const buildPath = `${user.id}/${slug}/${Date.now()}-${buildFile.name}`;
        const { error: buildErr } = await supabase.storage
          .from('game-builds')
          .upload(buildPath, buildFile, { upsert: true });

        if (buildErr) {
          if (buildErr.message?.includes('exceeded') || buildErr.message?.includes('size')) {
            throw new Error(
              'Supabase Speicher-Limit überschritten (max. 50 MB im Free Plan). Nutze die Option "Externer Download-Link"!'
            );
          }
          throw buildErr;
        }

        const { data: buildUrlData } = supabase.storage
          .from('game-builds')
          .getPublicUrl(buildPath);
        uploadedBuildUrl = buildUrlData.publicUrl;
      } else if (buildSourceType === 'url' && externalBuildUrl) {
        uploadedBuildUrl = externalBuildUrl;
      }

      // 3. Insert Game record in Supabase Database ('games')
      setStatusMessage('Saving game data in Supabase database...');
      const tagsArray = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const { data: gameData, error: gameErr } = await supabase
        .from('games')
        .insert({
          creator_id: user.id,
          title,
          slug,
          tagline,
          description,
          genre,
          tags: tagsArray,
          cover_url: uploadedCoverUrl,
          pricing_type: pricingType,
          min_price: parseFloat(minPrice) || 0,
          suggested_price: parseFloat(suggestedPrice) || 0,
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

      // 4. Insert Build File record in Supabase Database ('game_files')
      if (uploadedBuildUrl && gameData) {
        setStatusMessage('Registering downloadable build...');
        const displayNameToSave =
          buildSourceType === 'url'
            ? externalBuildName || `${title} Package`
            : buildFile?.name || `${title} Build`;

        const sizeToSave =
          buildSourceType === 'url' ? 0 : buildFile?.size || 0;

        const finalDisplayName =
          isDemoBuild && !/^\[DEMO\]/i.test(displayNameToSave)
            ? `[DEMO] ${displayNameToSave}`
            : displayNameToSave;

        const baseFilePayload = {
          game_id: gameData.id,
          display_name: finalDisplayName,
          file_url: uploadedBuildUrl,
          file_size: sizeToSave,
          platform: buildPlatform,
          is_web_playable: buildPlatform === 'web',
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

      setStatusMessage('Done! Redirecting to game page...');
      router.push(`/games/${slug}`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to publish game to Supabase.');
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-zinc-400">
        Checking creator permissions...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-[#181824] border border-[#262638] rounded-2xl text-center">
        <UploadCloud className="w-12 h-12 text-[#fa5c5c] mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Creator Login Required</h2>
        <p className="text-sm text-zinc-400 mb-6">
          To upload and publish games on mich.io, please sign in or register an account.
        </p>
        <button
          onClick={() => router.push('/auth')}
          className="bg-[#fa5c5c] hover:bg-[#e04848] text-white px-6 py-2.5 rounded-lg font-medium text-sm transition-colors"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-24">
      {/* NEW DEVELOPER STUDIO HEADER + STEPPER */}
      <div className="mb-8 rounded-3xl bg-gradient-to-br from-[#231538] via-[#151524] to-[#0f172a] border border-white/15 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#fa5c5c] mb-1.5">
              <UploadCloud className="w-4 h-4" />
              <span>mich.io Creator Studio</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Neues Spielprojekt veröffentlichen
            </h1>
            <p className="text-zinc-300 text-xs sm:text-sm mt-1">
              HTML5-Browsergames, ZIP-Downloads, Coming Soon Countdowns &amp; Stripe-Preise in einem Studio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Link
              href="/news"
              className="text-xs font-bold text-cyan-300 hover:text-cyan-200 bg-cyan-500/10 border border-cyan-400/25 px-3.5 py-2 rounded-xl whitespace-nowrap"
            >
              📰 Infos zu Slots
            </Link>
            <Link
              href="/dashboard/profile"
              className="text-xs font-bold text-zinc-200 hover:text-white bg-white/10 border border-white/15 px-3.5 py-2 rounded-xl whitespace-nowrap"
            >
              ⚙️ Profil-Studio
            </Link>
          </div>
        </div>

        {/* Studio Progress Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-white/10">
          {[
            { num: '1', label: 'Basis-Infos', ok: Boolean(title && slug) },
            { num: '2', label: 'Cover-Bild', ok: Boolean(coverPreview) },
            { num: '3', label: 'Game-ZIP / URL', ok: Boolean(buildFile || externalBuildUrl) },
            { num: '4', label: 'Theme & Design', ok: true },
            { num: '5', label: 'Preis & Release', ok: true },
          ].map((step) => (
            <div
              key={step.num}
              className={`rounded-xl px-3 py-2 border text-xs font-bold flex items-center gap-2 ${
                step.ok
                  ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                  : 'bg-black/35 border-white/10 text-zinc-400'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                  step.ok ? 'bg-emerald-400 text-black' : 'bg-white/10 text-zinc-300'
                }`}
              >
                {step.ok ? '✓' : step.num}
              </span>
              <span className="truncate">{step.label}</span>
            </div>
          ))}
        </div>
      </div>

      {slotSuccessMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{slotSuccessMsg}</span>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && loading && (
        <div className="mb-6 p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm flex items-center gap-2 animate-pulse">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form Steps */}
        <div className="lg:col-span-8 space-y-6">
        {/* Section 1: Basic Information */}
        <div className="bg-[#181824] border border-[#262638] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white mb-4">1. Project Information</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Neon Dungeon Crawler"
                className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Game URL Slug *
              </label>
              <div className="flex items-center bg-[#11111a] border border-[#2b2b3d] rounded-lg px-3 py-2 text-sm text-zinc-400">
                <span className="text-zinc-600 text-xs mr-1">mich.io/games/</span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="neon-dungeon"
                  className="bg-transparent text-white focus:outline-none flex-1 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Tagline (One-line pitch)
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="A fast-paced cyberpunk roguelite with synthwave beats."
              className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Genre
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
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
                Tags (Comma separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="2D, Pixel Art, Retro, Controller"
                className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Description & Story
            </label>
            <textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your gameplay, story, controls, and features..."
              className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg p-4 text-sm text-white focus:outline-none focus:border-[#fa5c5c] leading-relaxed"
            />
          </div>
        </div>

        {/* Section 2: Media & Cover */}
        <div className="bg-[#181824] border border-[#262638] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[#fa5c5c]" />
            2. Cover Image
          </h2>
          <p className="text-xs text-zinc-400">
            Upload a banner or cover thumbnail (16:9 or 16:10 recommended). Stored directly in Supabase Storage.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
            <div className="w-48 h-32 rounded-xl bg-[#11111a] border-2 border-dashed border-[#2b2b3d] flex items-center justify-center overflow-hidden shrink-0">
              {coverPreview ? (
                <img src={coverPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs text-zinc-500">Preview</span>
              )}
            </div>

            <div className="flex-1 w-full">
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverSelect}
                className="block w-full text-sm text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#fa5c5c]/10 file:text-[#fa5c5c] hover:file:bg-[#fa5c5c]/20 cursor-pointer"
              />
              <span className="text-[11px] text-zinc-500 mt-2 block">
                PNG, JPG or WebP up to 10MB.
              </span>
            </div>
          </div>
        </div>

        {/* Section 3: Game Build / Files Upload */}
        <div className="bg-[#181824] border border-[#262638] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
            <FileArchive className="w-5 h-5 text-[#fa5c5c]" />
            3. Upload Game File / Build (ZIP / EXE)
          </h2>
          <p className="text-xs text-zinc-400">
            Upload your release package into the Supabase 'game-builds' bucket.
          </p>

          {/* Source Type Toggle */}
          <div className="flex items-center gap-2 pt-1 pb-2">
            <button
              type="button"
              onClick={() => setBuildSourceType('upload')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                buildSourceType === 'upload'
                  ? 'bg-[#fa5c5c] text-white shadow'
                  : 'bg-[#11111a] text-zinc-400 hover:text-white border border-[#262638]'
              }`}
            >
              Direct File Upload (max. 50 MB)
            </button>
            <button
              type="button"
              onClick={() => setBuildSourceType('url')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                buildSourceType === 'url'
                  ? 'bg-[#fa5c5c] text-white shadow'
                  : 'bg-[#11111a] text-zinc-400 hover:text-white border border-[#262638]'
              }`}
            >
              External Download Link (Unlimited size, 100MB+)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Target Platform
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
                      className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-semibold transition-all ${
                        isSelected
                          ? 'border-[#fa5c5c] bg-[#fa5c5c]/10 text-white'
                          : 'border-[#262638] bg-[#11111a] text-zinc-400 hover:text-white'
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
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Version
              </label>
              <input
                type="text"
                value={buildVersion}
                onChange={(e) => setBuildVersion(e.target.value)}
                placeholder="1.0.0"
                className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 cursor-pointer">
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
            <div className="pt-2 space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Select Build File (.zip, .exe, .dmg, etc.)
                </label>
                <input
                  type="file"
                  onChange={(e) => setBuildFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#fa5c5c]/10 file:text-[#fa5c5c] hover:file:bg-[#fa5c5c]/20 cursor-pointer"
                />
              </div>

              {buildFile && buildFile.size > 50 * 1024 * 1024 && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                    Datei ist {(buildFile.size / (1024 * 1024)).toFixed(1)} MB groß (Supabase Free Limit: 50 MB)
                  </div>
                  <p className="text-zinc-300 leading-relaxed">
                    Kostenlose Supabase-Datenbanken blockieren Uploads über 50 MB. 
                    Klicke einfach oben auf <strong>„External Download Link“</strong> und trage z. B. einen Google Drive-, itch.io- oder MediaFire-Direktlink ein!
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="pt-2 space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  External Download URL (Google Drive, itch.io, GitHub Releases, Dropbox, Mediafire, etc.)
                </label>
                <input
                  type="url"
                  required={buildSourceType === 'url'}
                  value={externalBuildUrl}
                  onChange={(e) => setExternalBuildUrl(e.target.value)}
                  placeholder="https://drive.google.com/uc?id=... or direct link"
                  className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                />
                <span className="text-[11px] text-zinc-500 mt-1 block">
                  Supports any file size (100MB, 500MB, 2GB+).
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Display File Name (e.g. MineBlock_v1.0.zip)
                </label>
                <input
                  type="text"
                  value={externalBuildName}
                  onChange={(e) => setExternalBuildName(e.target.value)}
                  placeholder="e.g. MineBlock_Full_Edition.zip"
                  className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Section 4: itch.io Custom Page Style */}
        <div className="bg-[#181824] border border-[#262638] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#fa5c5c]" />
            4. itch.io Page Customization (Theme)
          </h2>
          <p className="text-xs text-zinc-400">
            Like on itch.io, developers can style their game's store page with custom background & accent colors.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Background Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-10 h-10 rounded border-0 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="flex-1 bg-[#11111a] border border-[#2b2b3d] rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Text Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="w-10 h-10 rounded border-0 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="flex-1 bg-[#11111a] border border-[#2b2b3d] rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Accent / Button Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-10 h-10 rounded border-0 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="flex-1 bg-[#11111a] border border-[#2b2b3d] rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 5: Pricing */}
        <div className="bg-[#181824] border border-[#262638] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#fa5c5c]" />
            5. Pricing & Download Access
          </h2>

          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'free', label: '100% Free' },
              { id: 'pwyw', label: 'Pay What You Want' },
              { id: 'paid', label: 'Paid / Buy' },
            ].map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => setPricingType(p.id as any)}
                className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
                  pricingType === p.id
                    ? 'border-[#fa5c5c] bg-[#fa5c5c]/10 text-white'
                    : 'border-[#262638] bg-[#11111a] text-zinc-400 hover:text-white'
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
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Minimum Price (€)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Suggested Price (€)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={suggestedPrice}
                    onChange={(e) => setSuggestedPrice(e.target.value)}
                    className="w-full bg-[#11111a] border border-[#2b2b3d] rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                  />
                </div>
              </div>

              {pricingType === 'paid' && (
                <div className="bg-rose-500/10 border border-rose-500/25 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-white">🔥 Start-Rabatt / Sale (%)</span>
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

          {/* Geplante Veröffentlichung (Coming Soon & Countdown) */}
          <div className="pt-4 border-t border-white/10 space-y-2.5">
            <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <span>⏰ Geplante Veröffentlichung (Coming Soon & Countdown)</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Optional: Lade deine ZIP-Dateien jetzt hoch und plane den Release. Bis dahin erscheint dein Spiel mit „Coming Soon“ & Countdown!
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="datetime-local"
                value={scheduledReleaseAt}
                onChange={(e) => setScheduledReleaseAt(e.target.value)}
                className="bg-[#11111a] border border-indigo-500/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-400"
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

        </div>

        {/* Right Sidebar: Slots, Live Card Preview & Publish */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          {/* Game Slots Widget */}
          <div
            className={`rounded-2xl border p-5 space-y-3.5 shadow-xl ${
              hasReachedLimit
                ? 'bg-amber-500/10 border-amber-400/40'
                : 'bg-[#141420] border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                {hasReachedLimit ? (
                  <Lock className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>Game-Slots</span>
              </span>
              <span
                className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${
                  isPro
                    ? 'bg-amber-400/15 text-amber-300 border-amber-400/30'
                    : hasReachedLimit
                    ? 'bg-red-500/15 text-red-300 border-red-400/30'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                }`}
              >
                {isPro ? '∞ PRO' : `${userGamesCount} / ${maxSlots} genutzt`}
              </span>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              {isPro
                ? 'Mit mich.io PRO hast du unbegrenzt viele Game-Slots.'
                : hasReachedLimit
                ? 'Kostenloses Limit (2 Spiele) erreicht! Schalte jetzt einen weiteren Slot frei oder werde PRO.'
                : `Bis zu ${FREE_GAME_SLOT_LIMIT} Spiele kostenlos (+${extraSlots} Extra-Slots).`}
            </p>

            {!isPro && (
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleBuyExtraSlot}
                  disabled={buyingSlot}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-black font-black text-xs flex items-center justify-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-60"
                >
                  {buyingSlot ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CreditCard className="w-3.5 h-3.5" />
                  )}
                  <span>+1 Game-Slot kaufen (2,99 €)</span>
                </button>

                <Link
                  href="/premium"
                  className="w-full py-2 px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 font-extrabold text-xs flex items-center justify-center gap-1.5"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>mich.io PRO (Unbegrenzt)</span>
                </Link>
              </div>
            )}
          </div>

          {/* Live Game Card Preview */}
          <div className="rounded-2xl bg-[#141420] border border-white/10 p-4 space-y-3 shadow-xl">
            <div className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
              Live Marktplatz-Vorschau
            </div>

            <div className="rounded-xl overflow-hidden bg-[#0e0e16] border border-white/10">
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
                    ? 'Pay what you want'
                    : `$${Number(minPrice || 0).toFixed(2)}`}
                </span>
              </div>
              <div className="p-3 space-y-1">
                <div className="font-extrabold text-sm text-white truncate">
                  {title || 'Dein Spieltitel'}
                </div>
                <div className="text-[11px] text-zinc-400 line-clamp-2">
                  {tagline || 'Deine Kurzbeschreibung erscheint hier auf der Startseite.'}
                </div>
              </div>
            </div>
          </div>

          {/* Publish Action Box */}
          <div className="rounded-2xl bg-[#141420] border border-white/10 p-5 space-y-3 shadow-xl">
            <button
              type="submit"
              disabled={loading || hasReachedLimit}
              className="w-full bg-[#fa5c5c] hover:bg-[#e04848] text-white px-6 py-3.5 rounded-xl font-black text-sm shadow-xl shadow-[#fa5c5c]/25 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
            >
              <UploadCloud className="w-4 h-4" />
              <span>
                {loading
                  ? 'Wird veröffentlicht...'
                  : hasReachedLimit
                  ? 'Slot-Limit erreicht'
                  : 'Save & Publish Game'}
              </span>
            </button>
            <p className="text-[11px] text-zinc-500 text-center">
              Direkt auf mich.io & Supabase veröffentlichen
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
