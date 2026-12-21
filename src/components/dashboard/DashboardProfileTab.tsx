'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  User,
  Image as ImageIcon,
  Palette,
  Globe,
  Share2,
  Code2,
  MessageSquare,
  Save,
  Sparkles,
  Crown,
  ShoppingBag,
  Tv,
  Video,
  Check,
  ExternalLink,
} from 'lucide-react';
import { Profile } from '@/types/database';
import { UserSettings, saveUserSettings } from '@/lib/userSettingsStore';
import {
  SHOP_ITEMS,
  ShopItem,
  equipShopItem,
  getOwnedItemIds,
  getEquippedCosmetics,
} from '@/lib/coinsStore';
import ProfileParticlesOverlay from '@/components/ProfileParticlesOverlay';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';

interface DashboardProfileTabProps {
  supabase: any;
  user: any;
  profile: Profile | null;
  isPro: boolean;
  isVip: boolean;
  settings: UserSettings;
  onSettingsChange: (next: UserSettings) => void;
  onProfileSaved: (updated: Partial<Profile>) => void;
  onRefreshCosmetics: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export default function DashboardProfileTab({
  supabase,
  user,
  profile,
  isPro,
  isVip,
  settings,
  onSettingsChange,
  onProfileSaved,
  onRefreshCosmetics,
  onToast,
}: DashboardProfileTabProps) {
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [website, setWebsite] = useState(profile?.website || '');
  const [twitterUrl, setTwitterUrl] = useState(profile?.twitter_url || '');
  const [githubUrl, setGithubUrl] = useState(profile?.github_url || '');
  const [discordUrl, setDiscordUrl] = useState(profile?.discord_url || '');
  const [bgColor, setBgColor] = useState(profile?.theme_bg_color || '#0f172a');
  const [accentColor, setAccentColor] = useState(profile?.theme_accent_color || '#fa5c5c');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url || null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(profile?.banner_url || null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const ownedIds = getOwnedItemIds();
  const equipped = getEquippedCosmetics();
  const ownedCosmetics = SHOP_ITEMS.filter(
    (item) =>
      (item.type === 'frame' ||
        item.type === 'title' ||
        item.type === 'name_glow' ||
        item.type === 'profile_effect' ||
        item.type === 'sound_pack') &&
      ownedIds.includes(item.id)
  );

  const activeFrame = SHOP_ITEMS.find((i) => i.id === equipped.frameId) || null;
  const activeTitle = SHOP_ITEMS.find((i) => i.id === equipped.titleId) || null;
  const activeGlow = SHOP_ITEMS.find((i) => i.id === equipped.nameGlowId) || null;
  const activeEffect = SHOP_ITEMS.find((i) => i.id === equipped.profileEffectId) || null;

  const isItemEquipped = (item: ShopItem) => {
    if (item.type === 'frame') return equipped.frameId === item.id;
    if (item.type === 'title') return equipped.titleId === item.id;
    if (item.type === 'name_glow') return equipped.nameGlowId === item.id;
    if (item.type === 'profile_effect') return equipped.profileEffectId === item.id;
    if (item.type === 'sound_pack') return equipped.soundPackId === item.id;
    return false;
  };

  const handleEquip = (item: ShopItem) => {
    equipShopItem(item.id);
    onRefreshCosmetics();
    onToast(
      'success',
      isItemEquipped(item)
        ? `„${item.name}“ abgelegt.`
        : `✨ „${item.name}“ ausgerüstet!`
    );
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarUrl(URL.createObjectURL(file));
    }
  };

  const handleBannerSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBannerFile(file);
      setBannerUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      let finalAvatarUrl = profile?.avatar_url || null;
      let finalBannerUrl = profile?.banner_url || null;

      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop();
        const avatarPath = `${user.id}/avatar-${Date.now()}.${ext}`;
        const { error: avErr } = await supabase.storage
          .from('game-media')
          .upload(avatarPath, avatarFile, { upsert: true });
        if (avErr) throw avErr;
        const { data: urlData } = supabase.storage.from('game-media').getPublicUrl(avatarPath);
        finalAvatarUrl = urlData.publicUrl;
      }

      if (bannerFile) {
        const ext = bannerFile.name.split('.').pop();
        const bannerPath = `${user.id}/banner-${Date.now()}.${ext}`;
        const { error: banErr } = await supabase.storage
          .from('game-media')
          .upload(bannerPath, bannerFile, { upsert: true });
        if (banErr) throw banErr;
        const { data: urlData } = supabase.storage.from('game-media').getPublicUrl(bannerPath);
        finalBannerUrl = urlData.publicUrl;
      }

