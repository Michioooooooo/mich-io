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
        setFeedback({
          type: 'success',
          text: '💎 Willkommen bei Studio VIP / Ultra! Alle Power-Creator & VIP-Vorteile sind ab sofort aktiv!',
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
      {/* Top Bento Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2b1f0d] via-[#171422] to-[#12121d] border border-amber-400/30 p-6 sm:p-8 shadow-2xl flex flex-col justify-between">
          <div className="absolute -right-16 -top-16 w-64 h-64 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Startseite</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[11px] font-black uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5" />
                <span>mich.io PRO Mitgliedschaft</span>
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              <span className="text-amber-300">Unbegrenzte Slots</span> &amp; Creator-Power
            </h1>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-2xl">
              Unterstütze mich.io und schalte unbegrenzte Game-Uploads, Pro-Analytics, -10% PRO-Rabatt und Trailer-Showcases frei. (Hinweis: Coin-Boni pausieren während der Eiszeit bis zur <span className="line-through opacity-75">Shop</span>-Wiedereröffnung!)
            </p>
          </div>

          {saleEvent.enabled && (
            <div className="relative z-10 mt-5 inline-flex items-center gap-2 bg-rose-500/20 border border-rose-400/35 text-rose-200 px-3.5 py-2 rounded-xl text-xs font-bold">
              <Sparkles className="w-4 h-4 text-rose-300" />
              <span>{saleEvent.title} (-{saleEvent.discountPercent}%)</span>
            </div>
          )}
        </div>

        {/* Right Plan / Action Card */}
        <div className="lg:col-span-4 rounded-3xl bg-[#141422]/95 border border-amber-400/30 p-6 shadow-2xl flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                PRO Pass
              </span>
              {status.isPremium && (
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  ✓ AKTIV
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-4xl font-black text-white">11,99 €</span>
              <span className="text-xs text-zinc-400">/ Monat</span>
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Jederzeit kündbar · Sofortige Aktivierung
            </p>
          </div>

          <div className="space-y-2.5">
            {status.isPremium ? (
              <>
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-black text-center">
                  👑 Dein mich.io PRO ist aktiv!
                </div>
                <button
                  type="button"
                  disabled={!canClaimLoot}
                  onClick={() => {
                    const res = claimMonthlyProLoot();
                    if (res.success) {
                      setFeedback({
                        type: 'success',
                        text: `🎁 Monatlicher PRO-Loot-Drop erhalten: +${res.coinsAdded} 🪙${res.itemName ? ` & ${res.itemName} ausgerüstet` : ''}!`,
                      });
                      refreshStatus();
                    } else {
                      setFeedback({ type: 'error', text: res.error || 'Bereits abgeholt.' });
                    }
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-black transition-all ${
                    canClaimLoot
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black cursor-pointer hover:brightness-110'
                      : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                  }`}
                >
                  {canClaimLoot
                    ? '🎁 Monats-Loot abholen (+250 🪙 + Item)'
                    : '🎁 Monats-Loot abgeholt ✓'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deactivatePremium();
                    refreshStatus();
                  }}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  PRO auf diesem Gerät deaktivieren
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleSubscribe(false)}
                  disabled={loadingCheckout}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-400/20 cursor-pointer disabled:opacity-50"
                >
                  {loadingCheckout ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CreditCard className="w-4 h-4" />
                  )}
                  <span>PRO freischalten</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSubscribe(true)}
                  disabled={loadingCheckout}
                  className="w-full py-2.5 px-4 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/30 text-pink-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>Als Geschenk kaufen</span>
                </button>
              </>
            )}

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sichere Stripe-Abwicklung</span>
            </div>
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
              ✅ Stripe-Zahlung abgeschlossen?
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
              setFeedback({
                type: 'success',
                text: '💎 Willkommen bei Studio VIP / Ultra! Alle Power-Creator & VIP-Vorteile sind ab sofort aktiv!',
              });
            }}
            className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black font-black text-xs cursor-pointer shrink-0"
          >
            💎 Studio VIP aktivieren
          </button>
        </div>
      )}

      {/* Studio VIP / Ultra Plan Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1f33] via-[#13182b] to-[#1a1030] border border-cyan-400/40 p-6 sm:p-8 shadow-2xl">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-400/20 border border-cyan-300/40 text-cyan-200 text-[11px] font-black uppercase tracking-wider">
                💎 NEU · POWER-CREATOR &amp; FANS
              </span>
              {status.tier === 'studio-vip' && (
                <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                  ✓ STUDIO VIP AKTIV
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              💎 Studio VIP / Ultra
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Das ultimative Wochen-Abo für Power-Creator &amp; Top-Fans: Alle PRO-Funktionen inklusive, plus{' '}
              <strong className="text-cyan-300">wöchentlicher Startseiten-Spotlight</strong>, exklusiver{' '}
              <strong className="text-cyan-300">VIP-Status</strong> und früher Zugang zu neuen Live-Events &amp; Beta-Features.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-bold text-cyan-100">
              <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-cyan-300/25">✓ Alles aus mich.io PRO</span>
              <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-cyan-300/25">🚀 1x Startseiten-Spotlight / Woche</span>
              <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-cyan-300/25">🌌 Early Access zu Live-Events</span>
            </div>
          </div>

          <div className="lg:w-72 shrink-0 rounded-2xl bg-black/35 border border-cyan-300/30 p-5 space-y-4">
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-cyan-300">
                Studio VIP Pass
              </div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-3xl sm:text-4xl font-black text-white">19,99 €</span>
                <span className="text-xs text-zinc-400">/ Woche</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Wöchentlich kündbar · Sofort aktiv
              </p>
            </div>

            {status.tier === 'studio-vip' ? (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-black text-center">
                💎 Dein Studio VIP / Ultra ist aktiv!
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSubscribeStudioVip}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 hover:brightness-110 text-black font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xl shadow-cyan-400/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>💎 Studio VIP / Ultra holen</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Perk Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: Coins,
            color: 'text-amber-300',
            title: '+50 🪙 Daily Bonus',
            desc: '5x so viele tägliche Gratis-Coins wie Free-Accounts (+10 🪙).',
          },
          {
            icon: Zap,
            color: 'text-emerald-300',
            title: '2x Trophäen-Coins',
            desc: 'Jede freigeschaltete Trophäe gibt automatisch doppelte MichCoins.',
          },
          {
            icon: BarChart3,
            color: 'text-sky-300',
            title: 'Pro Creator Analytics',
            desc: 'Echtzeit-Spielstarts, Spielzeit & 7-Tage-Verlauf im Studio.',
          },
          {
            icon: Film,
            color: 'text-pink-300',
            title: 'Trailer & ∞ Game-Slots',
            desc: 'Unbegrenzt Spiele hochladen + YouTube-Trailer & Screenshot-Galerie.',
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

      {/* Free vs PRO Comparison Table */}
      <div className="rounded-3xl bg-[#141422]/90 border border-white/10 overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-lg font-black text-white">Free vs. mich.io PRO im Vergleich</h2>
          <Link href="/shop" className="text-xs font-bold text-sky-300 hover:underline">
            Zum <span className="line-through opacity-75">Shop</span> →
          </Link>
        </div>

        <div className="divide-y divide-white/10 text-xs sm:text-sm">
          {[
            { feat: 'Spiele im Browser & Downloads', free: true, pro: true },
            { feat: 'Täglicher Gratis-Bonus', free: '+10 🪙 / Tag', pro: '+50 🪙 / Tag' },
            { feat: 'Monatlicher PRO-Loot-Drop', free: false, pro: '+250 🪙 + Item / Monat' },
            { feat: 'DLC- & Spiele-Rabatt', free: '—', pro: '-10% PRO-Rabatt' },
            { feat: 'Trophäen-Coin-Belohnung', free: '1x', pro: '2x Doppelt' },
            { feat: 'Kostenlose Game-Slots', free: '2 Spiele', pro: '∞ Unbegrenzt' },
            { feat: 'Pro Creator Analytics & Trailer', free: false, pro: true },
            { feat: 'Goldenes PRO Creator-Siegel auf Spielen', free: false, pro: true },
          ].map((row) => (
            <div key={row.feat} className="grid grid-cols-12 items-center px-6 py-3.5 gap-2">
              <div className="col-span-6 font-semibold text-zinc-200">{row.feat}</div>
              <div className="col-span-3 text-center text-zinc-400 font-semibold">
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
              <div className="col-span-3 text-center text-amber-300 font-black">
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
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
