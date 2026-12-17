'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Snowflake,
  Volume2,
  Shield,
  KeyRound,
  RefreshCw,
  Download,
  Crown,
  Sparkles,
  Check,
  Gamepad2,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';
import { UserSettings, saveUserSettings } from '@/lib/userSettingsStore';
import {
  playCoinSound,
  canClaimMonthlyProLoot,
  claimMonthlyProLoot,
  getExtraGameSlots,
} from '@/lib/coinsStore';
import { FREE_GAME_SLOT_LIMIT } from '@/lib/realMoneyItems';
import { syncStateToSupabaseAccount, exportLocalStateSnapshot } from '@/lib/accountSync';

interface DashboardSettingsTabProps {
  supabase: any;
  username: string;
  gamesCount: number;
  isPro: boolean;
  isVip: boolean;
  settings: UserSettings;
  onSettingsChange: (next: UserSettings) => void;
  onRefreshState: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export default function DashboardSettingsTab({
  supabase,
  username,
  gamesCount,
  isPro,
  isVip,
  settings,
  onSettingsChange,
  onRefreshState,
  onToast,
}: DashboardSettingsTabProps) {
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);
  const [syncingAccount, setSyncingAccount] = useState(false);

  const extraSlots = getExtraGameSlots();
  const maxSlots = isPro || isVip ? Infinity : FREE_GAME_SLOT_LIMIT + extraSlots;
  const canClaimLoot = canClaimMonthlyProLoot();

