'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Profile } from '@/types/database';
import {
  User,
  Image as ImageIcon,
  Palette,
  Globe,
  Share2,
  Code2,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Sparkles,
  Snowflake,
  Volume2,
  Shield,
  KeyRound,
  Download,
  RefreshCw,
  Tv,
  Video,
  Crown,
  Save,
  ArrowLeft,
  ShoppingBag,
  UploadCloud,
} from 'lucide-react';
import Link from 'next/link';
import { getUserSettings, saveUserSettings, UserSettings } from '@/lib/userSettingsStore';
import {
  getEquippedFrameItem,
  getEquippedTitleItem,
  getEquippedNameGlowItem,
  playCoinSound,
} from '@/lib/coinsStore';
import { isPremiumUser } from '@/lib/premiumStore';
import { syncStateToSupabaseAccount, exportLocalStateSnapshot } from '@/lib/accountSync';

export default function ProfileSettingsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form Fields
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [website, setWebsite] = useState('');
  const [twitterUrl, setTwitterUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [discordUrl, setDiscordUrl] = useState('');

  // Colors
  const [bgColor, setBgColor] = useState('#0f172a');
  const [accentColor, setAccentColor] = useState('#fa5c5c');

  // Media
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);

  // Extended Settings & Security
  const [settings, setSettings] = useState<UserSettings>(() => getUserSettings());
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);
  const [syncingAccount, setSyncingAccount] = useState(false);
  const [equippedFrameClass, setEquippedFrameClass] = useState<string>('');
  const [equippedGlowClass, setEquippedGlowClass] = useState<string>('');
  const [equippedTitleName, setEquippedTitleName] = useState<string | null>(null);
  const [isPro, setIsPro] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setSettings(getUserSettings());
        const f = getEquippedFrameItem();
        const g = getEquippedNameGlowItem();
        const t = getEquippedTitleItem();
        setEquippedFrameClass(f?.frameClass || '');
        setEquippedGlowClass(g?.glowClass || '');
        setEquippedTitleName(t ? `${t.icon} ${t.name}` : null);
        setIsPro(isPremiumUser());
        setLoading(false);
        return;
      }

      setUser(user);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileData) {
        setProfile(profileData as Profile);
        setDisplayName(profileData.display_name || '');
        setBio(profileData.bio || '');
        setWebsite(profileData.website || '');
        setTwitterUrl(profileData.twitter_url || '');
        setGithubUrl(profileData.github_url || '');
        setDiscordUrl(profileData.discord_url || '');
        setBgColor(profileData.theme_bg_color || '#0f172a');
        setAccentColor(profileData.theme_accent_color || '#fa5c5c');
        setAvatarUrl(profileData.avatar_url || null);
        setBannerUrl(profileData.banner_url || null);
      }

      setSettings(getUserSettings());
      const f = getEquippedFrameItem();
      const g = getEquippedNameGlowItem();
      const t = getEquippedTitleItem();
      setEquippedFrameClass(f?.frameClass || '');
      setEquippedGlowClass(g?.glowClass || '');
      setEquippedTitleName(t ? `${t.icon} ${t.name}` : null);
      setIsPro(isPremiumUser());

      setLoading(false);
    }

    loadProfile();
  }, [supabase]);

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
    setError(null);
    setStatusMessage('Profil wird gespeichert...');

    try {
      let finalAvatarUrl = profile?.avatar_url || null;
      let finalBannerUrl = profile?.banner_url || null;

      if (avatarFile) {
        setStatusMessage('Avatar wird hochgeladen...');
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
        setStatusMessage('Banner wird hochgeladen...');
        const ext = bannerFile.name.split('.').pop();
        const bannerPath = `${user.id}/banner-${Date.now()}.${ext}`;
        const { error: banErr } = await supabase.storage
          .from('game-media')
          .upload(bannerPath, bannerFile, { upsert: true });

        if (banErr) throw banErr;

        const { data: urlData } = supabase.storage.from('game-media').getPublicUrl(bannerPath);
        finalBannerUrl = urlData.publicUrl;
      }

      setStatusMessage('Daten werden aktualisiert...');
      const { error: updateErr } = await supabase
        .from('profiles')
        .update({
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
        })
        .eq('id', user.id);

      if (updateErr) throw updateErr;

      saveUserSettings(settings);
      await syncStateToSupabaseAccount();

      setStatusMessage('Profil & Einstellungen erfolgreich gespeichert!');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Profil konnte nicht aktualisiert werden.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      setError('Das neue Passwort muss mindestens 6 Zeichen lang sein.');
      return;
    }
    setChangingPw(true);
    setError(null);
    try {
      const { error: pwErr } = await supabase.auth.updateUser({ password: newPassword });
      if (pwErr) throw pwErr;
      setNewPassword('');
      setStatusMessage('🔑 Passwort erfolgreich geändert!');
      setTimeout(() => setStatusMessage(null), 3500);
    } catch (err: any) {
      setError(err.message || 'Passwort konnte nicht geändert werden.');
    } finally {
      setChangingPw(false);
    }
  };

  const handleManualSync = async () => {
    setSyncingAccount(true);
    await syncStateToSupabaseAccount();
    setSyncingAccount(false);
    setStatusMessage('☁️ Konto-Fortschritt (Coins, Trophäen & Slots) mit Supabase synchronisiert!');
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleExportBackup = () => {
    const data = exportLocalStateSnapshot();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mich-io-backup-${profile?.username || 'user'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('💾 Konto-Backup als JSON heruntergeladen!');
    setTimeout(() => setStatusMessage(null), 3000);
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-zinc-400">
        Lade Einstellungen...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-[#141422] border border-white/10 rounded-3xl text-center shadow-2xl">
        <User className="w-12 h-12 text-[#fa5c5c] mx-auto mb-4" />
        <h2 className="text-xl font-black text-white mb-2">Bitte anmelden</h2>
        <p className="text-sm text-zinc-400 mb-6">
          Melde dich an, um dein Creator-Profil und deine Einstellungen zu bearbeiten.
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6">
      {/* Top Bento Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#181828] via-[#12121d] to-[#1a111a] border border-white/10 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-white bg-white/[0.04] border border-white/10 px-3 py-1.5 rounded-xl transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Startseite</span>
              </Link>
              <Link
                href="/dashboard/upload"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.04] border border-white/10 px-3 py-1.5 rounded-xl transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5 text-[#fa5c5c]" />
                <span>Entwickler-Studio</span>
              </Link>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 hover:text-sky-200 bg-sky-400/10 border border-sky-400/25 px-3 py-1.5 rounded-xl transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Cosmetics-<span className="line-through opacity-75">Shop</span></span>
              </Link>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight flex items-center gap-3 pt-1">
              <Sparkles className="w-7 h-7 text-[#fa5c5c] shrink-0" />
              <span>Einstellungen & Creator-Profil</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl">
              Passe dein öffentliches Profil, Farben, Social Links, Weihnachts-Effekte, Privatsphäre und Konto-Sicherheit zentral an.
            </p>
          </div>

          {profile?.username && (
            <Link
              href={`/creator/${profile.username}`}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-white/15 transition-all shrink-0 self-start lg:self-auto"
            >
              <span>Öffentliches Profil ansehen</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Section Quick-Jump Pills */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap gap-2 text-xs font-bold">
          {[
            { href: '#branding', label: '1. Branding' },
            { href: '#info', label: '2. Profil-Infos' },
            { href: '#colors', label: '3. Farben' },
            { href: '#socials', label: '4. Socials' },
            { href: '#effects', label: '5. Design & Sound' },
            { href: '#privacy', label: '6. Privatsphäre' },
            { href: '#security', label: '7. Sicherheit & Backup' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition-colors"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-300 text-sm font-semibold flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Visual Branding */}
          <div id="branding" className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-5 shadow-xl">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#fa5c5c]" />
              <span>1. Visual Branding (Avatar & Banner)</span>
            </h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
                Profil-Banner (Header-Bild)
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
              <div className="w-24 h-24 rounded-2xl bg-[#0e0e18] border border-dashed border-white/15 overflow-hidden flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar Preview" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8 text-zinc-600" />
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
                  Quadratisches Bild (z. B. 256×256). PNG, JPG oder WebP.
                </span>
              </div>
            </div>
          </div>

          {/* 2. Creator Information */}
          <div id="info" className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <User className="w-5 h-5 text-[#fa5c5c]" />
              <span>2. Creator-Informationen</span>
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
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Erzähle Spielern von deinen Projekten, Engines und Lieblingsspielen..."
                className="w-full bg-[#0e0e18] border border-white/10 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-[#fa5c5c] leading-relaxed"
              />
            </div>
          </div>

          {/* 3. Theme Colors */}
          <div id="colors" className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#fa5c5c]" />
              <span>3. Profil-Theme & Farben</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Hintergrundfarbe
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
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Akzentfarbe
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

          {/* 4. Links & Socials */}
          <div id="socials" className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#fa5c5c]" />
              <span>4. Links & Socials</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#fa5c5c]" /> Website / Portfolio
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
                  <Share2 className="w-3.5 h-3.5 text-sky-400" /> Twitter / X URL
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
                  <Code2 className="w-3.5 h-3.5 text-zinc-300" /> GitHub URL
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
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-400" /> Discord Server / Handle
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
                  <Video className="w-3.5 h-3.5 text-red-400" /> YouTube Kanal
                </label>
                <input
                  type="text"
                  value={settings.youtubeUrl}
                  onChange={(e) => setSettings((s) => ({ ...s, youtubeUrl: e.target.value }))}
                  placeholder="https://youtube.com/@channel"
                  className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                  <Tv className="w-3.5 h-3.5 text-purple-400" /> Twitch Kanal
                </label>
                <input
                  type="text"
                  value={settings.twitchUrl}
                  onChange={(e) => setSettings((s) => ({ ...s, twitchUrl: e.target.value }))}
                  placeholder="https://twitch.tv/username"
                  className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                />
              </div>
            </div>
          </div>

          {/* 5. Design, Weihnachts-Effekte & Sound */}
          <div id="effects" className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Snowflake className="w-5 h-5 text-sky-300" />
              <span>5. Design, Weihnachts-Effekte & Sound</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-center justify-between gap-3 bg-[#0e0e18] border border-white/10 rounded-2xl p-4 cursor-pointer">
                <div>
                  <div className="text-xs font-extrabold text-white">❄️ Eis & Xmas-Theme</div>
                  <div className="text-[11px] text-zinc-400">Schnee & Lichterkette</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.iceAndSnowEnabled}
                  onChange={(e) => {
                    const next = saveUserSettings({ iceAndSnowEnabled: e.target.checked });
                    setSettings(next);
                  }}
                  className="w-4 h-4 accent-sky-400"
                />
              </label>

              <label className="flex items-center justify-between gap-3 bg-[#0e0e18] border border-white/10 rounded-2xl p-4 cursor-pointer">
                <div>
                  <div className="text-xs font-extrabold text-white">✨ Animationen reduzieren</div>
                  <div className="text-[11px] text-zinc-400">Ruhigere Übergänge</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.reducedMotion}
                  onChange={(e) => {
                    const next = saveUserSettings({ reducedMotion: e.target.checked });
                    setSettings(next);
                  }}
                  className="w-4 h-4 accent-[#fa5c5c]"
                />
              </label>

              <div className="flex items-center justify-between gap-3 bg-[#0e0e18] border border-white/10 rounded-2xl p-4">
                <div>
                  <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                    <span>Sound-Effekte</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => playCoinSound()}
                    className="text-[11px] text-amber-300 hover:underline cursor-pointer"
                  >
                    Test-Sound abspielen
                  </button>
                </div>
                <input
                  type="checkbox"
                  checked={settings.soundEffectsEnabled}
                  onChange={(e) => {
                    const next = saveUserSettings({ soundEffectsEnabled: e.target.checked });
                    setSettings(next);
                  }}
                  className="w-4 h-4 accent-amber-400 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 6. Privatsphäre */}
          <div id="privacy" className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <span>6. Privatsphäre & Sichtbarkeit</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  key: 'showTrophyShowcase' as const,
                  title: '🏆 Trophäen öffentlich',
                  desc: 'Vitrine auf Profilseite zeigen',
                },
                {
                  key: 'hidePlaytime' as const,
                  title: '⏱️ Spielzeit verbergen',
                  desc: 'Gespielte Stunden privat halten',
                },
                {
                  key: 'showOnlineStatus' as const,
                  title: '🟢 Online-Status zeigen',
                  desc: 'Aktivität für andere sichtbar',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-3 bg-[#0e0e18] border border-white/10 rounded-2xl p-4 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-extrabold text-white">{item.title}</div>
                    <div className="text-[11px] text-zinc-400">{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings[item.key]}
                    onChange={(e) => {
                      const next = saveUserSettings({ [item.key]: e.target.checked });
                      setSettings(next);
                    }}
                    className="w-4 h-4 accent-emerald-400"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* 7. Sicherheit & Backup */}
          <div id="security" className="bg-[#141422]/90 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-amber-300" />
              <span>7. Konto-Sicherheit & Daten-Backup</span>
            </h2>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Neues Passwort festlegen
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mindestens 6 Zeichen..."
                  className="w-full bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <button
                type="button"
                onClick={handleChangePassword}
                disabled={changingPw}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs cursor-pointer disabled:opacity-50"
              >
                {changingPw ? 'Speichere...' : 'Passwort ändern'}
              </button>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleManualSync}
                disabled={syncingAccount}
                className="px-4 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingAccount ? 'animate-spin' : ''}`} />
                <span>Fortschritt mit Supabase syncen</span>
              </button>

              <button
                type="button"
                onClick={handleExportBackup}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Konto-Backup (.json)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Sticky Live Preview & Save Sidebar */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div className="rounded-3xl border border-white/10 bg-[#141422]/90 overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-zinc-400">
                Live Profil-Vorschau
              </span>
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: accentColor }}
                title="Akzentfarbe"
              />
            </div>

            <div style={{ backgroundColor: bgColor }} className="p-4">
              <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#11111a]/90">
                <div className="h-24 bg-[#1a1a28] relative">
                  {bannerUrl && (
                    <img src={bannerUrl} alt="Banner" className="w-full h-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#11111a] via-transparent to-transparent" />
                </div>

                <div className="px-4 pb-4 -mt-8 relative z-10 space-y-2.5">
                  <div
                    className={`w-16 h-16 rounded-2xl bg-[#222234] overflow-hidden flex items-center justify-center ${
                      equippedFrameClass || 'border-2 border-white/20'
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
                      <span className={`text-base font-black ${equippedGlowClass || 'text-white'}`}>
                        {displayName || profile?.username || 'Dein Name'}
                      </span>
                      {isPro && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-black inline-flex items-center gap-1">
                          <Crown className="w-3 h-3" /> PRO
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      {equippedTitleName || `@${profile?.username || 'creator'}`}
                    </p>
                  </div>

                  {bio && (
                    <p className="text-xs text-zinc-300 line-clamp-3 leading-relaxed">
                      {bio}
                    </p>
                  )}

                  <div className="pt-2">
                    <Link
                      href="/shop"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300 hover:underline"
                    >
                      Cosmetics im <span className="line-through opacity-75">Shop</span> ändern →
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-white/10 space-y-3">
              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 bg-[#fa5c5c] hover:bg-[#e04848] text-white py-3 rounded-xl font-black text-sm shadow-xl shadow-[#fa5c5c]/25 transition-all cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Speichere...' : 'Änderungen speichern'}</span>
              </button>
              <p className="text-[11px] text-zinc-500 text-center">
                Einstellungen für Design, Sound & Privatsphäre werden sofort übernommen.
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