      const patch = {
        display_name: displayName,
        bio,
        website,
        twitter_url: twitterUrl,
        github_url: githubUrl,
        discord_url: discordUrl,
        theme_bg_color: bgColor,
        theme_accent_color: accentColor,
        avatar_url: finalAvatarUrl,
        banner_url: finalBannerUrl,
      };

      const { error: updateErr } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', user.id);

      if (updateErr) throw updateErr;

      const savedSettings = saveUserSettings(settings);
      onSettingsChange(savedSettings);
      await syncStateToSupabaseAccount();
      onProfileSaved(patch);
      setAvatarFile(null);
      setBannerFile(null);
      onToast('success', '✅ Profil-Design & Creator-Infos erfolgreich gespeichert!');
    } catch (err: any) {
      onToast('error', err?.message || 'Profil konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 8-Col Editor */}
      <div className="lg:col-span-8 space-y-6">
        {/* Cosmetics Wardrobe */}
        <div className="rounded-3xl bg-[#141420]/90 border border-amber-400/20 p-6 space-y-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span>Deine Cosmetics &amp; Profil-Look</span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Rüste deine gekauften Rahmen, Titel &amp; Leucht-Namen direkt hier aus.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-black transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Mehr im Shop</span>
            </Link>
          </div>

          {ownedCosmetics.length === 0 ? (
            <div className="rounded-2xl bg-black/30 border border-white/10 p-5 text-center space-y-2">
              <p className="text-xs text-zinc-400">
                Du hast noch keine Cosmetics freigeschaltet. Hol dir Rahmen, Leucht-Namen &amp; Titel im Shop!
              </p>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-black"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Zum MichCoins-Shop</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {ownedCosmetics.map((item) => {
                const active = isItemEquipped(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleEquip(item)}
                    className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-amber-400/15 border-amber-400/50 shadow-lg shadow-amber-400/10'
                        : 'bg-[#0e0e18] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl shrink-0">{item.icon}</span>
                      <div className="min-w-0">
                        <div className={`text-xs font-black truncate ${item.glowClass || 'text-white'}`}>
                          {item.name}
                        </div>
                        <div className="text-[10px] text-zinc-400 uppercase font-bold">
                          {item.type === 'frame'
                            ? 'Rahmen'
                            : item.type === 'title'
                            ? 'Titel'
                            : item.type === 'name_glow'
                            ? 'Name-Glow'
                            : item.type === 'profile_effect'
                            ? 'Profil-Effekt'
                            : 'Sound-Pack'}
                        </div>
                      </div>
                    </div>
                    {active && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black shrink-0 inline-flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Aktiv
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Visual Branding */}
        <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-6 space-y-5 shadow-xl">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[#fa5c5c]" />
            <span>Visual Branding (Banner &amp; Avatar)</span>
          </h2>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Profil-Banner
            </label>
            <div className="w-full h-36 rounded-2xl bg-[#0e0e18] border border-dashed border-white/15 overflow-hidden relative flex items-center justify-center">
              {bannerUrl ? (
                <img src={bannerUrl} alt="Banner Preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs text-zinc-500">Kein Banner hochgeladen</span>
              )}
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handleBannerSelect}
              className="mt-2.5 block w-full text-xs text-zinc-400 file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#fa5c5c]/15 file:text-[#fa5c5c] hover:file:bg-[#fa5c5c]/25 cursor-pointer"
            />
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-[#0e0e18] border border-dashed border-white/15 overflow-hidden flex items-center justify-center shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar Preview" className="w-full h-full object-cover" />
              ) : (
                <User className="w-7 h-7 text-zinc-600" />
              )}
            </div>
            <div className="flex-1 w-full">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Profil-Avatar
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarSelect}
                className="block w-full text-xs text-zinc-400 file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#fa5c5c]/15 file:text-[#fa5c5c] hover:file:bg-[#fa5c5c]/25 cursor-pointer"
              />
              <span className="text-[11px] text-zinc-500 mt-1 block">
                Quadratisches Bild (PNG, JPG oder WebP).
              </span>
            </div>
          </div>
        </div>

        {/* Creator Info & Theme Colors */}
        <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-6 space-y-5 shadow-xl">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <User className="w-5 h-5 text-[#fa5c5c]" />
            <span>Creator-Infos &amp; Profil-Farben</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Anzeigename
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="z. B. Tim Dev Studio"
                className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Benutzername (Fest)
              </label>
              <input
                type="text"
                disabled
                value={profile?.username || ''}
                className="w-full bg-[#0e0e18]/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Bio / Über dich
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Erzähle Spielern von deinen Projekten, Engines und Lieblingsspielen..."
              className="w-full bg-[#0e0e18] border border-white/10 rounded-xl p-3.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c] leading-relaxed"
            />
          </div>

          <div className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-zinc-400" />
                <span>Hintergrundfarbe</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-10 h-10 rounded-lg border-0 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="flex-1 bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#fa5c5c]" />
                <span>Akzentfarbe</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-10 h-10 rounded-lg border-0 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="flex-1 bg-[#0e0e18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Social Links */}
        <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-6 space-y-4 shadow-xl">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#fa5c5c]" />
            <span>Links &amp; Socials</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#fa5c5c]" /> Website
              </label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://mywebsite.com"
                className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-sky-400" /> Twitter / X
              </label>
              <input
                type="text"
                value={twitterUrl}
                onChange={(e) => setTwitterUrl(e.target.value)}
                placeholder="https://x.com/username"
                className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-zinc-300" /> GitHub
              </label>
              <input
                type="text"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-400" /> Discord
              </label>
              <input
                type="text"
                value={discordUrl}
                onChange={(e) => setDiscordUrl(e.target.value)}
                placeholder="https://discord.gg/yourserver"
                className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-red-400" /> YouTube
              </label>
              <input
                type="text"
                value={settings.youtubeUrl}
                onChange={(e) =>
                  onSettingsChange({ ...settings, youtubeUrl: e.target.value })
                }
                placeholder="https://youtube.com/@channel"
                className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <Tv className="w-3.5 h-3.5 text-purple-400" /> Twitch
              </label>
              <input
                type="text"
                value={settings.twitchUrl}
                onChange={(e) =>
                  onSettingsChange({ ...settings, twitchUrl: e.target.value })
                }
                placeholder="https://twitch.tv/username"
                className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Right 4-Col Sticky Live Preview & Save */}
      <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
        <div className="rounded-3xl border border-white/10 bg-[#141420]/95 overflow-hidden shadow-2xl">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-zinc-400">
              Live Profil-Vorschau
            </span>
            {profile?.username && (
              <Link
                href={`/creator/${profile.username}`}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:underline"
              >
                <span>Öffnen</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            )}
          </div>

          <div style={{ backgroundColor: bgColor }} className="p-4">
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#11111a]/90">
              <ProfileParticlesOverlay effectKind={activeEffect?.effectKind} />
              <div className="h-24 bg-[#1a1a28] relative z-10">
                {bannerUrl && (
                  <img src={bannerUrl} alt="Banner" className="w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#11111a] via-transparent to-transparent" />
              </div>

              <div className="px-4 pb-4 -mt-8 relative z-10 space-y-2.5">
                <div
                  className={`w-16 h-16 rounded-2xl bg-[#222234] overflow-hidden flex items-center justify-center ${
                    activeFrame?.frameClass || 'border-2 border-white/20'
                  }`}
                >
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-7 h-7 text-zinc-400" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-base font-black ${activeGlow?.glowClass || 'text-white'}`}>
                      {displayName || profile?.username || 'Dein Name'}
                    </span>
                    {isVip ? (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-400 text-black inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> VIP
                      </span>
                    ) : isPro ? (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-black inline-flex items-center gap-1">
                        <Crown className="w-3 h-3" /> PRO
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-amber-300 font-bold">
                    {activeTitle ? `${activeTitle.icon} ${activeTitle.name}` : `@${profile?.username || 'creator'}`}
                  </p>
                </div>

                {bio && (
                  <p className="text-xs text-zinc-300 line-clamp-3 leading-relaxed">{bio}</p>
                )}

                <div className="pt-1 flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full border border-white/20"
                    style={{ backgroundColor: accentColor }}
                  />
                  <span className="text-[10px] text-zinc-400 font-semibold">
                    Akzent: {accentColor}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 border-t border-white/10 space-y-3">
            <button
              type="submit"
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#fa5c5c] to-amber-500 hover:brightness-110 text-white py-3 rounded-xl font-black text-sm shadow-xl shadow-[#fa5c5c]/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Speichere...' : 'Profil-Änderungen speichern'}</span>
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
