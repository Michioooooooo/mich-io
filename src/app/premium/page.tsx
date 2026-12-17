'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  getPremiumStatus,
  activatePremium,
  activateStudioVip,
  deactivatePremium,
  PremiumStatus,
} from '@/lib/premiumStore';
import { canClaimMonthlyProLoot, claimMonthlyProLoot } from '@/lib/coinsStore';
import { STRIPE_PAYMENT_LINKS } from '@/lib/stripePaymentLinks';
import { playAchievementSound } from '@/lib/achievements';
import TeamVipCelebrationModal from '@/components/TeamVipCelebrationModal';
import SupportCreatorBar from '@/components/SupportCreatorBar';
import { createClient } from '@/lib/supabase/client';
import { fetchSiteConfigClient } from '@/lib/siteConfigClient';
import { recordCreatorPurchaseSupport } from '@/lib/creatorCodeStore';
import {
  Crown,
  BarChart3,
  Film,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  CreditCard,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Coins,
  Zap,
  Check,
  X,
  Gift,
} from 'lucide-react';

export default function PremiumPage() {
  const supabase = createClient();
  const [status, setStatus] = useState<PremiumStatus>({
    isPremium: false,
    planName: 'Free',
    priceMonthly: '11,99 €',
  });
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [saleEvent, setSaleEvent] = useState<{
    enabled: boolean;
    title: string;
    discountPercent: number;
  }>({ enabled: false, title: '', discountPercent: 0 });
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [canClaimLoot, setCanClaimLoot] = useState(false);
  const [hasPendingProCheckout, setHasPendingProCheckout] = useState(false);
  const [hasPendingStudioVipCheckout, setHasPendingStudioVipCheckout] = useState(false);
  const [showTeamVipCelebration, setShowTeamVipCelebration] = useState(false);

  const refreshStatus = () => {
    setStatus(getPremiumStatus());
    setCanClaimLoot(canClaimMonthlyProLoot());
    try {
      setHasPendingProCheckout(Boolean(localStorage.getItem('mich_pending_stripe_pro')));
      setHasPendingStudioVipCheckout(Boolean(localStorage.getItem('mich_pending_stripe_studio_vip')));
    } catch {}
  };

  useEffect(() => {
    refreshStatus();
    fetchSiteConfigClient(supabase).then((cfg) => {
      if (cfg?.saleEvent) setSaleEvent(cfg.saleEvent);
    });
    const handleUpdate = () => refreshStatus();
    window.addEventListener('mich-premium-updated', handleUpdate);
    window.addEventListener('focus', handleUpdate);

    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('status');
    const sessionId = params.get('session_id');
    const checkoutMode = params.get('checkout');
    const planParam = params.get('plan');

    if (
      paymentStatus === 'success' &&
      (checkoutMode === 'payment_link' || !sessionId)
    ) {
      if (planParam === 'studio-vip') {
        activateStudioVip(sessionId || `payment-link-vip-${Date.now()}`);
        try {
          localStorage.removeItem('mich_pending_stripe_studio_vip');
        } catch {}
        setShowTeamVipCelebration(true);
        setFeedback({
          type: 'success',
          text: '💎 Willkommen im TEAM VIP! Alle Power-Creator & VIP-Vorteile sind ab sofort aktiv!',
        });
      } else {
        activatePremium(sessionId || `payment-link-${Date.now()}`);
        try {
          localStorage.removeItem('mich_pending_stripe_pro');
        } catch {}
        setFeedback({
          type: 'success',
          text: '👑 Willkommen bei mich.io PRO! Alle Premium-Funktionen sind ab sofort freigeschaltet!',
        });
      }
      playAchievementSound();
      refreshStatus();
      window.history.replaceState({}, '', '/mich-io/premium/');
    } else if (paymentStatus === 'success' && sessionId) {
      fetch('/api/stripe/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => {
          if (!r.ok) throw new Error('NO_API');
          return r.json();
        })
        .then((res) => {
          if (res.paid && res.isPremium) {
            activatePremium(sessionId);
            playAchievementSound();
            refreshStatus();
            setFeedback({
              type: 'success',
              text: '👑 Willkommen bei mich.io PRO! Alle Premium-Funktionen sind ab sofort freigeschaltet!',
            });
          } else {
            setFeedback({
              type: 'error',
              text: res.error || 'Premium-Abo konnte nicht bestätigt werden.',
            });
          }
        })
        .catch(() => {
          // On GitHub Pages without /api/stripe/verify, activate after Stripe redirect
          activatePremium(sessionId);
          playAchievementSound();
          refreshStatus();
          setFeedback({
            type: 'success',
            text: '👑 Willkommen bei mich.io PRO! Alle Premium-Funktionen sind ab sofort freigeschaltet!',
          });
        });

      window.history.replaceState({}, '', '/mich-io/premium/');
    } else if (paymentStatus === 'cancelled') {
      setFeedback({
        type: 'error',
        text: 'Checkout abgebrochen. Es wurde kein Abo abgeschlossen.',
      });
      window.history.replaceState({}, '', '/premium');
    }

    return () => {
      window.removeEventListener('mich-premium-updated', handleUpdate);
      window.removeEventListener('focus', handleUpdate);
    };
  }, []);

  const handleSubscribe = async (isGift = false) => {
    setLoadingCheckout(true);
    setFeedback(null);

    const paymentLink = isGift ? STRIPE_PAYMENT_LINKS.proGift : STRIPE_PAYMENT_LINKS.pro;
    if (paymentLink && paymentLink.startsWith('http')) {
      try {
        localStorage.setItem('mich_pending_stripe_pro', String(Date.now()));
      } catch {}
      window.location.href = paymentLink;
      return;
    }

    try {
      const res = await fetch('/api/stripe/premium', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isGift }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: 'error',
          text:
            data.message ||
            'Stripe Payment Link fehlt: Hinterlege ihn in src/lib/stripePaymentLinks.ts (NEXT_PUBLIC_STRIPE_LINK_PRO).',
        });
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Stripe Payment Link noch nicht eingetragen (src/lib/stripePaymentLinks.ts -> NEXT_PUBLIC_STRIPE_LINK_PRO).',
      });
    } finally {
      setLoadingCheckout(false);
    }
  };

  const handleSubscribeStudioVip = () => {
    setFeedback(null);
    const link = STRIPE_PAYMENT_LINKS.studioVip;
    if (link && link.startsWith('http')) {
      try {
        localStorage.setItem('mich_pending_stripe_studio_vip', String(Date.now()));
      } catch {}
      window.open(link, '_blank', 'noopener,noreferrer');
      refreshStatus();
      return;
    }
    setFeedback({
      type: 'error',
      text: 'Stripe Payment Link für Studio VIP / Ultra fehlt.',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-8">
      {/* Compact Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1b162a] via-[#131524] to-[#0d1422] border border-white/12 p-6 sm:p-8 shadow-2xl">
        <div className="absolute -right-20 -top-20 w-72 h-72 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-72 h-72 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Startseite</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[11px] font-black uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5" />
                <span>mich.io Mitgliedschaften</span>
              </span>
              {saleEvent.enabled && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/35 text-rose-200 text-[11px] font-black">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{saleEvent.title} (-{saleEvent.discountPercent}%)</span>
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Wähle dein <span className="text-amber-300">Creator-</span> &amp;{' '}
              <span className="text-cyan-300">VIP-Abo</span>
            </h1>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Schalte <strong className="text-amber-300">2x Trophäen-Coins</strong>,{' '}
              <strong className="text-amber-300">+50 🪙 Daily Bonus</strong>, unbegrenzte Game-Uploads,{' '}
              <strong className="text-indigo-300">Creative KI Studio (3.000 / ∞ Codes)</strong>,{' '}
              <strong className="text-cyan-300">6 exklusive VIP-Theme-Presets</strong> und wöchentliche Startseiten-Spotlights frei.
            </p>
          </div>

          {/* Active Membership Status Pill */}
          <div className="lg:w-80 shrink-0 rounded-2xl bg-black/35 border border-white/12 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                Dein aktueller Status
              </span>
              <span
                className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                  status.tier === 'studio-vip'
                    ? 'bg-cyan-400/20 text-cyan-200 border-cyan-300/40'
                    : status.isPremium
                    ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                    : 'bg-white/10 text-zinc-300 border-white/15'
                }`}
              >
                {status.tier === 'studio-vip'
                  ? '💎 STUDIO VIP AKTIV'
                  : status.isPremium
                  ? '👑 PRO AKTIV'
                  : 'FREE ACCOUNT'}
              </span>
            </div>

            <div className="text-base font-black text-white">
              {status.tier === 'studio-vip'
                ? '💎 Studio VIP / Ultra'
                : status.isPremium
                ? '👑 mich.io PRO'
                : '🎮 Kostenloses Konto'}
            </div>

            {status.isPremium && (
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  disabled={!canClaimLoot}
                  onClick={() => {
                    const res = claimMonthlyProLoot();
                    if (res.success) {
                      setFeedback({
                        type: 'success',
                        text: `🎁 Monats-Loot erhalten: +${res.coinsAdded} 🪙${res.itemName ? ` & ${res.itemName} ausgerüstet` : ''}!`,
                      });
                      refreshStatus();
                    } else {
                      setFeedback({ type: 'error', text: res.error || 'Bereits abgeholt.' });
                    }
                  }}
                  className={`w-full py-2 rounded-xl text-xs font-black transition-all ${
                    canClaimLoot
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black cursor-pointer hover:brightness-110'
                      : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                  }`}
                >
                  {canClaimLoot ? '🎁 Monats-Loot abholen (+250 🪙 + Item)' : '🎁 Monats-Loot abgeholt ✓'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deactivatePremium();
                    refreshStatus();
                  }}
                  className="w-full py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-bold text-zinc-300 cursor-pointer"
                >
                  Abo auf diesem Gerät deaktivieren
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
              : 'bg-red-500/15 border-red-400/35 text-red-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {hasPendingProCheckout && !status.isPremium && (
        <div className="p-5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="space-y-0.5">
            <div className="text-sm font-black text-emerald-200">
              ✅ PRO-Zahlung abgeschlossen?
            </div>
            <div className="text-xs text-zinc-300">
              Falls Stripe dich nicht automatisch zurückgeleitet hat, kannst du deinen PRO-Pass hier direkt aktivieren.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              activatePremium(`payment-link-manual-${Date.now()}`);
              try {
                localStorage.removeItem('mich_pending_stripe_pro');
              } catch {}
              playAchievementSound();
              refreshStatus();
              setFeedback({
                type: 'success',
                text: '👑 Willkommen bei mich.io PRO! Alle Premium-Funktionen sind ab sofort freigeschaltet!',
              });
            }}
            className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs cursor-pointer shrink-0"
          >
            👑 PRO jetzt aktivieren
          </button>
        </div>
      )}

      {hasPendingStudioVipCheckout && status.tier !== 'studio-vip' && (
        <div className="p-5 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="space-y-0.5">
            <div className="text-sm font-black text-cyan-200">
              💎 Studio VIP / Ultra Zahlung abgeschlossen?
            </div>
            <div className="text-xs text-zinc-300">
              Falls Stripe dich nicht automatisch zurückgeleitet hat, kannst du dein Studio VIP / Ultra Abo hier direkt aktivieren.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              activateStudioVip(`payment-link-vip-manual-${Date.now()}`);
              try {
                localStorage.removeItem('mich_pending_stripe_studio_vip');
              } catch {}
              playAchievementSound();
              refreshStatus();
              recordCreatorPurchaseSupport(createClient(), 500);
              setShowTeamVipCelebration(true);
              setFeedback({
                type: 'success',
                text: '💎 Willkommen im TEAM VIP! Alle Power-Creator & VIP-Vorteile sind ab sofort aktiv!',
              });
            }}
            className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black font-black text-xs cursor-pointer shrink-0"
          >
            💎 Studio VIP aktivieren
          </button>
        </div>
      )}

      {/* Support-a-Creator Bar */}
      <SupportCreatorBar />

      {/* 3-Column Pricing Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Tier 1: Free */}
        <div className="rounded-3xl bg-[#141422]/90 border border-white/10 p-6 shadow-xl flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-zinc-400">
                Starter
              </span>
              {!status.isPremium && (
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300 border border-white/15">
                  AKTUELL
                </span>
              )}
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">Free Account</h2>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-4xl font-black text-white">0,00 €</span>
                <span className="text-xs text-zinc-400">/ dauerhaft</span>
              </div>
            </div>
            <ul className="space-y-2.5 text-xs text-zinc-300 pt-2 border-t border-white/10">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Alle Browser-Spiele &amp; Downloads</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>2 kostenlose Entwickler Game-Slots</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Adventskalender &amp; Trophäen-Level</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>Creative KI Studio: bis zu <strong>500 Codes</strong></span>
              </li>
            </ul>
          </div>
          <Link
            href="/dashboard/upload"
            className="w-full py-3 px-4 rounded-2xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 font-bold text-xs text-center transition-colors"
          >
            Kostenlos starten
          </Link>
        </div>

        {/* Tier 2: mich.io PRO */}
        <div className="rounded-3xl bg-gradient-to-b from-[#251b0e] via-[#171422] to-[#141422] border-2 border-amber-400/45 p-6 shadow-2xl flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                👑 BELIEBT · CREATOR
              </span>
              {status.isPremium && status.tier !== 'studio-vip' && (
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                  ✓ AKTIV
                </span>
              )}
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">mich.io PRO</h2>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-4xl font-black text-amber-300">13,79 €</span>
                <span className="text-xs text-zinc-400">/ Monat</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1">
                Jederzeit kündbar · Sofort aktiv
              </p>
            </div>
            <ul className="space-y-2.5 text-xs text-zinc-200 pt-2 border-t border-white/10">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-300 shrink-0" />
                <span><strong>2x Trophäen-Coins</strong> &amp; <strong>+50 🪙</strong> Daily Bonus</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-300 shrink-0" />
                <span><strong>+250 🪙 + Item</strong> Monats-Loot-Drop</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-300 shrink-0" />
                <span><strong>∞ Unbegrenzte</strong> Game-Slots &amp; Pro Analytics</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Trailer-Showcase, PRO-Siegel &amp; -10 % Rabatt</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>🤖 Creative KI Studio: bis zu <strong>3.000 Codes</strong></span>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            {status.isPremium ? (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-black text-center">
                {status.tier === 'studio-vip' ? '✓ In Studio VIP enthalten' : '👑 Dein mich.io PRO ist aktiv!'}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleSubscribe(false)}
                disabled={loadingCheckout}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-400/20 cursor-pointer disabled:opacity-50"
              >
                {loadingCheckout ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                <span>PRO freischalten</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSubscribe(true)}
              disabled={loadingCheckout}
              className="w-full py-2.5 px-4 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/30 text-pink-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>PRO als Geschenk kaufen</span>
            </button>
          </div>
        </div>

        {/* Tier 3: Studio VIP / Ultra */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#0b2238] via-[#13182b] to-[#17112b] border-2 border-cyan-400/50 p-6 shadow-2xl flex flex-col justify-between gap-6">
          <div className="absolute -right-12 -top-12 w-44 h-44 bg-cyan-400/15 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-cyan-300">
                💎 POWER-CREATOR &amp; FANS
              </span>
              {status.tier === 'studio-vip' && (
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                  ✓ AKTIV
                </span>
              )}
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">Studio VIP / Ultra</h2>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-4xl font-black text-cyan-300">22,99 €</span>
                <span className="text-xs text-zinc-400">/ Woche</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1">
                Wöchentlich kündbar · Sofort aktiv
              </p>
            </div>
            <ul className="space-y-2.5 text-xs text-zinc-200 pt-2 border-t border-white/10">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-cyan-300 shrink-0" />
                <span><strong>Alle Vorteile</strong> aus mich.io PRO inklusive</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-cyan-300 shrink-0" />
                <span><strong>6 exklusive VIP-Theme-Presets</strong> im Editor</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-cyan-300 shrink-0" />
                <span><strong>1x Startseiten-Spotlight</strong> pro Woche</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>💎 TEAM VIP Animation &amp; Event Early Access</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>🤖 Creative KI Studio: <strong>∞ Unendlich Codes</strong></span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 space-y-2.5">
            {status.tier === 'studio-vip' ? (
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-black text-center">
                  💎 Dein TEAM VIP ist aktiv!
                </div>
                <button
                  type="button"
                  onClick={() => setShowTeamVipCelebration(true)}
                  className="w-full py-2 px-3 rounded-xl bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-300/35 text-cyan-200 font-bold text-[11px] cursor-pointer"
                >
                  ✨ TEAM VIP Animation abspielen
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!confirm('Möchtest du deine 💎 Studio VIP / Ultra Mitgliedschaft wirklich kündigen?')) {
                      return;
                    }
                    deactivatePremium();
                    refreshStatus();
                    setFeedback({
                      type: 'success',
                      text: 'Deine Studio VIP / Ultra Mitgliedschaft wurde gekündigt.',
                    });
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-300 font-bold text-[11px] cursor-pointer"
                >
                  VIP-Mitgliedschaft kündigen
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSubscribeStudioVip}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-500 hover:brightness-110 text-black font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-cyan-400/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>💎 Studio VIP / Ultra holen</span>
              </button>
            )}
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sichere Stripe-Abwicklung</span>
            </div>
          </div>
        </div>
      </div>

      {/* Perk Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: Coins,
            color: 'text-amber-300',
            title: '+50 🪙 Daily & 2x Coins',
            desc: '5x höherer Tagesbonus & doppelte MichCoins bei jeder Trophäe.',
          },
          {
            icon: Sparkles,
            color: 'text-cyan-300',
            title: '6 VIP-Theme-Presets',
            desc: 'Diamond Frost, Royal Gold, Neon Tokyo & mehr exklusiv für TEAM VIP.',
          },
          {
            icon: BarChart3,
            color: 'text-sky-300',
            title: 'Pro Analytics & ∞ Slots',
            desc: 'Unbegrenzte Game-Uploads, 7-Tage-Statistiken, Trailer & Galerien.',
          },
          {
            icon: Zap,
            color: 'text-pink-300',
            title: 'Spotlight & Early Access',
            desc: 'Wöchentlicher Startseiten-Spotlight + früher Zugang zu Live-Events.',
          },
        ].map((perk) => {
          const Icon = perk.icon;
          return (
            <div
              key={perk.title}
              className="rounded-3xl bg-[#141422]/90 border border-white/10 p-5 space-y-2.5 shadow-xl"
            >
              <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center">
                <Icon className={`w-5 h-5 ${perk.color}`} />
              </div>
              <h3 className="text-sm font-black text-white">{perk.title}</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">{perk.desc}</p>
            </div>
          );
        })}
      </div>

      {/* 4-Column Comparison Table */}
      <div className="rounded-3xl bg-[#141422]/90 border border-white/10 overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-lg font-black text-white">Alle Pläne im Vergleich</h2>
          <Link href="/shop" className="text-xs font-bold text-amber-300 hover:underline">
            Zum Shop →
          </Link>
        </div>

        <div className="grid grid-cols-12 items-center px-6 py-3 bg-white/[0.03] border-b border-white/10 text-[11px] font-black uppercase tracking-wider text-zinc-400">
          <div className="col-span-6">Feature</div>
          <div className="col-span-2 text-center">Free</div>
          <div className="col-span-2 text-center text-amber-300">👑 PRO</div>
          <div className="col-span-2 text-center text-cyan-300">💎 VIP</div>
        </div>

        <div className="divide-y divide-white/10 text-xs sm:text-sm">
          {[
            { feat: 'Spiele im Browser & Downloads', free: true, pro: true, vip: true },
            { feat: 'Täglicher Gratis-Bonus', free: '+10 🪙 / Tag', pro: '+50 🪙 / Tag', vip: '+50 🪙 / Tag' },
            { feat: 'Trophäen-Coin-Belohnung', free: '1x', pro: '2x Doppelt', vip: '2x Doppelt' },
            { feat: 'Monatlicher Loot-Drop', free: false, pro: '+250 🪙 + Item', vip: '+250 🪙 + Item' },
            { feat: 'Kostenlose Game-Slots', free: '2 Spiele', pro: '∞ Unbegrenzt', vip: '∞ Unbegrenzt' },
            { feat: '🤖 Creative KI Game-Studio (/ai-studio)', free: '500 Codes', pro: '3.000 Codes', vip: '∞ Unendlich' },
            { feat: 'Pro Creator Analytics & Trailer', free: false, pro: true, vip: true },
            { feat: 'DLC- & Spiele-Rabatt', free: '—', pro: '-10 %', vip: '-10 %' },
            { feat: '6 exklusive VIP-Theme-Presets', free: false, pro: false, vip: true },
            { feat: 'Startseiten-Spotlight Boost', free: false, pro: false, vip: '1x / Woche' },
            { feat: 'Early Access & TEAM VIP Animation', free: false, pro: false, vip: true },
          ].map((row) => (
            <div key={row.feat} className="grid grid-cols-12 items-center px-6 py-3.5 gap-2">
              <div className="col-span-6 font-semibold text-zinc-200">{row.feat}</div>
              <div className="col-span-2 text-center text-zinc-400 font-semibold">
                {typeof row.free === 'boolean' ? (
                  row.free ? (
                    <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                  ) : (
                    <X className="w-4 h-4 text-zinc-600 mx-auto" />
                  )
                ) : (
                  row.free
                )}
              </div>
              <div className="col-span-2 text-center text-amber-300 font-black">
                {typeof row.pro === 'boolean' ? (
                  row.pro ? (
                    <Check className="w-4 h-4 text-amber-300 mx-auto" />
                  ) : (
                    <X className="w-4 h-4 text-zinc-600 mx-auto" />
                  )
                ) : (
                  row.pro
                )}
              </div>
              <div className="col-span-2 text-center text-cyan-300 font-black">
                {typeof row.vip === 'boolean' ? (
                  row.vip ? (
                    <Check className="w-4 h-4 text-cyan-300 mx-auto" />
                  ) : (
                    <X className="w-4 h-4 text-zinc-600 mx-auto" />
                  )
                ) : (
                  row.vip
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <TeamVipCelebrationModal
        isOpen={showTeamVipCelebration}
        onClose={() => setShowTeamVipCelebration(false)}
      />
    </div>
  );
}
