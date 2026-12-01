'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  getPremiumStatus,
  activatePremium,
  deactivatePremium,
  PremiumStatus,
} from '@/lib/premiumStore';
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

  const refreshStatus = () => {
    setStatus(getPremiumStatus());
  };

  useEffect(() => {
    refreshStatus();
    fetch('/api/admin/site-config', { cache: 'no-store' })
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg?.saleEvent) setSaleEvent(cfg.saleEvent);
      })
      .catch(() => {});
    const handleUpdate = () => refreshStatus();
    window.addEventListener('mich-premium-updated', handleUpdate);

    // Handle Stripe redirect back
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('status');
    const sessionId = params.get('session_id');

    if (paymentStatus === 'success' && sessionId) {
      fetch('/api/stripe/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => r.json())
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
          setFeedback({
            type: 'error',
            text: 'Fehler beim Überprüfen deiner Stripe-Zahlung.',
          });
        });

      window.history.replaceState({}, '', '/premium');
    } else if (paymentStatus === 'cancelled') {
      setFeedback({
        type: 'error',
        text: 'Checkout abgebrochen. Es wurde kein Abo abgeschlossen.',
      });
      window.history.replaceState({}, '', '/premium');
    }

    return () => window.removeEventListener('mich-premium-updated', handleUpdate);
  }, []);

  const handleSubscribe = async (isGift = false) => {
    setLoadingCheckout(true);
    setFeedback(null);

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
          text: data.message || 'Stripe Checkout konnte nicht gestartet werden.',
        });
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Verbindungsfehler beim Starten von Stripe Checkout.',
      });
    } finally {
      setLoadingCheckout(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-24 space-y-10">
      {/* Top Back Link */}
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Zurück zum Marktplatz</span>
        </Link>

        <Link
          href="/shop"
          className="text-xs font-bold text-amber-300 hover:text-amber-200 bg-amber-400/10 border border-amber-400/25 px-3.5 py-1.5 rounded-xl transition-colors"
        >
          🪙 Zum MichCoins-Shop →
        </Link>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm font-bold flex items-center gap-3 animate-in fade-in ${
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

      {/* Hero VIP Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2a2010] via-[#181524] to-[#12121a] border-2 border-amber-400/40 p-8 sm:p-12 shadow-[0_0_60px_rgba(251,191,36,0.12)]">
        <div className="absolute -right-24 -top-24 w-80 h-80 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-4 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-black uppercase tracking-wider">
              <Crown className="w-4 h-4 fill-amber-300" />
              <span>mich.io PRO Mitgliedschaft</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              Hol das Maximum aus deinen Indie-Spielen!
            </h1>

            <p className="text-sm text-zinc-300 leading-relaxed">
              Schalte exklusive Profi-Tools frei, die nur für <strong className="text-amber-300">mich.io PRO</strong> Mitglieder verfügbar sind — inklusive Live-Analytics, Trailer- & Screenshot-Galerie und doppelten MichCoins.
            </p>
          </div>

          {/* Pricing & Checkout Box */}
          <div className="bg-black/60 backdrop-blur-md border border-amber-400/35 rounded-3xl p-6 sm:p-7 min-w-[290px] space-y-5 shadow-2xl shrink-0">
            <div className="flex items-baseline justify-between border-b border-white/10 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 block">
                  {saleEvent.enabled && saleEvent.discountPercent > 0
                    ? `🏷️ ${saleEvent.title || 'EVENT'} (-${saleEvent.discountPercent}%) · Monatliches Abo`
                    : 'Monatliches Abo'}
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  {saleEvent.enabled && saleEvent.discountPercent > 0 ? (
                    <>
                      <span className="text-4xl font-black text-emerald-300">
                        {(Math.max(50, Math.round(1199 * (1 - saleEvent.discountPercent / 100))) / 100)
                          .toFixed(2)
                          .replace('.', ',')}{' '}
                        €
                      </span>
                      <span className="text-sm line-through text-zinc-500 font-bold">11,99 €</span>
                    </>
                  ) : (
                    <span className="text-4xl font-black text-white">11,99 €</span>
                  )}
                  <span className="text-xs text-zinc-400 font-semibold">/ Monat</span>
                </div>
              </div>
              <Crown className="w-8 h-8 text-amber-400 fill-amber-400/20" />
            </div>

            <ul className="space-y-2.5 text-xs text-zinc-200">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Pro Creator Analytics</strong> (Exklusiv)
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Trailer & Screenshot-Galerie</strong> (Exklusiv)
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>2x MichCoins</strong> bei jeder Trophäe
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Goldenes <strong>👑 PRO-Abzeichen</strong> überall
                </span>
              </li>
            </ul>

            {status.isPremium ? (
              <div className="space-y-2.5 pt-2">
                <div className="w-full py-3 px-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black text-xs flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>PRO-Mitgliedschaft AKTIV ✓</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    deactivatePremium();
                    refreshStatus();
                  }}
                  className="w-full py-1.5 text-[11px] text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                >
                  Abo im Testmodus beenden
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() => handleSubscribe(false)}
                  disabled={loadingCheckout}
                  className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-black font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-400/25 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
                >
                  {loadingCheckout ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Leite zu Stripe weiter...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>Premium kaufen (11,99 € / Mo)</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleSubscribe(true)}
                  disabled={loadingCheckout}
                  className="w-full py-2.5 px-4 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/35 text-pink-200 font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  <span>🎁 1 Monat PRO verschenken (Gift-Link)</span>
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[10px] text-zinc-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Sichere Stripe-Zahlung • Jederzeit kündbar</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2 Exclusive Premium Features Deep Dive */}
      <div className="space-y-4">
        <h2 className="text-xl font-black text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <span>Die 2 exklusiven Premium-Funktionen</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Feature 1: Pro Analytics */}
          <div className="rounded-3xl bg-[#181826] border border-amber-400/25 p-6 sm:p-8 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
                <BarChart3 className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/30 px-2.5 py-1 rounded-full">
                Nur mit PRO
              </span>
            </div>

            <h3 className="text-xl font-black text-white">
              1. 📊 Pro Creator Analytics Dashboard
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Sieh direkt in deinem Spiel-Editor, wie erfolgreich dein Spiel ist: Echte{' '}
              <strong className="text-white">„Run Game“-Spielstarts</strong>,{' '}
              <strong className="text-white">gesamte & durchschnittliche Spielzeit</strong>,{' '}
              <strong className="text-white">7-Tage-Aktivitätsdiagramm</strong> und wie oft deine Trophäen freigeschaltet wurden.
            </p>
          </div>

          {/* Feature 2: Trailer & Screenshot Gallery */}
          <div className="rounded-3xl bg-[#181826] border border-amber-400/25 p-6 sm:p-8 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center text-purple-300">
                <Film className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/30 px-2.5 py-1 rounded-full">
                Nur mit PRO
              </span>
            </div>

            <h3 className="text-xl font-black text-white">
              2. 🎬 YouTube-Trailer & Screenshot-Galerie
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Präsentiere dein Spiel wie ein echtes Steam-Release! Als PRO-Mitglied kannst du einen{' '}
              <strong className="text-white">YouTube-Trailer direkt auf deiner Spieleseite</strong> einbetten und bis zu{' '}
              <strong className="text-white">4 HD-Screenshots</strong> mit klickbarer Vollbild-Lightbox hinzufügen.
            </p>
          </div>
        </div>

        {/* Bonus Perks Strip */}
        <div className="rounded-2xl bg-[#141422] border border-white/10 p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-300">
          <div className="flex items-center gap-2.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>
              <strong className="text-white">2x MichCoins-Multiplikator:</strong> Erhalte bei jedem Erfolg automatisch doppelt so viele Coins!
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>
              <strong className="text-white">Goldenes 👑 PRO-Badge:</strong> Leuchtet sichtbar in deiner Navbar und auf deinem Profil.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
