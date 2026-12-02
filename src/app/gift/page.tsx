'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Gift,
  Copy,
  Check,
  Sparkles,
  Crown,
  Gamepad2,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Ticket,
} from 'lucide-react';
import {
  encodeGiftCode,
  decodeGiftCode,
  isGiftRedeemed,
  markGiftRedeemed,
  GiftPayload,
} from '@/lib/giftStore';
import { markGamePurchased } from '@/lib/gamePurchasesStore';
import { activatePremium } from '@/lib/premiumStore';
import { playCoinSound } from '@/lib/coinsStore';

export default function GiftPage() {
  const [loadingSession, setLoadingSession] = useState(false);
  const [createdGiftCode, setCreatedGiftCode] = useState<string | null>(null);
  const [createdGiftTitle, setCreatedGiftTitle] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  const [codeInput, setCodeInput] = useState('');
  const [decodedGift, setDecodedGift] = useState<GiftPayload | null>(null);
  const [redeemedSuccess, setRedeemedSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    const codeParam = params.get('code');

    if (sessionId) {
      setLoadingSession(true);
      fetch('/api/stripe/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => r.json())
        .then((res) => {
          if (res.paid && res.isGift) {
            const generated = encodeGiftCode({
              giftType: res.giftType,
              gameId: res.gameId,
              gameSlug: res.gameSlug,
              gameTitle: res.gameTitle,
              sessionId: res.sessionId || sessionId,
            });
            setCreatedGiftCode(generated);
            setCreatedGiftTitle(
              res.giftType === 'pro'
                ? '1 Monat mich.io PRO'
                : res.gameTitle || 'Indie-Spiel'
            );
          } else {
            setError(res.error || 'Geschenk-Zahlung konnte nicht bestätigt werden.');
          }
        })
        .catch(() => setError('Verbindungsfehler beim Prüfen des Geschenks.'))
        .finally(() => setLoadingSession(false));
    } else if (codeParam) {
      setCodeInput(codeParam);
      const parsed = decodeGiftCode(codeParam);
      if (parsed) {
        setDecodedGift(parsed);
      } else {
        setError('Ungültiger Geschenk-Link oder Code.');
      }
    }
  }, []);

  const giftShareUrl =
    typeof window !== 'undefined' && createdGiftCode
      ? `${window.location.origin}/gift?code=${encodeURIComponent(createdGiftCode)}`
      : '';

  const handleCopyGiftLink = () => {
    if (!giftShareUrl) return;
    navigator.clipboard.writeText(giftShareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCheckCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRedeemedSuccess(null);
    const parsed = decodeGiftCode(codeInput);
    if (!parsed) {
      setDecodedGift(null);
      setError('Dieser Geschenk-Code ist ungültig.');
      return;
    }
    setDecodedGift(parsed);
  };

  const handleRedeem = () => {
    if (!decodedGift) return;
    setError(null);
    if (isGiftRedeemed(decodedGift.sessionId)) {
      setError('Dieses Geschenk wurde auf diesem Gerät bereits eingelöst.');
      return;
    }

    if (decodedGift.giftType === 'pro') {
      activatePremium(`gift-${decodedGift.sessionId}`);
      markGiftRedeemed(decodedGift.sessionId);
      playCoinSound();
      setRedeemedSuccess('👑 Glückwunsch! 1 Monat mich.io PRO wurde für deinen Account aktiviert!');
    } else if (decodedGift.giftType === 'game' && decodedGift.gameId) {
      markGamePurchased(decodedGift.gameId, `gift-${decodedGift.sessionId}`);
      markGiftRedeemed(decodedGift.sessionId);
      playCoinSound();
      setRedeemedSuccess(
        `🎮 Glückwunsch! "${decodedGift.gameTitle || 'Das Spiel'}" wurde für dich freigeschaltet!`
      );
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6">
      {/* Bento Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2d152a] via-[#151424] to-[#11192a] border border-pink-400/25 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Startseite</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-400/35 text-pink-200 text-[11px] font-black uppercase tracking-wider">
            <Gift className="w-3.5 h-3.5" />
            <span>Geschenke &amp; Codes</span>
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          Geschenk-Codes einlösen &amp; Freude teilen
        </h1>
        <p className="text-xs sm:text-sm text-zinc-300 mt-2 max-w-2xl">
          Löse hier deinen erhaltenen Gift-Code für Indie-Spiele oder mich.io PRO ein — oder verschenke ein Spiel direkt von dessen Store-Seite.
        </p>
      </div>

      {loadingSession && (
        <div className="p-6 rounded-3xl bg-[#141422] border border-white/10 flex items-center justify-center gap-2 text-sm text-zinc-300">
          <Loader2 className="w-4 h-4 animate-spin text-pink-400" />
          <span>Erstelle deinen Geschenk-Link...</span>
        </div>
      )}

      {createdGiftCode && (
        <div className="rounded-3xl bg-gradient-to-br from-pink-500/15 to-[#141422] border border-pink-400/40 p-6 sm:p-8 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-pink-200 text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Dein Geschenk ist bereit: {createdGiftTitle}</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              readOnly
              value={giftShareUrl}
              className="flex-1 bg-black/45 border border-white/15 rounded-xl px-4 py-2.5 text-xs text-zinc-200 font-mono"
            />
            <button
              type="button"
              onClick={handleCopyGiftLink}
              className="px-4 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedLink ? 'Kopiert!' : 'Link kopieren'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Code Redeem Terminal */}
        <div className="lg:col-span-7 rounded-3xl bg-[#141422]/95 border border-white/10 p-6 sm:p-8 space-y-5 shadow-xl">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <Ticket className="w-5 h-5 text-pink-400" />
            <span>Code einlösen</span>
          </h2>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {redeemedSuccess && (
            <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{redeemedSuccess}</span>
            </div>
          )}

          <form onSubmit={handleCheckCode} className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
              Geschenk-Code oder Link einfügen
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="MICH-GIFT-..."
                className="flex-1 bg-[#0e0e18] border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono focus:outline-none focus:border-pink-400"
              />
              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-black text-xs cursor-pointer"
              >
                Code prüfen
              </button>
            </div>
          </form>

          {decodedGift && (
            <div className="rounded-2xl bg-black/40 border border-pink-400/35 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-pink-500/20 text-pink-300 flex items-center justify-center">
                  {decodedGift.giftType === 'pro' ? (
                    <Crown className="w-6 h-6" />
                  ) : (
                    <Gamepad2 className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <div className="text-[11px] font-black uppercase text-pink-300">
                    Gültiges Geschenk erkannt
                  </div>
                  <div className="text-base font-black text-white">
                    {decodedGift.giftType === 'pro'
                      ? '1 Monat mich.io PRO'
                      : decodedGift.gameTitle || 'Indie-Spiel'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRedeem}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-sm cursor-pointer"
              >
                🎁 Jetzt kostenlos einlösen
              </button>
            </div>
          )}
        </div>

        {/* Right: Quick Gift Options */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-[#141422]/90 border border-white/10 p-6 space-y-3 shadow-xl">
            <div className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Crown className="w-4 h-4" />
              <span>PRO verschenken</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Schenke Freunden 1 Monat mich.io PRO mit +50 🪙 Daily Bonus, 2x Trophäen-Coins &amp; unbegrenzten Game-Slots.
            </p>
            <Link
              href="/premium"
              className="inline-flex items-center justify-center w-full py-2.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 font-black text-xs"
            >
              Zu mich.io PRO →
            </Link>
          </div>

          <div className="rounded-3xl bg-[#141422]/90 border border-white/10 p-6 space-y-3 shadow-xl">
            <div className="text-xs font-black uppercase tracking-wider text-[#fa5c5c] flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4" />
              <span>Indie-Spiel verschenken</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Auf jeder Bezahlspiel-Seite findest du direkt unter „Jetzt kaufen“ den Button „🎁 Als Geschenk kaufen“.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center w-full py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-white font-bold text-xs"
            >
              Spiele entdecken →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