  const updateSetting = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    const next = saveUserSettings({ [key]: value });
    onSettingsChange(next);
  };

  const handleChangePassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      onToast('error', 'Das neue Passwort muss mindestens 6 Zeichen lang sein.');
      return;
    }
    setChangingPw(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      onToast('success', '🔑 Passwort erfolgreich geändert!');
    } catch (err: any) {
      onToast('error', err?.message || 'Passwort konnte nicht geändert werden.');
    } finally {
      setChangingPw(false);
    }
  };

  const handleManualSync = async () => {
    setSyncingAccount(true);
    await syncStateToSupabaseAccount();
    setSyncingAccount(false);
    onToast('success', '☁️ Konto-Fortschritt (Coins, Trophäen & Slots) mit Supabase synchronisiert!');
  };

  const handleExportBackup = () => {
    const data = exportLocalStateSnapshot();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mich-io-backup-${username || 'user'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('success', '💾 Konto-Backup (.json) heruntergeladen!');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 8-Col Settings */}
      <div className="lg:col-span-8 space-y-6">
        {/* Design, Xmas & Sound */}
        <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-6 space-y-4 shadow-xl">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <Snowflake className="w-5 h-5 text-sky-300" />
            <span>Design, Weihnachts-Effekte &amp; Sound</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center justify-between gap-3 bg-[#0e0e18] border border-white/10 rounded-2xl p-4 cursor-pointer">
              <div>
                <div className="text-xs font-extrabold text-white">❄️ Eis &amp; Xmas-Theme</div>
                <div className="text-[11px] text-zinc-400">Schnee &amp; Lichterkette</div>
              </div>
              <input
                type="checkbox"
                checked={settings.iceAndSnowEnabled}
                onChange={(e) => updateSetting('iceAndSnowEnabled', e.target.checked)}
                className="w-4 h-4 accent-sky-400 cursor-pointer"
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
                onChange={(e) => updateSetting('reducedMotion', e.target.checked)}
                className="w-4 h-4 accent-[#fa5c5c] cursor-pointer"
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
                onChange={(e) => updateSetting('soundEffectsEnabled', e.target.checked)}
                className="w-4 h-4 accent-amber-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Privacy */}
        <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-6 space-y-4 shadow-xl">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <span>Privatsphäre &amp; Sichtbarkeit</span>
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
                  onChange={(e) => updateSetting(item.key, e.target.checked)}
                  className="w-4 h-4 accent-emerald-400 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Security & Backup */}
        <div className="rounded-3xl bg-[#141420]/90 border border-white/10 p-6 space-y-4 shadow-xl">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-amber-300" />
            <span>Konto-Sicherheit &amp; Daten-Backup</span>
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

      {/* Right 4-Col Membership & Slots Bento Card (Premium-Page Style) */}
      <div className="lg:col-span-4 space-y-5">
        <div
          className={`relative overflow-hidden rounded-3xl p-6 shadow-2xl border-2 space-y-4 ${
            isVip
              ? 'bg-gradient-to-b from-[#0b2238] via-[#13182b] to-[#17112b] border-cyan-400/45'
              : isPro
              ? 'bg-gradient-to-b from-[#251b0e] via-[#171422] to-[#141422] border-amber-400/45'
              : 'bg-[#141420]/95 border-white/10'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
              Mitgliedschaft
            </span>
            <span
              className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                isVip
                  ? 'bg-cyan-400/20 text-cyan-200 border-cyan-300/40'
                  : isPro
                  ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                  : 'bg-white/10 text-zinc-300 border-white/15'
              }`}
            >
              {isVip ? '💎 STUDIO VIP AKTIV' : isPro ? '👑 PRO AKTIV' : 'FREE ACCOUNT'}
            </span>
          </div>

          <div>
            <h3 className="text-2xl font-black text-white">
              {isVip ? '💎 Studio VIP / Ultra' : isPro ? '👑 mich.io PRO' : '🎮 Free Creator'}
            </h3>
            <p className="text-xs text-zinc-300 mt-1">
              {isVip
                ? 'Alle Power-Creator Perks, 6 VIP-Themes, Spotlight & ∞ KI-Studio aktiv.'
                : isPro
                ? '2x Trophäen-Coins, +50 🪙 Daily Bonus, ∞ Slots & 3.000 KI-Codes aktiv.'
                : 'Upgrade für unbegrenzte Game-Slots, +50 🪙 Daily Bonus & Pro Analytics.'}
            </p>
          </div>

          {/* Slots Meter */}
          <div className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-zinc-300 flex items-center gap-1.5">
                <Gamepad2 className="w-4 h-4 text-[#fa5c5c]" />
                <span>Entwickler Game-Slots</span>
              </span>
              <span className="font-black text-white">
                {gamesCount} / {maxSlots === Infinity ? '∞' : maxSlots}
              </span>
            </div>
            {maxSlots !== Infinity && (
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#fa5c5c] to-amber-400"
                  style={{ width: `${Math.min(100, Math.round((gamesCount / maxSlots) * 100))}%` }}
                />
              </div>
            )}
            <div className="text-[11px] text-zinc-400">
              {maxSlots === Infinity
                ? 'Unbegrenzte Uploads freigeschaltet ✓'
                : `${FREE_GAME_SLOT_LIMIT} Basis-Slots + ${extraSlots} Extra-Slots`}
            </div>
          </div>

          <ul className="space-y-2 text-xs text-zinc-200 pt-1">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Cloud-Sync &amp; JSON-Backup inklusive</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className={`w-4 h-4 shrink-0 ${isPro || isVip ? 'text-amber-300' : 'text-zinc-600'}`} />
              <span className={isPro || isVip ? '' : 'text-zinc-500'}>
                +50 🪙 Daily &amp; 2x Trophäen-Coins
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Check className={`w-4 h-4 shrink-0 ${isVip ? 'text-cyan-300' : 'text-zinc-600'}`} />
              <span className={isVip ? '' : 'text-zinc-500'}>
                6 VIP-Themes &amp; wöchentlicher Spotlight
              </span>
            </li>
          </ul>

          <div className="space-y-2 pt-2">
            {(isPro || isVip) && (
              <button
                type="button"
                disabled={!canClaimLoot}
                onClick={() => {
                  const res = claimMonthlyProLoot();
                  if (res.success) {
                    onToast(
                      'success',
                      `🎁 Monats-Loot: +${res.coinsAdded} 🪙${res.itemName ? ` & ${res.itemName}` : ''}!`
                    );
                    onRefreshState();
                  } else {
                    onToast('error', res.error || 'Bereits diesen Monat abgeholt.');
                  }
                }}
                className={`w-full py-2.5 rounded-xl text-xs font-black transition-all ${
                  canClaimLoot
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black cursor-pointer hover:brightness-110'
                    : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                }`}
              >
                {canClaimLoot ? '🎁 PRO Monats-Loot abholen' : '🎁 Monats-Loot abgeholt ✓'}
              </button>
            )}

            <Link
              href="/premium"
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-cyan-400 hover:brightness-110 text-black font-black text-xs flex items-center justify-center gap-2 shadow-lg"
            >
              {isVip ? <Sparkles className="w-4 h-4" /> : <Crown className="w-4 h-4" />}
              <span>{isVip ? '💎 Studio VIP verwalten' : '👑 PRO & VIP Pläne ansehen'}</span>
            </Link>

            <Link
              href="/shop"
              className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5 text-amber-300" />
              <span>Extra-Slots &amp; Coins im Shop</span>
            </Link>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sofort aktiv &amp; mit Konto synchronisiert</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
