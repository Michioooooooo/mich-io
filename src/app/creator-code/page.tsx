'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ScrambleText from '@/components/ScrambleText';
import { createClient } from '@/lib/supabase/client';
import {
  CreatorCodeRecord,
  CREATOR_SHARE_PERCENT,
  DEFAULT_DOUBLE_CREATOR_EVENT,
  fetchDoubleCreatorEvent,
  getEffectiveCreatorSharePercent,
  isChristmasCreatorShareActive,
  isDoubleCreatorEventActive,
  fetchMyCreatorCode,
  claimCreatorEarnedCoins,
  toggleMyCreatorCodeActive,
  fetchCreatorCodeLeaderboard,
  type DoubleCreatorEventConfig,
} from '@/lib/creatorCodeStore';
import { getCoinsBalance } from '@/lib/coinsStore';
import {
  Heart,
  Copy,
  Check,
  Coins,
  Users,
  ShoppingBag,
  Sparkles,
  ArrowLeft,
  Loader2,
  Power,
  Trophy,
  Share2,
  Megaphone,
  ExternalLink,
  Percent,
  ShieldCheck,
} from 'lucide-react';

export default function CreatorCodeDashboardPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [creatorCode, setCreatorCode] = useState<CreatorCodeRecord | null>(null);
  const [leaderboard, setLeaderboard] = useState<CreatorCodeRecord[]>([]);
  const [walletCoins, setWalletCoins] = useState(0);
  const [togglingActive, setTogglingActive] = useState(false);
  const [claimingCoins, setClaimingCoins] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [creatorEvent, setCreatorEvent] = useState<DoubleCreatorEventConfig>(
    DEFAULT_DOUBLE_CREATOR_EVENT
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const [{ data: authData }, board, dcEvent] = await Promise.all([
        supabase.auth.getUser(),
        fetchCreatorCodeLeaderboard(supabase, 10),
        fetchDoubleCreatorEvent(supabase),
      ]);
      setCreatorEvent(dcEvent);
      const currentUser = authData?.user || null;
      setUser(currentUser);
      setLeaderboard(board);
      setWalletCoins(getCoinsBalance());

      if (currentUser) {
        const record = await fetchMyCreatorCode(supabase, currentUser.id);
        setCreatorCode(record);
      } else {
        setCreatorCode(null);
      }
    } catch {
      setCreatorCode(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const syncCoins = () => setWalletCoins(getCoinsBalance());
    const onEventUpdate = (e: Event) => {
      const detail = (e as CustomEvent<DoubleCreatorEventConfig>).detail;
      if (detail) setCreatorEvent(detail);
      else fetchDoubleCreatorEvent(supabase).then(setCreatorEvent);
    };
    window.addEventListener('mich-coins-updated', syncCoins);
    window.addEventListener('mich-creator-event-updated', onEventUpdate);
    return () => {
      window.removeEventListener('mich-coins-updated', syncCoins);
      window.removeEventListener('mich-creator-event-updated', onEventUpdate);
    };
  }, []);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleClaim = async () => {
    if (!creatorCode || creatorCode.earned_coins <= 0 || claimingCoins) return;
    setClaimingCoins(true);
    setFeedback(null);
    const res = await claimCreatorEarnedCoins(supabase, creatorCode);
    if (res.success) {
      setCreatorCode((prev) => (prev ? { ...prev, earned_coins: 0 } : prev));
      setWalletCoins(getCoinsBalance());
      setFeedback({
        type: 'success',
        text: `🪙 +${res.coinsClaimed} MichCoins erfolgreich auf dein Konto ausgezahlt!`,
      });
    } else {
      setFeedback({
        type: 'error',
        text: 'Aktuell sind keine abholbereiten Coins vorhanden.',
      });
    }
    setClaimingCoins(false);
  };

  const handleToggleActive = async () => {
    if (!creatorCode || togglingActive) return;
    setTogglingActive(true);
    setFeedback(null);
    const res = await toggleMyCreatorCodeActive(supabase, creatorCode);
    if (res.success) {
      setCreatorCode((prev) => (prev ? { ...prev, is_active: res.is_active } : prev));
      setFeedback({
        type: 'success',
        text: res.is_active
          ? `✅ Dein Creator-Code "${creatorCode.code}" ist jetzt AKTIV.`
          : `⏸️ Dein Creator-Code "${creatorCode.code}" wurde pausiert.`,
      });
    } else {
      setFeedback({
        type: 'error',
        text: 'Status konnte nicht geändert werden.',
      });
    }
    setTogglingActive(false);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 flex flex-col items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="w-8 h-8 animate-spin text-pink-400" />
        <p className="text-sm font-bold">Lade Creator-Code Dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="rounded-3xl bg-[#12121e]/95 border border-pink-400/25 p-8 space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-pink-500/15 border border-pink-400/30 text-pink-400 flex items-center justify-center mx-auto">
            <Heart className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-white">Creator-Code Dashboard</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Melde dich an, um deinen persönlichen Support-a-Creator Code, Unterstützer-Statistiken und verdiente MichCoins zu verwalten.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/auth"
              className="px-6 py-3 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-black text-xs transition-colors"
            >
              Jetzt anmelden
            </Link>
            <Link
              href="/shop"
              className="px-5 py-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 font-bold text-xs transition-colors"
            >
              Zum Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const shopShareUrl = creatorCode
    ? `https://michioooooooo.github.io/mich-io/shop/?creator=${encodeURIComponent(creatorCode.code)}`
    : '';
  const proShareUrl = creatorCode
    ? `https://michioooooooo.github.io/mich-io/premium/?creator=${encodeURIComponent(creatorCode.code)}`
    : '';

  const promoTemplates = creatorCode
    ? [
        {
          id: 'short',
          label: 'Kurz-Text (TikTok / YouTube Shorts / Bio)',
          text: `Unterstütze mich kostenlos auf mich.io mit Creator-Code "${creatorCode.code}" im Shop! ❤️ ${shopShareUrl}`,
        },
        {
          id: 'discord',
          label: 'Discord / Community-Post',
          text: `🌟 **Support-a-Creator auf mich.io**\nWenn du mich kostenlos unterstützen willst, trage einfach meinen Code **${creatorCode.code}** im mich.io Shop ein (14 Tage aktiv)!\n👉 ${shopShareUrl}`,
        },
      ]
    : [];

  return (
    <div className="mich-arcade-cc max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6 bg-[#060608] bg-[radial-gradient(#ffffff16_1px,transparent_1px)] [background-size:20px_20px]">
      <style>{`
        .mich-arcade-cc .rounded-3xl,
        .mich-arcade-cc .rounded-2xl,
        .mich-arcade-cc .rounded-xl,
        .mich-arcade-cc .rounded-lg,
        .mich-arcade-cc .rounded-full {
          border-radius: 2px !important;
        }
      `}</style>

      {/* Neo-Brutalist Support-a-Creator Hero Header */}
      <div className="overflow-hidden bg-[#0b0b0f] border-[3px] border-white shadow-[8px_8px_0_0_#f472b6]">
        <div className="h-3 w-full bg-[repeating-linear-gradient(45deg,#f472b6,#f472b6_12px,#09090b_12px,#09090b_24px)] border-b-2 border-white" />
        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-black bg-[#facc15] hover:bg-white border-2 border-white px-3 py-1.5 shadow-[3px_3px_0_0_#fff] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>DASHBOARD</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#f472b6] border-2 border-white text-black text-[11px] font-black uppercase tracking-widest">
                <Heart className="w-3.5 h-3.5 fill-black" />
                <span>// SUPPORT_A_CREATOR</span>
              </span>
              {creatorCode && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-black uppercase border-2 border-white ${
                    creatorCode.is_active
                      ? 'bg-[#4ade80] text-black'
                      : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {creatorCode.is_active ? '● LIVE' : '⏸ PAUSED'}
                </span>
              )}
            </div>

            <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter text-white leading-none">
              <ScrambleText text="CREATOR-CODE" /> <span className="text-[#f472b6]"><ScrambleText text="CENTER" speedMs={34} /></span>
            </h1>
            <p className="font-mono text-xs sm:text-sm text-zinc-300 border-l-4 border-[#f472b6] pl-3 max-w-2xl leading-relaxed">
              Verfolge Unterstützer, Käufe &amp; Auszahlungen ({getEffectiveCreatorSharePercent(creatorEvent)} % Anteil pro Kauf
              {isChristmasCreatorShareActive() ? ' · 🎄 XMAS 100 % BIS 24.12. 23:59' : ''}
              {isDoubleCreatorEventActive(creatorEvent) ? ` · ⚡ ${creatorEvent.title} (${creatorEvent.multiplier}×)` : ''}).
            </p>
          </div>

          {creatorCode && (
            <div className="lg:min-w-[310px] bg-black border-[3px] border-[#f472b6] shadow-[5px_5px_0_0_#facc15] p-4 sm:p-5 space-y-3 shrink-0 font-mono">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                  Dein persönlicher Code
                </span>
                <span className="text-xs font-bold text-amber-300">
                  Konto: {walletCoins.toLocaleString('de-DE')} 🪙
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 bg-[#12121e] border border-white/10 rounded-xl px-4 py-2.5">
                <span className="font-mono text-xl sm:text-2xl font-black tracking-wider text-pink-300">
                  {creatorCode.code}
                </span>
                <button
                  type="button"
                  onClick={() => copyText('code', creatorCode.code)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/30 text-pink-200 text-xs font-bold cursor-pointer transition-colors"
                >
                  {copiedKey === 'code' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Kopiert</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Kopieren</span>
                    </>
                  )}
                </button>
              </div>
              <button
                type="button"
                disabled={togglingActive}
                onClick={handleToggleActive}
                className={`w-full py-2 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                  creatorCode.is_active
                    ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-zinc-200'
                    : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-400/40 text-black'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>
                  {creatorCode.is_active ? 'Code vorübergehend pausieren' : 'Code wieder aktivieren'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
              : 'bg-red-500/15 border-red-400/35 text-red-200'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {!creatorCode ? (
        <div className="rounded-3xl bg-[#12121e]/95 border border-white/10 p-8 sm:p-10 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-pink-500/15 border border-pink-400/30 text-pink-300 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Noch kein eigener Creator-Code verknüpft
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl mx-auto leading-relaxed">
            Für deinen Account wurde noch kein Code in der Tabelle <code className="text-pink-300">creator_codes</code> hinterlegt. Sobald ein Admin deinen Wunsch-Code freischaltet, erscheinen hier alle Statistiken, Auszahlungen und Promo-Links.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/shop"
              className="px-5 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white text-xs font-black inline-flex items-center gap-2 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Im Shop einen Creator unterstützen</span>
            </Link>
            <Link
              href="/dashboard"
              className="px-5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-bold transition-colors"
            >
              Zurück zum Creator-Dashboard
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#12121e]/95 border border-white/10 p-5 space-y-2 shadow-lg">
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-[11px] font-black uppercase tracking-wider">Unterstützer</span>
                <Users className="w-4 h-4 text-sky-400" />
              </div>
              <div className="text-3xl font-black text-white">
                {creatorCode.supporters_count.toLocaleString('de-DE')}
              </div>
              <p className="text-[11px] text-zinc-500">
                Spieler, die deinen Code aktiviert haben
              </p>
            </div>

            <div className="rounded-2xl bg-[#12121e]/95 border border-white/10 p-5 space-y-2 shadow-lg">
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-[11px] font-black uppercase tracking-wider">Unterstützte Käufe</span>
                <ShoppingBag className="w-4 h-4 text-pink-400" />
              </div>
              <div className="text-3xl font-black text-white">
                {creatorCode.purchases_count.toLocaleString('de-DE')}
              </div>
              <p className="text-[11px] text-zinc-500">
                Shop-Bundles &amp; PRO-Abschlüsse mit deinem Code
              </p>
            </div>

            <div className="rounded-2xl bg-[#12121e]/95 border border-amber-400/30 p-5 space-y-3 shadow-lg">
              <div className="flex items-center justify-between text-amber-300">
                <span className="text-[11px] font-black uppercase tracking-wider">Abholbare Coins</span>
                <Coins className="w-4 h-4 text-amber-300" />
              </div>
              <div className="text-3xl font-black text-amber-300">
                {creatorCode.earned_coins.toLocaleString('de-DE')} 🪙
              </div>
              <button
                type="button"
                disabled={creatorCode.earned_coins <= 0 || claimingCoins}
                onClick={handleClaim}
                className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-white/10 disabled:text-zinc-500 text-black font-black text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {claimingCoins
                  ? 'Wird ausgezahlt...'
                  : creatorCode.earned_coins > 0
                  ? '🪙 Coins jetzt abholen'
                  : 'Keine offenen Coins'}
              </button>
            </div>

            <div
              className={`rounded-2xl border p-5 space-y-2 shadow-lg ${
                isDoubleCreatorEventActive(creatorEvent) || isChristmasCreatorShareActive()
                  ? 'bg-gradient-to-br from-emerald-500/15 via-pink-500/10 to-[#12121e] border-emerald-400/45'
                  : 'bg-[#12121e]/95 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-[11px] font-black uppercase tracking-wider">
                  {isDoubleCreatorEventActive(creatorEvent)
                    ? `⚡ ${creatorEvent.multiplier}× Creator-Anteil`
                    : isChristmasCreatorShareActive()
                    ? '🎄 Weihnachts-Anteil'
                    : 'Creator-Anteil'}
                </span>
                <Percent className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-3xl font-black text-emerald-300">
                {getEffectiveCreatorSharePercent(creatorEvent)} %
              </div>
              <p className="text-[11px] text-zinc-500">
                {isDoubleCreatorEventActive(creatorEvent)
                  ? `${creatorEvent.title} aktiv`
                  : isChristmasCreatorShareActive()
                  ? '🎄 Weihnachts-Special aktiv vom 21.12. bis 24.12.2026 (23:59 Uhr)'
                  : `Automatisch je Kauf (Standard ${CREATOR_SHARE_PERCENT} %, mind. +5 🪙)`}
              </p>
            </div>
          </div>

          {/* Referral Links + Promo Templates */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 rounded-3xl bg-[#12121e]/95 border border-white/10 p-6 space-y-4 shadow-xl">
              <div className="flex items-center gap-2">
                <Share2 className="w-5 h-5 text-pink-400" />
                <h2 className="text-lg font-black text-white">Direkte Einladungs-Links</h2>
              </div>
              <p className="text-xs text-zinc-400">
                Wer über einen dieser Links den Shop oder PRO öffnet, trägt deinen Code automatisch für 14 Tage ein.
              </p>

              <div className="space-y-3">
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
                    <span>Shop-Link</span>
                    <button
                      type="button"
                      onClick={() => copyText('shopUrl', shopShareUrl)}
                      className="inline-flex items-center gap-1 text-pink-300 hover:text-white cursor-pointer"
                    >
                      {copiedKey === 'shopUrl' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'shopUrl' ? 'Kopiert!' : 'Link kopieren'}</span>
                    </button>
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400 truncate">{shopShareUrl}</div>
                </div>

                <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
                    <span>PRO &amp; VIP Link</span>
                    <button
                      type="button"
                      onClick={() => copyText('proUrl', proShareUrl)}
                      className="inline-flex items-center gap-1 text-amber-300 hover:text-white cursor-pointer"
                    >
                      {copiedKey === 'proUrl' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'proUrl' ? 'Kopiert!' : 'Link kopieren'}</span>
                    </button>
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400 truncate">{proShareUrl}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-3xl bg-[#12121e]/95 border border-white/10 p-6 space-y-4 shadow-xl">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-amber-300" />
                <h2 className="text-lg font-black text-white">Promo-Vorlagen zum Teilen</h2>
              </div>
              <div className="space-y-3">
                {promoTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-2xl bg-black/35 border border-white/10 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-200">{tpl.label}</span>
                      <button
                        type="button"
                        onClick={() => copyText(tpl.id, tpl.text)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 hover:text-white cursor-pointer"
                      >
                        {copiedKey === tpl.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === tpl.id ? 'Kopiert!' : 'Text kopieren'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-zinc-400 whitespace-pre-line leading-relaxed">
                      {tpl.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Leaderboard */}
      <div className="rounded-3xl bg-[#12121e]/95 border border-white/10 p-6 sm:p-8 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-300" />
            <h2 className="text-lg sm:text-xl font-black text-white">
              Top Creator-Codes auf mich.io
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-300 hover:text-white"
          >
            <span>Im Shop eintragen</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {leaderboard.length === 0 ? (
          <p className="text-xs text-zinc-500">Noch keine aktiven Creator-Codes in der Rangliste.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {leaderboard.map((row, idx) => {
              const isMine = creatorCode?.id === row.id;
              return (
                <div
                  key={row.id}
                  className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                    isMine
                      ? 'bg-pink-500/12 border-pink-400/45'
                      : 'bg-black/30 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-black'
                          : idx === 1
                          ? 'bg-zinc-300 text-black'
                          : idx === 2
                          ? 'bg-amber-700 text-white'
                          : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-black text-pink-300 truncate">
                          {row.code}
                        </span>
                        {isMine && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-pink-500 text-white">
                            Du
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {row.creator_name || row.code}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-black text-white">
                      {row.purchases_count} Käufe
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {row.supporters_count} Unterstützer
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
