'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  HostedSite,
  SITE_CATEGORIES,
  SITE_EXTRA_SLOT_PRICE,
  SITE_HIDE_BRANDING_PRICE,
  SITE_TEMPLATES,
  SiteCategory,
  buyExtraSiteSlot,
  buyNoBrandingPerk,
  fetchAllSites,
  getLikedSiteIds,
  getSiteEntitlements,
  runSiteSafetyCheck,
  saveAllSites,
  slugifySiteName,
  toggleLocalSiteLike,
} from '@/lib/sitesStore';
import { getCoinsBalance } from '@/lib/coinsStore';
import { isOfficialMichTeam } from '@/lib/officialAccounts';
import { unlockAchievement } from '@/lib/achievementsStore';
import { uploadBuildFileSmart } from '@/lib/buildUrlHelper';
import SiteSandboxViewer from '@/components/SiteSandboxViewer';
import {
  Check,
  Code2,
  Crown,
  Eye,
  ExternalLink,
  Globe,
  Heart,
  History,
  Lock,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  Wrench,
  X,
} from 'lucide-react';

type ActiveTab = 'discover' | 'mine';
type EditorTab = 'templates' | 'code' | 'zip' | 'settings';

export default function SitesClient() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const searchParams = useSearchParams();
  const viewSlug = searchParams.get('s');

  const [tab, setTab] = useState<ActiveTab>('discover');
  const [sites, setSites] = useState<HostedSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState<string>('');
  const [coins, setCoins] = useState(0);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<SiteCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<'new' | 'views' | 'likes'>('new');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Modal Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edTab, setEdTab] = useState<EditorTab>('templates');
  const [fTitle, setFTitle] = useState('');
  const [fSlug, setFSlug] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [fCat, setFCat] = useState<SiteCategory>('landing');
  const [fSource, setFSource] = useState<'code' | 'zip'>('code');
  const [fHtml, setFHtml] = useState(SITE_TEMPLATES[0].html);
  const [fCss, setFCss] = useState(SITE_TEMPLATES[0].css);
  const [fJs, setFJs] = useState(SITE_TEMPLATES[0].js);
  const [fZipUrl, setFZipUrl] = useState('');
  const [fZipName, setFZipName] = useState('');
  const [fZipFile, setFZipFile] = useState<File | null>(null);
  const [fVersion, setFVersion] = useState('v1.0.0');
  const [fNote, setFNote] = useState('');
  const [fColor, setFColor] = useState('#38bdf8');
  const [fLinkedGame, setFLinkedGame] = useState('');
  const [fReqPw, setFReqPw] = useState(false);
  const [fPw, setFPw] = useState('');
  const [fMaint, setFMaint] = useState(false);
  const [fMaintMsg, setFMaintMsg] = useState('');
  const [fHideBrand, setFHideBrand] = useState(false);
  const [fPublished, setFPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState<'html' | 'css' | 'js'>('html');

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const refreshEntitlements = () => {
    setCoins(getCoinsBalance());
    setLikedIds(getLikedSiteIds());
  };

  useEffect(() => {
    refreshEntitlements();
    window.addEventListener('mich-coins-updated', refreshEntitlements);
    (async () => {
      try {
        const { data: auth } = await supabase.auth.getUser();
        if (auth?.user) {
          setUserId(auth.user.id);
          const { data: prof } = await supabase
            .from('profiles')
            .select('username')
            .eq('id', auth.user.id)
            .maybeSingle();
          setUsername(
            prof?.username ||
              auth.user.user_metadata?.username ||
              auth.user.email?.split('@')[0] ||
              'user'
          );
        }
        const list = await fetchAllSites(supabase);
        setSites(list);
      } finally {
        setLoading(false);
      }
    })();
    return () => window.removeEventListener('mich-coins-updated', refreshEntitlements);
  }, [supabase]);

  // Increment view count when opening a site viewer
  useEffect(() => {
    if (!viewSlug || sites.length === 0) return;
    const key = `mich_site_viewed_${viewSlug}`;
    try {
      if (sessionStorage.getItem(key) === '1') return;
      sessionStorage.setItem(key, '1');
    } catch {}
    const target = sites.find((s) => s.slug === viewSlug);
    if (!target) return;
    const next = sites.map((s) =>
      s.id === target.id ? { ...s, views: (s.views || 0) + 1 } : s
    );
    setSites(next);
    saveAllSites(supabase, next).catch(() => {});
    if ((target.views || 0) + 1 >= 100 && target.ownerId === userId) {
      unlockAchievement('sites_100_views', {
        title: 'Web-Star (100 Besucher)',
        description: 'Deine gehostete Website hat 100 Aufrufe erreicht!',
        icon: '🌐',
        rarity: 'gold',
        xp: 250,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewSlug, sites.length]);

  const ent = getSiteEntitlements(username);
  const mySites = sites.filter((s) => userId && s.ownerId === userId);
  const viewedSite = viewSlug ? sites.find((s) => s.slug === viewSlug) || null : null;

  const handleToggleLike = async (siteId: string) => {
    const added = toggleLocalSiteLike(siteId);
    setLikedIds(getLikedSiteIds());
    const next = sites.map((s) =>
      s.id === siteId
        ? { ...s, likes: Math.max(0, (s.likes || 0) + (added ? 1 : -1)) }
        : s
    );
    setSites(next);
    await saveAllSites(supabase, next);
  };

  if (viewSlug) {
    if (loading) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center text-[#94a3b8] text-sm">
          Lade Website...
        </div>
      );
    }
    if (!viewedSite) {
      return (
        <div className="max-w-md mx-auto my-20 p-8 bg-[#16202d] border border-[#2a475e] text-center space-y-4">
          <Globe className="w-12 h-12 text-[#8f98a0] mx-auto" />
          <h1 className="text-xl font-black text-white">Website nicht gefunden</h1>
          <p className="text-xs text-[#94a3b8]">
            Diese Adresse existiert nicht oder wurde gelöscht.
          </p>
          <button
            type="button"
            onClick={() => router.push('/sites')}
            className="px-5 py-2.5 bg-[#66c0f4] text-[#06101c] font-black text-xs uppercase cursor-pointer"
          >
            Zurück zu mich.io Sites
          </button>
        </div>
      );
    }
    return (
      <SiteSandboxViewer
        site={viewedSite}
        isOwner={Boolean(userId && viewedSite.ownerId === userId)}
        liked={likedIds.includes(viewedSite.id)}
        onToggleLike={() => handleToggleLike(viewedSite.id)}
        onBack={() => router.push('/sites')}
      />
    );
  }

  const openNewEditor = () => {
    if (!userId) {
      notify('err', 'Bitte melde dich zuerst an, um eine Website zu hosten.');
      return;
    }
    if (mySites.length >= ent.maxSlots) {
      notify(
        'err',
        `Slot-Limit erreicht (${mySites.length}/${ent.maxSlots}). Kaufe +1 Slot für ${SITE_EXTRA_SLOT_PRICE} 🪙 oder nutze Silber Card!`
      );
      return;
    }
    const tpl = SITE_TEMPLATES[0];
    setEditingId(null);
    setEdTab('templates');
    setFTitle('');
    setFSlug('');
    setFDesc('');
    setFCat('landing');
    setFSource('code');
    setFHtml(tpl.html);
    setFCss(tpl.css);
    setFJs(tpl.js);
    setFZipUrl('');
    setFZipName('');
    setFZipFile(null);
    setFVersion('v1.0.0');
    setFNote('Erstveröffentlichung');
    setFColor(tpl.accentColor);
    setFLinkedGame('');
    setFReqPw(false);
    setFPw('');
    setFMaint(false);
    setFMaintMsg('');
    setFHideBrand(false);
    setFPublished(true);
    setEditorOpen(true);
  };

  const openEditEditor = (s: HostedSite) => {
    setEditingId(s.id);
    setEdTab(s.sourceType === 'zip' ? 'zip' : 'code');
    setFTitle(s.title);
    setFSlug(s.slug);
    setFDesc(s.description);
    setFCat(s.category);
    setFSource(s.sourceType);
    setFHtml(s.html || '');
    setFCss(s.css || '');
    setFJs(s.js || '');
    setFZipUrl(s.zipUrl || '');
    setFZipName(s.zipName || '');
    setFZipFile(null);
    setFVersion(s.version || 'v1.0.0');
    setFNote('');
    setFColor(s.accentColor || '#38bdf8');
    setFLinkedGame(s.linkedGameSlug || '');
    setFReqPw(Boolean(s.requirePassword));
    setFPw(s.password || '');
    setFMaint(Boolean(s.maintenance));
    setFMaintMsg(s.maintenanceMsg || '');
    setFHideBrand(Boolean(s.hideBranding));
    setFPublished(Boolean(s.isPublished));
    setEditorOpen(true);
  };

  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    const cleanTitle = fTitle.trim();
    const cleanSlug = slugifySiteName(fSlug || cleanTitle);
    if (!cleanTitle || !cleanSlug) {
      notify('err', 'Bitte Titel und gültige URL-Adresse eingeben.');
      return;
    }
    const slugConflict = sites.find((s) => s.slug === cleanSlug && s.id !== editingId);
    if (slugConflict) {
      notify('err', `Die Adresse „${cleanSlug}“ ist bereits vergeben.`);
      return;
    }
    if (fSource === 'code') {
      const check = runSiteSafetyCheck(fHtml, fJs);
      if (!check.safe) {
        notify('err', check.warnings[0]);
        return;
      }
    }

    setSaving(true);
    try {
      let finalZipUrl = fZipUrl.trim();
      let finalZipName = fZipName.trim() || 'website.zip';
      if (fSource === 'zip' && fZipFile) {
        if (fZipFile.size > ent.maxUploadMb * 1024 * 1024) {
          throw new Error(`Datei zu groß! Dein Limit liegt bei ${ent.maxUploadMb} MB.`);
        }
        finalZipUrl = await uploadBuildFileSmart(
          supabase,
          'game-builds',
          `sites/${userId}/${cleanSlug}`,
          fZipFile
        );
        finalZipName = fZipFile.name;
      }
      if (fSource === 'zip' && !finalZipUrl) {
        throw new Error('Bitte eine Website-ZIP hochladen oder URL eingeben.');
      }

      const nowIso = new Date().toISOString();
      const existing = editingId ? sites.find((s) => s.id === editingId) : null;
      const newHistEntry = {
        version: fVersion.trim() || 'v1.0.0',
        updatedAt: nowIso,
        note: fNote.trim() || (existing ? 'Update' : 'Release'),
        sourceType: fSource,
        zipUrl: fSource === 'zip' ? finalZipUrl : undefined,
        html: fSource === 'code' ? fHtml : undefined,
        css: fSource === 'code' ? fCss : undefined,
        js: fSource === 'code' ? fJs : undefined,
      };

      const siteObj: HostedSite = {
        id: existing?.id || `site_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        slug: cleanSlug,
        title: cleanTitle,
        description: fDesc.trim(),
        category: fCat,
        ownerId: existing?.ownerId || userId,
        ownerUsername: existing?.ownerUsername || username || 'creator',
        sourceType: fSource,
        html: fHtml,
        css: fCss,
        js: fJs,
        zipUrl: finalZipUrl,
        zipName: finalZipName,
        version: fVersion.trim() || 'v1.0.0',
        history: [newHistEntry, ...(existing?.history || [])].slice(0, 8),
        requirePassword: fReqPw,
        password: fPw.trim(),
        maintenance: fMaint,
        maintenanceMsg: fMaintMsg.trim(),
        hideBranding: ent.canHideBranding ? fHideBrand : false,
        views: existing?.views || 0,
        likes: existing?.likes || 0,
        isOfficial: isOfficialMichTeam(username),
        isPublished: fPublished,
        accentColor: fColor,
        linkedGameSlug: fLinkedGame.trim(),
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      const nextList = existing
        ? sites.map((s) => (s.id === existing.id ? siteObj : s))
        : [siteObj, ...sites];
      setSites(nextList);
      await saveAllSites(supabase, nextList);

      if (!existing) {
        unlockAchievement('sites_first_launch', {
          title: 'Erste Website online!',
          description: 'Du hast deine erste Website auf mich.io Sites veröffentlicht!',
          icon: '🌐',
          rarity: 'silver',
          xp: 150,
        });
      }
      if (nextList.filter((s) => s.ownerId === userId).length >= 3) {
        unlockAchievement('sites_architect', {
          title: 'Web-Architekt',
          description: '3 Websites gleichzeitig auf mich.io Sites gehostet!',
          icon: '🏗️',
          rarity: 'gold',
          xp: 250,
        });
      }

      setEditorOpen(false);
      setTab('mine');
      notify('ok', `✓ „${siteObj.title}“ ist jetzt live auf /sites?s=${siteObj.slug}!`);
    } catch (err: any) {
      notify('err', err?.message || 'Fehler beim Speichern.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSite = async (site: HostedSite) => {
    if (!confirm(`Website „${site.title}“ wirklich löschen?`)) return;
    const next = sites.filter((s) => s.id !== site.id);
    setSites(next);
    await saveAllSites(supabase, next);
    notify('ok', `Website „${site.title}“ gelöscht.`);
  };

  const handleRestoreVersion = (idx: number) => {
    const existing = editingId ? sites.find((s) => s.id === editingId) : null;
    const entry = existing?.history?.[idx];
    if (!entry) return;
    setFSource(entry.sourceType);
    if (entry.sourceType === 'zip' && entry.zipUrl) {
      setFZipUrl(entry.zipUrl);
    } else if (entry.sourceType === 'code') {
      if (entry.html !== undefined) setFHtml(entry.html);
      if (entry.css !== undefined) setFCss(entry.css);
      if (entry.js !== undefined) setFJs(entry.js);
    }
    setFVersion(entry.version);
    setFNote(`Rollback auf ${entry.version}`);
    notify('ok', `Version ${entry.version} geladen — klicke auf Speichern!`);
  };

  const discovered = sites
    .filter((s) => s.isPublished)
    .filter((s) => (catFilter === 'all' ? true : s.category === catFilter))
    .filter((s) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.ownerUsername.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (a.isOfficial !== b.isOfficial) return a.isOfficial ? -1 : 1;
      if (sortBy === 'views') return (b.views || 0) - (a.views || 0);
      if (sortBy === 'likes') return (b.likes || 0) - (a.likes || 0);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  const livePreviewDoc = `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8" /><style>${fCss}</style></head><body>${fHtml}<script>${fJs}<\/script></body></html>`;

  return (
    <div className="min-h-screen bg-[#0c1420] text-[#dbe4ed] py-8 px-4 sm:px-6 lg:px-8 pb-24">
      <div className="max-w-7xl mx-auto space-y-6">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-[140] px-4 py-3 border font-bold text-xs shadow-2xl ${
              toast.type === 'ok'
                ? 'bg-emerald-500 text-black border-emerald-200'
                : 'bg-rose-600 text-white border-rose-200'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* HERO */}
        <header className="relative overflow-hidden bg-gradient-to-br from-[#0b1f36] via-[#101c2d] to-[#1e1038] border border-[#66c0f4]/50 p-6 sm:p-8 shadow-[0_0_45px_rgba(102,192,244,0.14)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] text-[10px] font-black uppercase tracking-widest">
                <Globe className="w-3.5 h-3.5" />
                <span>mich.io Sites · Community Webhosting</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                Hoste deine eigene Website
              </h1>
              <p className="text-xs sm:text-sm text-[#c7d5e0] leading-relaxed">
                Lade eine fertige <strong className="text-white">.zip</strong> hoch, nutze den{' '}
                <strong className="text-cyan-300">HTML/CSS/JS Live-Editor</strong> oder starte in 1 Klick mit einer Vorlage — sofort erreichbar über deinen eigenen mich.io-Link!
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
              <button
                type="button"
                onClick={openNewEditor}
                className="px-6 py-3 bg-gradient-to-r from-[#66c0f4] to-cyan-300 hover:brightness-110 text-[#06101c] font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Neue Website erstellen</span>
              </button>
              <button
                type="button"
                onClick={() => setTab(tab === 'mine' ? 'discover' : 'mine')}
                className="px-5 py-3 bg-[#1e2d40] hover:bg-[#2a475e] border border-[#2a475e] text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                {tab === 'mine' ? 'Entdecken' : `Meine Sites (${mySites.length})`}
              </button>
            </div>
          </div>

          {/* Perks / Slots Strip */}
          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-2.5 py-1 bg-black/40 border border-white/15">
                Slots: <strong className="text-white">{mySites.length} / {ent.isOfficial ? '∞' : ent.maxSlots}</strong>
              </span>
              <span className="px-2.5 py-1 bg-black/40 border border-white/15">
                Upload-Limit: <strong className="text-[#beee11]">{ent.maxUploadMb} MB</strong>
              </span>
              <span className="px-2.5 py-1 bg-black/40 border border-white/15">
                Bankkarte: <strong className="text-amber-300">{ent.vipTierName}</strong>
              </span>
              {ent.canHideBranding && (
                <span className="px-2.5 py-1 bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 font-bold">
                  ✓ Ohne Branding freigeschaltet
                </span>
              )}
            </div>

            {userId && !ent.isOfficial && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const r = buyExtraSiteSlot();
                    if (r.ok) {
                      refreshEntitlements();
                      notify('ok', '✓ +1 Website-Slot freigeschaltet!');
                    } else notify('err', r.error || 'Fehler');
                  }}
                  className="px-3 py-1 bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/60 text-amber-200 font-bold cursor-pointer"
                >
                  +1 Slot ({SITE_EXTRA_SLOT_PRICE} 🪙)
                </button>
                {!ent.canHideBranding && (
                  <button
                    type="button"
                    onClick={() => {
                      const r = buyNoBrandingPerk();
                      if (r.ok) {
                        refreshEntitlements();
                        notify('ok', '✓ „Ohne Branding“ dauerhaft freigeschaltet!');
                      } else notify('err', r.error || 'Fehler');
                    }}
                    className="px-3 py-1 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-300/60 text-purple-200 font-bold cursor-pointer"
                  >
                    Branding aus ({SITE_HIDE_BRANDING_PRICE} 🪙)
                  </button>
                )}
                <span className="font-mono text-[#94a3b8]">Wallet: {coins.toLocaleString('de-DE')} 🪙</span>
              </div>
            )}
          </div>
        </header>

        {/* TABS */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('discover')}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider border cursor-pointer ${
                tab === 'discover'
                  ? 'bg-[#66c0f4] text-[#06101c] border-[#66c0f4]'
                  : 'bg-[#121c2a] text-[#cbd5e1] border-[#2a475e] hover:border-[#66c0f4]'
              }`}
            >
              🌐 Entdecken ({sites.filter((s) => s.isPublished).length})
            </button>
            <button
              type="button"
              onClick={() => setTab('mine')}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider border cursor-pointer ${
                tab === 'mine'
                  ? 'bg-[#66c0f4] text-[#06101c] border-[#66c0f4]'
                  : 'bg-[#121c2a] text-[#cbd5e1] border-[#2a475e] hover:border-[#66c0f4]'
              }`}
            >
              🛠️ Meine Websites ({mySites.length})
            </button>
          </div>

          {tab === 'discover' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8f98a0] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Website suchen..."
                  className="pl-8 pr-3 py-2 bg-[#0e1522] border border-[#2a475e] focus:border-[#66c0f4] text-xs text-white outline-none"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 bg-[#0e1522] border border-[#2a475e] text-xs text-white outline-none"
              >
                <option value="new">Neueste</option>
                <option value="views">Meiste Aufrufe</option>
                <option value="likes">Meiste Likes</option>
              </select>
            </div>
          )}
        </div>

        {/* CATEGORY FILTER */}
        {tab === 'discover' && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCatFilter('all')}
              className={`px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                catFilter === 'all'
                  ? 'bg-white text-black border-white'
                  : 'bg-[#121c2a] text-[#94a3b8] border-[#2a475e]'
              }`}
            >
              Alle
            </button>
            {SITE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id)}
                className={`px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                  catFilter === c.id
                    ? 'bg-white text-black border-white'
                    : 'bg-[#121c2a] text-[#94a3b8] border-[#2a475e]'
                }`}
              >
                {c.icon} {c.label}
              </button>
            ))}
          </div>
        )}

        {/* DISCOVER GRID */}
        {tab === 'discover' ? (
          loading ? (
            <div className="py-16 text-center text-sm text-[#8f98a0]">Lade gehostete Websites...</div>
          ) : discovered.length === 0 ? (
            <div className="bg-[#121c2a] border border-[#2a475e] p-12 text-center space-y-3">
              <div className="text-4xl">🌐</div>
              <h2 className="text-lg font-black text-white">Noch keine Websites veröffentlicht</h2>
              <p className="text-xs text-[#94a3b8]">
                Sei der Erste und starte deine eigene Website mit Vorlage, Live-Editor oder ZIP!
              </p>
              <button
                type="button"
                onClick={openNewEditor}
                className="px-5 py-2.5 bg-[#66c0f4] text-[#06101c] font-black text-xs uppercase cursor-pointer"
              >
                Jetzt erste Website erstellen
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {discovered.map((s) => {
                const cat = SITE_CATEGORIES.find((c) => c.id === s.category);
                const liked = likedIds.includes(s.id);
                return (
                  <div
                    key={s.id}
                    className={`bg-[#111b2a] border p-5 flex flex-col justify-between gap-4 transition-all hover:border-[#66c0f4] ${
                      s.isOfficial ? 'border-amber-300/80 shadow-[0_0_24px_rgba(251,191,36,0.16)]' : 'border-[#2a475e]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-white/5 border border-white/10 text-[#cbd5e1]">
                          {cat?.icon} {cat?.label || 'Site'}
                        </span>
                        <div className="flex items-center gap-1">
                          {s.isOfficial && (
                            <span className="px-2 py-0.5 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] text-[9px] font-black uppercase">
                              ✓ Official
                            </span>
                          )}
                          {s.requirePassword && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                          {s.maintenance && <Wrench className="w-3.5 h-3.5 text-rose-300" />}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-lg font-black text-white truncate">{s.title}</h3>
                        <div className="text-[11px] font-mono text-[#66c0f4] truncate">
                          /sites?s={s.slug}
                        </div>
                      </div>

                      <p className="text-xs text-[#94a3b8] line-clamp-2">
                        {s.description || 'Gehostete Community-Website auf mich.io Sites.'}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-[11px] text-[#94a3b8] border-t border-white/10 pt-3">
                        <Link
                          href={`/creator/${encodeURIComponent(s.ownerUsername.toLowerCase())}`}
                          className="hover:text-white truncate"
                        >
                          @{s.ownerUsername}
                        </Link>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" /> {s.views || 0}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleLike(s.id)}
                            className={`inline-flex items-center gap-1 cursor-pointer ${liked ? 'text-rose-400' : 'hover:text-white'}`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-400' : ''}`} />
                            {s.likes || 0}
                          </button>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => router.push(`/sites?s=${encodeURIComponent(s.slug)}`)}
                          className="flex-1 py-2 bg-[#66c0f4] hover:bg-[#82cff9] text-[#06101c] font-black text-xs uppercase cursor-pointer inline-flex items-center justify-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Öffnen</span>
                        </button>
                        {s.linkedGameSlug && (
                          <Link
                            href={`/games/${s.linkedGameSlug}`}
                            className="px-3 py-2 bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-xs font-bold"
                            title="Verknüpftes Spiel"
                          >
                            🎮
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          /* MY SITES DASHBOARD */
          !userId ? (
            <div className="bg-[#121c2a] border border-[#2a475e] p-10 text-center space-y-3">
              <h2 className="text-lg font-black text-white">Bitte einloggen</h2>
              <p className="text-xs text-[#94a3b8]">
                Melde dich an, um deine eigenen Websites zu erstellen &amp; zu verwalten.
              </p>
              <Link href="/auth" className="inline-block px-5 py-2.5 bg-[#66c0f4] text-[#06101c] font-black text-xs uppercase">
                Zum Login
              </Link>
            </div>
          ) : mySites.length === 0 ? (
            <div className="bg-[#121c2a] border border-[#2a475e] p-12 text-center space-y-3">
              <div className="text-4xl">🚀</div>
              <h2 className="text-lg font-black text-white">Noch keine eigenen Websites</h2>
              <p className="text-xs text-[#94a3b8]">
                Du hast <strong>{ent.maxSlots}</strong> freie{ent.maxSlots === 1 ? 'n Slot' : ' Slots'} — starte jetzt in 10 Sekunden!
              </p>
              <button
                type="button"
                onClick={openNewEditor}
                className="px-5 py-2.5 bg-[#66c0f4] text-[#06101c] font-black text-xs uppercase cursor-pointer"
              >
                + Erste Website erstellen
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {mySites.map((s) => (
                <div
                  key={s.id}
                  className="bg-[#111b2a] border border-[#2a475e] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-black text-white truncate">{s.title}</span>
                      <span className="font-mono text-[10px] px-2 py-0.5 bg-white/10 text-[#66c0f4]">
                        {s.version}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 border ${
                          s.isPublished
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                            : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                        }`}
                      >
                        {s.isPublished ? 'Online' : 'Entwurf'}
                      </span>
                      {s.maintenance && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-amber-500/20 border border-amber-400 text-amber-200">
                          Wartung
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-[#94a3b8]">
                      /sites?s={s.slug} · {s.sourceType === 'zip' ? `ZIP (${s.zipName})` : 'Live-Code'} · 👁 {s.views || 0} · ❤️ {s.likes || 0}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => router.push(`/sites?s=${encodeURIComponent(s.slug)}`)}
                      className="px-3.5 py-2 bg-[#5c7e10] hover:bg-[#75a114] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Ansehen
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditEditor(s)}
                      className="px-3.5 py-2 bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Bearbeiten
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSite(s)}
                      className="px-3 py-2 bg-rose-950/60 hover:bg-rose-900 border border-rose-400/50 text-rose-200 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* CREATE / EDIT MODAL */}
        {editorOpen && (
          <div className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <form
              onSubmit={handleSaveSite}
              className="w-full max-w-5xl bg-[#0e1522] border border-[#66c0f4]/60 shadow-2xl flex flex-col max-h-[92vh]"
            >
              {/* Modal Header */}
              <div className="px-5 py-3.5 bg-[#09111c] border-b border-[#2a475e] flex items-center justify-between gap-2 shrink-0">
                <div className="font-black text-white text-base">
                  {editingId ? '🛠️ Website bearbeiten' : '🌐 Neue Website auf mich.io Sites'}
                </div>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Editor Tabs */}
              <div className="px-5 py-2.5 bg-[#0c1420] border-b border-[#2a475e] flex flex-wrap gap-2 shrink-0">
                {(
                  [
                    ['templates', 'Vorlagen', Sparkles],
                    ['code', 'Live-Code-Editor', Code2],
                    ['zip', 'ZIP-Upload', UploadCloud],
                    ['settings', 'Einstellungen & Versionen', Wrench],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setEdTab(id)}
                    className={`px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border ${
                      edTab === id
                        ? 'bg-[#66c0f4] text-[#06101c] border-[#66c0f4]'
                        : 'bg-[#121c2a] text-[#cbd5e1] border-[#2a475e]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Modal Body */}
              <div className="p-5 overflow-y-auto flex-1 space-y-5">
                {/* Basic Info Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">Titel *</label>
                    <input
                      type="text"
                      required
                      value={fTitle}
                      onChange={(e) => {
                        setFTitle(e.target.value);
                        if (!editingId) setFSlug(slugifySiteName(e.target.value));
                      }}
                      placeholder="z. B. MineBlock Wiki"
                      className="w-full px-3 py-2 bg-[#070d16] border border-[#2a475e] text-xs text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">URL-Slug *</label>
                    <input
                      type="text"
                      required
                      value={fSlug}
                      onChange={(e) => setFSlug(slugifySiteName(e.target.value))}
                      placeholder="mineblock-wiki"
                      className="w-full px-3 py-2 bg-[#070d16] border border-[#2a475e] font-mono text-xs text-[#66c0f4] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">Kategorie</label>
                    <select
                      value={fCat}
                      onChange={(e) => setFCat(e.target.value as SiteCategory)}
                      className="w-full px-3 py-2 bg-[#070d16] border border-[#2a475e] text-xs text-white outline-none"
                    >
                      {SITE_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>{c.icon} {c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <input
                  type="text"
                  value={fDesc}
                  onChange={(e) => setFDesc(e.target.value)}
                  placeholder="Kurze Beschreibung deiner Website..."
                  className="w-full px-3 py-2 bg-[#070d16] border border-[#2a475e] text-xs text-white outline-none"
                />

                {/* TAB: TEMPLATES */}
                {edTab === 'templates' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SITE_TEMPLATES.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="bg-[#08101c] border border-[#2a475e] hover:border-[#66c0f4] p-4 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{tpl.icon}</span>
                          <div className="font-black text-white text-sm">{tpl.name}</div>
                        </div>
                        <p className="text-xs text-[#94a3b8]">{tpl.desc}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setFSource('code');
                            setFHtml(tpl.html);
                            setFCss(tpl.css);
                            setFJs(tpl.js);
                            setFCat(tpl.category);
                            setFColor(tpl.accentColor);
                            setEdTab('code');
                            notify('ok', `Vorlage „${tpl.name}“ geladen!`);
                          }}
                          className="px-4 py-1.5 bg-[#66c0f4] text-[#06101c] font-black text-[11px] uppercase cursor-pointer"
                        >
                          Vorlage nutzen
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB: CODE EDITOR */}
                {edTab === 'code' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex gap-1">
                        {(['html', 'css', 'js'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => {
                              setFSource('code');
                              setPreviewMode(m);
                            }}
                            className={`px-3 py-1 text-[11px] font-black uppercase cursor-pointer ${
                              previewMode === m ? 'bg-[#66c0f4] text-[#06101c]' : 'bg-[#121c2a] text-[#94a3b8]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={12}
                        value={previewMode === 'html' ? fHtml : previewMode === 'css' ? fCss : fJs}
                        onChange={(e) => {
                          setFSource('code');
                          if (previewMode === 'html') setFHtml(e.target.value);
                          else if (previewMode === 'css') setFCss(e.target.value);
                          else setFJs(e.target.value);
                        }}
                        className="w-full p-3 bg-[#050910] border border-[#2a475e] font-mono text-xs text-emerald-200 outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold uppercase text-[#94a3b8]">Live-Vorschau</div>
                      <iframe
                        srcDoc={livePreviewDoc}
                        title="Vorschau"
                        sandbox="allow-scripts"
                        className="w-full h-[270px] border border-[#2a475e] bg-white"
                      />
                    </div>
                  </div>
                )}

                {/* TAB: ZIP UPLOAD */}
                {edTab === 'zip' && (
                  <div className="space-y-3 bg-[#08101c] border border-[#2a475e] p-5">
                    <div className="text-xs text-[#c7d5e0]">
                      Lade eine statische Website als <strong>.zip</strong> hoch (mit <code className="text-[#66c0f4]">index.html</code>). Dein aktuelles Limit: <strong className="text-[#beee11]">{ent.maxUploadMb} MB</strong>.
                    </div>
                    <label className="flex items-center justify-center gap-2 py-6 border-2 border-dashed border-[#66c0f4]/50 text-[#66c0f4] text-xs font-bold cursor-pointer hover:bg-[#66c0f4]/5">
                      <UploadCloud className="w-5 h-5" />
                      <span>{fZipFile ? fZipFile.name : fZipName || 'Website-ZIP auswählen (.zip)'}</span>
                      <input
                        type="file"
                        accept=".zip"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setFSource('zip');
                            setFZipFile(f);
                            setFZipName(f.name);
                          }
                        }}
                      />
                    </label>
                    <input
                      type="text"
                      value={fZipUrl}
                      onChange={(e) => {
                        setFSource('zip');
                        setFZipUrl(e.target.value);
                      }}
                      placeholder="Oder direkte ZIP-URL einfügen..."
                      className="w-full px-3 py-2 bg-[#050910] border border-[#2a475e] text-xs text-white outline-none"
                    />
                  </div>
                )}

                {/* TAB: SETTINGS & VERSIONS */}
                {edTab === 'settings' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">Version</label>
                        <input
                          type="text"
                          value={fVersion}
                          onChange={(e) => setFVersion(e.target.value)}
                          className="w-full px-3 py-2 bg-[#070d16] border border-[#2a475e] font-mono text-xs text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">Update-Notiz</label>
                        <input
                          type="text"
                          value={fNote}
                          onChange={(e) => setFNote(e.target.value)}
                          placeholder="Was ist neu?"
                          className="w-full px-3 py-2 bg-[#070d16] border border-[#2a475e] text-xs text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#94a3b8] mb-1">Verknüpftes Spiel (Slug)</label>
                        <input
                          type="text"
                          value={fLinkedGame}
                          onChange={(e) => setFLinkedGame(e.target.value)}
                          placeholder="z. B. mineblock"
                          className="w-full px-3 py-2 bg-[#070d16] border border-[#2a475e] font-mono text-xs text-white outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 text-xs text-[#e2e8f0]">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={fPublished} onChange={(e) => setFPublished(e.target.checked)} className="accent-[#66c0f4]" />
                        <span>Öffentlich sichtbar</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={fReqPw} onChange={(e) => setFReqPw(e.target.checked)} className="accent-amber-400" />
                        <span>Passwortschutz</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={fMaint} onChange={(e) => setFMaint(e.target.checked)} className="accent-rose-400" />
                        <span>Wartungsmodus</span>
                      </label>
                      <label className={`inline-flex items-center gap-2 ${ent.canHideBranding ? 'cursor-pointer' : 'opacity-50'}`}>
                        <input
                          type="checkbox"
                          disabled={!ent.canHideBranding}
                          checked={fHideBrand}
                          onChange={(e) => setFHideBrand(e.target.checked)}
                          className="accent-purple-400"
                        />
                        <span>mich.io-Branding ausblenden</span>
                        {!ent.canHideBranding && <Crown className="w-3.5 h-3.5 text-amber-300" />}
                      </label>
                    </div>

                    {fReqPw && (
                      <input
                        type="text"
                        value={fPw}
                        onChange={(e) => setFPw(e.target.value)}
                        placeholder="Passwort für Besucher..."
                        className="w-full max-w-sm px-3 py-2 bg-[#070d16] border border-amber-400/50 text-xs text-white outline-none"
                      />
                    )}
                    {fMaint && (
                      <input
                        type="text"
                        value={fMaintMsg}
                        onChange={(e) => setFMaintMsg(e.target.value)}
                        placeholder="Wartungsmeldung für Besucher..."
                        className="w-full px-3 py-2 bg-[#070d16] border border-rose-400/50 text-xs text-white outline-none"
                      />
                    )}

                    {/* Version Rollback */}
                    {editingId && (sites.find((s) => s.id === editingId)?.history || []).length > 0 && (
                      <div className="bg-[#08101c] border border-[#2a475e] p-3.5 space-y-2">
                        <div className="text-[11px] font-bold uppercase text-[#66c0f4] flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5" /> Versions-Verlauf (1-Klick-Rollback)
                        </div>
                        {(sites.find((s) => s.id === editingId)?.history || []).map((h, i) => (
                          <div key={i} className="flex items-center justify-between text-xs border-t border-white/5 pt-1.5">
                            <span>
                              <strong className="font-mono text-white">{h.version}</strong> — {h.note}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRestoreVersion(i)}
                              className="text-[10px] font-bold text-[#66c0f4] hover:underline cursor-pointer"
                            >
                              Wiederherstellen
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3.5 bg-[#09111c] border-t border-[#2a475e] flex items-center justify-between gap-3 shrink-0">
                <span className="text-[11px] text-[#94a3b8]">
                  Quelle: <strong className="text-white">{fSource === 'zip' ? 'ZIP-Archiv' : 'Live-Code'}</strong>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="px-4 py-2 bg-white/10 text-white text-xs font-bold cursor-pointer"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 bg-[#5c7e10] hover:bg-[#75a114] disabled:opacity-50 text-white text-xs font-black uppercase cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{saving ? 'Veröffentlicht...' : 'Speichern & Live schalten'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
