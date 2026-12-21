'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import SupportCreatorBar from '@/components/SupportCreatorBar';
import { getCoinsBalance } from '@/lib/coinsStore';
import {
  ASSET_CATEGORIES,
  AssetCategory,
  MarketplaceAsset,
  fetchMarketplaceAssets,
  getOwnedAssetIds,
  playDemoSfx,
  publishMarketplaceAsset,
  unlockMarketplaceAsset,
} from '@/lib/assetsStore';
import {
  ArrowLeft,
  Blocks,
  Bot,
  Check,
  CheckCircle2,
  AlertCircle,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Play,
  Plus,
  Search,
  Sparkles,
  UploadCloud,
  Volume2,
  X,
} from 'lucide-react';

type ActiveSection = 'all' | AssetCategory | 'library' | 'publish';
type PriceFilter = 'all' | 'free' | 'paid';

export default function AssetsMarketplacePage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [assets, setAssets] = useState<MarketplaceAsset[]>([]);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [coins, setCoins] = useState(0);
  const [user, setUser] = useState<any>(null);
  const [profileName, setProfileName] = useState('Creator');
  const [profileUsername, setProfileUsername] = useState<string | undefined>(undefined);

  // Filters & Navigation
  const [section, setSection] = useState<ActiveSection>('all');
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');
  const [query, setQuery] = useState('');

  // Modal Preview / Code Viewer
  const [inspectAsset, setInspectAsset] = useState<MarketplaceAsset | null>(null);
  const [previewMode, setPreviewMode] = useState<'code' | 'live'>('code');
  const [pixelatedPreview, setPixelatedPreview] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Publish Form
  const [pubTitle, setPubTitle] = useState('');
  const [pubDesc, setPubDesc] = useState('');
  const [pubCategory, setPubCategory] = useState<AssetCategory>('template');
  const [pubIcon, setPubIcon] = useState('🧩');
  const [pubPrice, setPubPrice] = useState(0);
  const [pubLicense, setPubLicense] = useState('MIT · Frei nutzbar');
  const [pubTags, setPubTags] = useState('HTML5, Canvas, Indie');
  const [pubFileName, setPubFileName] = useState('mein-template.html');
  const [pubCode, setPubCode] = useState('');
  const [pubImageFile, setPubImageFile] = useState<File | null>(null);
  const [pubImagePreview, setPubImagePreview] = useState<string | null>(null);
  const [pubExternalUrl, setPubExternalUrl] = useState('');
  const [publishing, setPublishing] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  }, []);

  const refreshWalletAndOwned = useCallback(() => {
    setCoins(getCoinsBalance());
    setOwnedIds(getOwnedAssetIds());
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: authData }, list] = await Promise.all([
        supabase.auth.getUser(),
        fetchMarketplaceAssets(supabase),
      ]);
      setAssets(list);
      const currentUser = authData?.user || null;
      setUser(currentUser);
      if (currentUser) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('display_name, username')
          .eq('id', currentUser.id)
          .maybeSingle();
        setProfileName(
          prof?.display_name || prof?.username || currentUser.email?.split('@')[0] || 'Creator'
        );
        setProfileUsername(prof?.username || undefined);
      }
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    refreshWalletAndOwned();
    loadData();
    window.addEventListener('mich-coins-updated', refreshWalletAndOwned);
    window.addEventListener('mich-assets-updated', refreshWalletAndOwned);
    return () => {
      window.removeEventListener('mich-coins-updated', refreshWalletAndOwned);
      window.removeEventListener('mich-assets-updated', refreshWalletAndOwned);
    };
  }, [loadData, refreshWalletAndOwned]);

  const handleUnlock = async (asset: MarketplaceAsset) => {
    const res = await unlockMarketplaceAsset(supabase, asset);
    if (res.ok) {
      refreshWalletAndOwned();
      setAssets((prev) =>
        prev.map((a) =>
          a.id === asset.id ? { ...a, downloadsCount: a.downloadsCount + 1 } : a
        )
      );
      showToast(
        'success',
        asset.priceCoins > 0
          ? `🎉 „${asset.title}“ für ${asset.priceCoins} 🪙 freigeschaltet!`
          : `✅ „${asset.title}“ zu deiner Bibliothek hinzugefügt!`
      );
      setInspectAsset(asset);
      setPreviewMode(asset.fileName.endsWith('.html') ? 'live' : 'code');
    } else {
      showToast('error', res.error || 'Freischaltung fehlgeschlagen.');
    }
  };

  const handleDownload = async (asset: MarketplaceAsset) => {
    if (asset.imageUrl && !asset.codeContent.trim()) {
      try {
        const res = await fetch(asset.imageUrl);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = asset.fileName || 'sprite.png';
        a.click();
        URL.revokeObjectURL(url);
        showToast('success', `⬇️ ${asset.fileName} heruntergeladen!`);
        return;
      } catch {
        window.open(asset.imageUrl, '_blank', 'noopener,noreferrer');
        return;
      }
    }
    if (asset.externalUrl && !asset.codeContent.trim()) {
      window.open(asset.externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const blob = new Blob([asset.codeContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = asset.fileName || 'mich-asset.txt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', `⬇️ ${asset.fileName} heruntergeladen!`);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPubImageFile(file);
    setPubImagePreview(URL.createObjectURL(file));
    if (!pubCode.trim() && pubCategory === 'template') {
      setPubCategory('sprite');
      setPubIcon('👾');
      setPubTags('PNG, Sprite, PixelArt, 2D');
    }
    setPubFileName(file.name);
  };

  const handleCopy = (asset: MarketplaceAsset) => {
    navigator.clipboard?.writeText(asset.codeContent);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1600);
    showToast('success', '📋 Code in die Zwischenablage kopiert!');
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('error', 'Bitte melde dich an, um eigene Assets zu veröffentlichen.');
      return;
    }
    setPublishing(true);
    try {
      let uploadedImageUrl: string | undefined = undefined;
      if (pubImageFile) {
        const safeName = pubImageFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `assets/${user.id}/${Date.now()}-${safeName}`;
        const { error: upErr } = await supabase.storage
          .from('game-media')
          .upload(path, pubImageFile, { upsert: true });

        if (!upErr) {
          const { data: pubUrlData } = supabase.storage.from('game-media').getPublicUrl(path);
          uploadedImageUrl = pubUrlData.publicUrl;
        } else {
          // Fallback to base64 Data-URL if storage policy rejects upload
          uploadedImageUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.readAsDataURL(pubImageFile);
          });
        }
      }

      const res = await publishMarketplaceAsset(supabase, {
        title: pubTitle,
        description: pubDesc,
        category: pubCategory,
        icon: pubIcon,
        priceCoins: pubPrice,
        authorName: profileName,
        authorUsername: profileUsername,
        authorId: user.id,
        license: pubLicense,
        tags: pubTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        fileName: pubFileName,
        codeContent: pubCode,
        imageUrl: uploadedImageUrl,
        externalUrl: pubExternalUrl,
      });

      if (res.ok && res.asset) {
        setAssets((prev) => [res.asset!, ...prev]);
        setPubTitle('');
        setPubDesc('');
        setPubCode('');
        setPubImageFile(null);
        setPubImagePreview(null);
        setPubExternalUrl('');
        setSection('all');
        showToast('success', `🚀 „${res.asset.title}“ ist jetzt im Marktplatz live!`);
      } else {
        showToast('error', res.error || 'Veröffentlichung fehlgeschlagen.');
      }
    } finally {
      setPublishing(false);
    }
  };

  const filteredAssets = assets.filter((asset) => {
    if (section === 'library' && !ownedIds.includes(asset.id) && asset.priceCoins > 0) {
      return false;
    }
    if (section === 'library' && !ownedIds.includes(asset.id) && asset.priceCoins === 0) {
      return false;
    }
    if (
      section !== 'all' &&
      section !== 'library' &&
      section !== 'publish' &&
      asset.category !== section
    ) {
      return false;
    }
    if (priceFilter === 'free' && asset.priceCoins > 0) return false;
    if (priceFilter === 'paid' && asset.priceCoins === 0) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const hay = `${asset.title} ${asset.description} ${asset.authorName} ${asset.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const featuredAsset = assets[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-7">
      {/* Top Hero Command Center (12-Col Bento) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1b1730] via-[#141626] to-[#0f1c2b] border border-indigo-400/25 p-6 sm:p-8 shadow-2xl flex flex-col justify-between gap-5">
          <div className="absolute -right-20 -top-20 w-72 h-72 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Startseite</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/35 text-indigo-200 text-[11px] font-black uppercase tracking-wider">
                <Blocks className="w-3.5 h-3.5" />
                <span>Creator Dev-Baukasten</span>
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              🧩 Asset- &amp; <span className="text-indigo-300">Template-Marktplatz</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl leading-relaxed">
              Hol dir spielbare <strong>HTML5-Starter-Templates</strong>, <strong>SVG-Sprites</strong>,{' '}
              <strong>WebAudio-SFX</strong>, <strong>Handy-Touch-Overlays</strong> und{' '}
              <strong>mich.io SDKs</strong> — oder teile deine eigenen Code-Pakete mit anderen Devs!
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 pt-3 border-t border-white/10">
            <Link
              href="/shop"
              className="px-4 py-2 rounded-2xl bg-black/40 border border-amber-400/30 flex items-center gap-2"
            >
              <span className="text-lg">🪙</span>
              <div>
                <div className="text-[10px] font-bold uppercase text-zinc-400">Kontostand</div>
                <div className="text-base font-black text-amber-300 leading-none">
                  {coins.toLocaleString('de-DE')}
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSection('publish')}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#fa5c5c] to-amber-500 hover:brightness-110 text-white text-xs font-black flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Eigenes Asset anbieten</span>
            </button>

            <Link
              href="/ai-studio"
              className="px-4 py-2.5 rounded-2xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/35 text-indigo-200 text-xs font-bold flex items-center gap-1.5"
            >
              <Bot className="w-4 h-4" />
              <span>Creative KI Studio</span>
            </Link>

            <Link
              href="/dashboard"
              className="px-4 py-2.5 rounded-2xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-bold"
            >
              Dashboard →
            </Link>
          </div>
        </div>

        {/* Right 4-Col Highlight / Stats Card */}
        <div className="lg:col-span-4 rounded-3xl bg-[#141422]/95 border border-white/10 p-6 shadow-2xl flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
              Marktplatz-Status
            </span>
            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
              {assets.length} ASSETS LIVE
            </span>
          </div>

          {featuredAsset && (
            <div className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-2xl shrink-0">
                  {featuredAsset.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase text-indigo-300">
                    Empfohlenes Starter-Kit
                  </div>
                  <div className="text-sm font-black text-white truncate">
                    {featuredAsset.title}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-zinc-400 line-clamp-2">
                {featuredAsset.description}
              </p>
              <button
                type="button"
                onClick={() => {
                  setInspectAsset(featuredAsset);
                  setPreviewMode(featuredAsset.fileName.endsWith('.html') ? 'live' : 'code');
                }}
                className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-black text-white cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                <span>Direkt testen &amp; Code ansehen</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-center">
            <button
              type="button"
              onClick={() => setSection('library')}
              className="rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 py-2.5 px-2 cursor-pointer"
            >
              <div className="text-lg font-black text-amber-300">{ownedIds.length}</div>
              <div className="text-[10px] font-bold text-zinc-400">Freigeschaltet</div>
            </button>
            <div className="rounded-xl bg-white/[0.04] border border-white/10 py-2.5 px-2">
              <div className="text-lg font-black text-emerald-300">
                {assets.filter((a) => a.priceCoins === 0).length}
              </div>
              <div className="text-[10px] font-bold text-zinc-400">Gratis-Kits</div>
            </div>
          </div>
        </div>
      </div>

      {/* Support-a-Creator Integration */}
      <SupportCreatorBar />

      {/* Feedback Toast */}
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

      {/* Section Navigation */}
      <div className="bg-[#12121c]/90 border border-white/10 rounded-2xl p-2 flex items-center gap-2 overflow-x-auto shadow-lg">
        <button
          type="button"
          onClick={() => setSection('all')}
          className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer ${
            section === 'all'
              ? 'bg-gradient-to-r from-[#fa5c5c] to-amber-500 text-white shadow-lg'
              : 'text-zinc-400 hover:text-white hover:bg-white/5'
          }`}
        >
          ✨ Alle ({assets.length})
        </button>

        {ASSET_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSection(cat.id)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              section === cat.id
                ? 'bg-gradient-to-r from-[#fa5c5c] to-amber-500 text-white shadow-lg'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {cat.icon} {cat.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setSection('library')}
          className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer ${
            section === 'library'
              ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black shadow-lg'
              : 'text-amber-300 hover:bg-amber-400/10'
          }`}
        >
          🎒 Meine Bibliothek ({ownedIds.length})
        </button>

        <button
          type="button"
          onClick={() => setSection('publish')}
          className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer ${
            section === 'publish'
              ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-lg'
              : 'text-indigo-300 hover:bg-indigo-500/10'
          }`}
        >
          📤 Asset anbieten
        </button>
      </div>

      {/* PUBLISH ASSET FORM */}
      {section === 'publish' ? (
        <section className="rounded-3xl bg-[#141420]/90 border border-indigo-400/25 p-6 sm:p-8 shadow-2xl space-y-6">
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-indigo-300" />
              <span>Eigenes Asset oder Template veröffentlichen</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Teile HTML5-Starter, SVG-Sprites, WebAudio-SFX, Shader oder Helpers kostenlos oder für MichCoins mit allen Devs auf mich.io.
            </p>
          </div>

          <form onSubmit={handlePublish} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Titel *
                </label>
                <input
                  type="text"
                  required
                  value={pubTitle}
                  onChange={(e) => setPubTitle(e.target.value)}
                  placeholder="z. B. Top-Down Dungeon Starter"
                  className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-400"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Kategorie
                  </label>
                  <select
                    value={pubCategory}
                    onChange={(e) => setPubCategory(e.target.value as AssetCategory)}
                    className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white"
                  >
                    {ASSET_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Icon
                  </label>
                  <input
                    type="text"
                    value={pubIcon}
                    onChange={(e) => setPubIcon(e.target.value)}
                    className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-center text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Preis (MichCoins · 0 = Gratis)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    value={pubPrice}
                    onChange={(e) => setPubPrice(Number(e.target.value))}
                    className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Dateiname
                  </label>
                  <input
                    type="text"
                    value={pubFileName}
                    onChange={(e) => setPubFileName(e.target.value)}
                    placeholder="mein-asset.html"
                    className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Beschreibung
                </label>
                <textarea
                  rows={3}
                  value={pubDesc}
                  onChange={(e) => setPubDesc(e.target.value)}
                  placeholder="Was kann dein Template oder Asset? Wie baut man es ins Spiel ein?"
                  className="w-full bg-[#0e0e18] border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Lizenz
                  </label>
                  <select
                    value={pubLicense}
                    onChange={(e) => setPubLicense(e.target.value)}
                    className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="MIT · Frei nutzbar">MIT · Frei nutzbar</option>
                    <option value="CC0 · Public Domain">CC0 · Public Domain</option>
                    <option value="mich.io Creator Lizenz">mich.io Creator Lizenz</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Tags (Komma)
                  </label>
                  <input
                    type="text"
                    value={pubTags}
                    onChange={(e) => setPubTags(e.target.value)}
                    className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-violet-300" />
                  <span>PNG / Sprite-Sheet / Bild hochladen</span>
                </label>
                <div className="rounded-2xl bg-[#0b0b14] border border-dashed border-white/15 p-4 space-y-3">
                  {pubImagePreview ? (
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-24 rounded-xl border border-white/15 bg-[radial-gradient(#ffffff22_1px,transparent_1px)] [background-size:10px_10px] flex items-center justify-center overflow-hidden p-1.5 shrink-0">
                        <img
                          src={pubImagePreview}
                          alt="Sprite Vorschau"
                          className="max-w-full max-h-full object-contain [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs font-black text-white truncate">
                          {pubImageFile?.name}
                        </div>
                        <div className="text-[11px] text-emerald-300 font-semibold">
                          ✓ Bild bereit zum Veröffentlichen
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPubImageFile(null);
                            setPubImagePreview(null);
                          }}
                          className="text-[11px] text-red-300 hover:underline cursor-pointer"
                        >
                          Bild entfernen
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400">
                      Lade PNG-Sprites, Charakter-Sheets, Tilesets, Hintergründe oder ein Vorschaubild hoch (.png, .webp, .gif, .jpg, .svg).
                    </p>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    onChange={handleImageSelect}
                    className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-violet-500/20 file:text-violet-200 hover:file:bg-violet-500/30 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Optional: Code / HTML5-Template / SVG / JSON
                </label>
                <textarea
                  rows={6}
                  value={pubCode}
                  onChange={(e) => setPubCode(e.target.value)}
                  placeholder="<!DOCTYPE html> ... oder JS/CSS/SVG Code (bei reinem PNG-Sprite leer lassen)"
                  className="w-full bg-[#0b0b14] border border-white/10 rounded-xl p-3.5 text-xs font-mono text-emerald-200 focus:outline-none focus:border-indigo-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Optional: Externer ZIP-Link (MediaFire / GitHub / Dropbox)
                </label>
                <input
                  type="url"
                  value={pubExternalUrl}
                  onChange={(e) => setPubExternalUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={publishing}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#fa5c5c] to-amber-500 hover:brightness-110 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl cursor-pointer disabled:opacity-50"
              >
                {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>Asset jetzt im Marktplatz veröffentlichen</span>
              </button>
            </div>
          </form>
        </section>
      ) : (
        /* ASSET GRID */
        <section className="space-y-5">
          {/* Search & Price Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#141420]/90 border border-white/10 rounded-2xl p-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Suche nach Templates, Sprites, SFX, SDKs..."
                className="w-full bg-[#0e0e18] border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div className="flex items-center gap-2">
              {[
                { id: 'all' as const, label: 'Alle Preise' },
                { id: 'free' as const, label: '🎁 Gratis' },
                { id: 'paid' as const, label: '🪙 MichCoins' },
              ].map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPriceFilter(pf.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    priceFilter === pf.id
                      ? 'bg-white text-black'
                      : 'bg-white/[0.05] text-zinc-400 hover:text-white border border-white/10'
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-zinc-400">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
              <p className="text-sm font-bold">Lade Asset-Marktplatz...</p>
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-12 text-center space-y-3">
              <p className="text-sm text-zinc-400">
                Keine passenden Assets in dieser Ansicht gefunden.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSection('all');
                  setPriceFilter('all');
                  setQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-bold cursor-pointer"
              >
                Filter zurücksetzen
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredAssets.map((asset) => {
                const isOwned = ownedIds.includes(asset.id);
                const isFree = asset.priceCoins === 0;
                const catMeta = ASSET_CATEGORIES.find((c) => c.id === asset.category);

                return (
                  <div
                    key={asset.id}
                    className="rounded-3xl bg-[#141420]/95 border border-white/10 hover:border-white/25 overflow-hidden shadow-xl flex flex-col justify-between transition-all"
                  >
                    {/* Card Top Preview Banner */}
                    <div>
                      <div
                        className={`bg-gradient-to-br ${asset.previewGradient} p-5 border-b border-white/10 flex items-start justify-between gap-3`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/15 flex items-center justify-center text-2xl shrink-0">
                            {asset.icon}
                          </div>
                          <div className="min-w-0">
                            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-zinc-300">
                              {catMeta?.icon} {catMeta?.label}
                            </span>
                            <h3 className="text-base font-black text-white truncate">
                              {asset.title}
                            </h3>
                          </div>
                        </div>

                        <span
                          className={`text-[11px] font-black px-2.5 py-1 rounded-full border shrink-0 ${
                            isOwned
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                              : isFree
                              ? 'bg-sky-500/20 text-sky-200 border-sky-400/35'
                              : 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                          }`}
                        >
                          {isOwned
                            ? '✓ IM BESITZ'
                            : isFree
                            ? 'GRATIS'
                            : `${asset.priceCoins} 🪙`}
                        </span>
                      </div>

                      <div className="p-5 space-y-3">
                        {asset.imageUrl && (
                          <div className="w-full h-36 rounded-2xl border border-white/10 bg-[#0b0b14] bg-[radial-gradient(#ffffff1e_1px,transparent_1px)] [background-size:12px_12px] flex items-center justify-center overflow-hidden p-2">
                            <img
                              src={asset.imageUrl}
                              alt={asset.title}
                              className="max-w-full max-h-full object-contain [image-rendering:pixelated]"
                            />
                          </div>
                        )}

                        <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">
                          {asset.description}
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {asset.tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-zinc-300"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>

                        <div className="pt-2 flex items-center justify-between text-[11px] text-zinc-400">
                          <span>
                            von <strong className="text-zinc-200">{asset.authorName}</strong>
                          </span>
                          <span>
                            {asset.downloadsCount} Downloads · {asset.license.split('·')[0].trim()}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Footer Actions */}
                    <div className="px-5 pb-5 pt-2 flex flex-wrap items-center gap-2">
                      {asset.category === 'audio' && (
                        <button
                          type="button"
                          onClick={() => playDemoSfx('coin')}
                          className="px-3 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/30 text-purple-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          title="Sound testen"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Test</span>
                        </button>
                      )}

                      {isOwned ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setInspectAsset(asset);
                              setPreviewMode(
                                asset.fileName.endsWith('.html') ? 'live' : 'code'
                              );
                            }}
                            className="flex-1 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Code2 className="w-3.5 h-3.5 text-indigo-300" />
                            <span>
                              {asset.imageUrl && !asset.codeContent
                                ? 'Bild & Download'
                                : 'Code & Vorschau'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload(asset)}
                            className="py-2.5 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                            title="Datei herunterladen"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          {asset.fileName.endsWith('.html') && (
                            <button
                              type="button"
                              onClick={() => {
                                setInspectAsset(asset);
                                setPreviewMode('live');
                              }}
                              className="px-3 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-zinc-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Demo</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleUnlock(asset)}
                            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                              isFree
                                ? 'bg-sky-400 hover:bg-sky-300 text-black'
                                : 'bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black shadow-lg'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {isFree
                                ? 'Gratis holen & öffnen'
                                : `Für ${asset.priceCoins} 🪙 freischalten`}
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* PREVIEW & CODE MODAL */}
      {inspectAsset && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-4xl rounded-3xl bg-[#12121f] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-2xl">{inspectAsset.icon}</span>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white truncate">
                    {inspectAsset.title}
                  </h3>
                  <div className="text-[11px] text-zinc-400">
                    {inspectAsset.fileName} · {inspectAsset.license}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {inspectAsset.fileName.endsWith('.html') && (
                  <div className="bg-black/40 border border-white/10 rounded-xl p-1 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('live')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        previewMode === 'live'
                          ? 'bg-[#fa5c5c] text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      ▶ Live-Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('code')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        previewMode === 'code'
                          ? 'bg-indigo-500 text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Code
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setInspectAsset(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {inspectAsset.category === 'audio' && (
                <div className="rounded-2xl bg-purple-500/10 border border-purple-400/25 p-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-bold text-purple-200">
                    🔊 Live WebAudio SFX Vorschau:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(['coin', 'jump', 'laser', 'powerup'] as const).map((sfx) => (
                      <button
                        key={sfx}
                        type="button"
                        onClick={() => playDemoSfx(sfx)}
                        className="px-3 py-1.5 rounded-xl bg-purple-500/25 hover:bg-purple-500/40 text-xs font-black text-white uppercase cursor-pointer"
                      >
                        ▶ {sfx}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {inspectAsset.imageUrl && (
                <div className="rounded-2xl border border-white/15 bg-[#090910] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-violet-200 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4" />
                      <span>PNG / Sprite-Vorschau</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPixelatedPreview((p) => !p)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        pixelatedPreview
                          ? 'bg-violet-500/25 border-violet-400/40 text-violet-200'
                          : 'bg-white/5 border-white/10 text-zinc-400'
                      }`}
                    >
                      {pixelatedPreview ? 'Pixel-Art scharf: AN' : 'Pixel-Art scharf: AUS'}
                    </button>
                  </div>
                  <div className="h-64 rounded-xl border border-white/10 bg-[radial-gradient(#ffffff20_1px,transparent_1px)] [background-size:14px_14px] flex items-center justify-center overflow-hidden p-4">
                    <img
                      src={inspectAsset.imageUrl}
                      alt={inspectAsset.title}
                      className={`max-w-full max-h-full object-contain ${
                        pixelatedPreview ? '[image-rendering:pixelated]' : ''
                      }`}
                    />
                  </div>
                </div>
              )}

              {previewMode === 'live' && inspectAsset.fileName.endsWith('.html') ? (
                <div className="rounded-2xl overflow-hidden border border-white/15 bg-black h-[460px]">
                  <iframe
                    title={inspectAsset.title}
                    srcDoc={inspectAsset.codeContent}
                    sandbox="allow-scripts"
                    className="w-full h-full border-0"
                  />
                </div>
              ) : ownedIds.includes(inspectAsset.id) || inspectAsset.priceCoins === 0 ? (
                inspectAsset.codeContent ? (
                  <pre className="rounded-2xl bg-[#090910] border border-white/10 p-4 text-xs font-mono text-emerald-200 overflow-x-auto max-h-[440px] leading-relaxed">
                    {inspectAsset.codeContent}
                  </pre>
                ) : !inspectAsset.imageUrl ? (
                  <div className="rounded-2xl bg-[#090910] border border-white/10 p-4 text-xs text-zinc-300">
                    Externer Download-Link verfügbar.
                  </div>
                ) : null
              ) : (
                <div className="rounded-2xl bg-black/40 border border-amber-400/30 p-8 text-center space-y-3">
                  <p className="text-sm font-bold text-zinc-200">
                    Schalte dieses Asset für{' '}
                    <span className="text-amber-300">{inspectAsset.priceCoins} 🪙</span> frei, um den vollständigen Quellcode zu kopieren &amp; herunterzuladen.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleUnlock(inspectAsset)}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black text-xs cursor-pointer"
                  >
                    Jetzt freischalten ({inspectAsset.priceCoins} 🪙)
                  </button>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 bg-black/30">
              <div className="text-xs text-zinc-400">
                Autor: <strong className="text-white">{inspectAsset.authorName}</strong>
              </div>
              <div className="flex items-center gap-2">
                {inspectAsset.externalUrl && (
                  <a
                    href={inspectAsset.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Externer Link</span>
                  </a>
                )}
                {(ownedIds.includes(inspectAsset.id) || inspectAsset.priceCoins === 0) && (
                  <>
                    {inspectAsset.codeContent && (
                      <button
                        type="button"
                        onClick={() => handleCopy(inspectAsset)}
                        className="px-4 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/35 text-indigo-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedId === inspectAsset.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Code kopieren</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDownload(inspectAsset)}
                      className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Herunterladen</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
