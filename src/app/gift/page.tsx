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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Zurück zum Marktplatz</span>
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#2d1222] via-[#171728] to-[#111c26] border border-pink-400/30 p-7 sm:p-10 shadow-2xl space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-400/35 text-pink-200 text-xs font-black uppercase tracking-wider">
          <Gift className="w-3.5 h-3.5" />
          <span>mich.io Geschenk-Center</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          Spiele & PRO verschenken oder einlösen
        </h1>
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          Schicke Freunden einen persönlichen Geschenk-Link per WhatsApp oder Discord – oder löse hier deinen erhaltenen Geschenk-Code ein.
        </p>
      </div>

      {loadingSession && (
        <div className="rounded-2xl bg-[#141422] border border-white/10 p-6 flex items-center justify-center gap-2 text-sm text-zinc-300">
          <Loader2 className="w-5 h-5 animate-spin text-pink-400" />
          <span>Erstelle deinen persönlichen Geschenk-Link...</span>
        </div>
      )}

      {/* Newly Purchased Gift Link Box */}
      {createdGiftCode && (
        <div className="rounded-3xl bg-[#141422] border-2 border-emerald-400/45 p-6 sm:p-8 space-y-4 shadow-2xl">
          <div className="flex items-center gap-2 text-emerald-300 font-black text-lg">
            <Sparkles className="w-5 h-5" />
            <span>Dein Geschenk ist bereit: {createdGiftTitle}</span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-300">
            Kopiere diesen Geschenk-Link und schicke ihn einfach an deinen Freund. Sobald er ihn öffnet, kann er das Geschenk einlösen!
          </p>

          <div className="bg-black/50 border border-white/15 rounded-xl p-3 font-mono text-xs text-amber-200 break-all">
            {giftShareUrl}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCopyGiftLink}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs flex items-center gap-2 cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedLink ? 'Geschenk-Link kopiert ✓' : 'Geschenk-Link kopieren'}</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/35 text-red-300 text-sm font-bold flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {redeemedSuccess && (
        <div className="p-5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm font-black space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{redeemedSuccess}</span>
          </div>
          {decodedGift?.gameSlug && (
            <Link
              href={`/games/${decodedGift.gameSlug}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-400 text-black text-xs font-black"
            >
              Jetzt spielen →
            </Link>
          )}
        </div>
      )}

      {/* Redeem Form */}
      <div className="rounded-3xl bg-[#141422] border border-white/10 p-6 sm:p-8 space-y-5 shadow-xl">
        <h2 className="text-lg font-black text-white flex items-center gap-2">
          <Gift className="w-5 h-5 text-pink-400" />
          <span>Geschenk-Code einlösen</span>
        </h2>

        <form onSubmit={handleCheckCode} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="MICHGIFT-..."
            className="flex-1 bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-pink-400"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-extrabold text-white cursor-pointer"
          >
            Code prüfen
          </button>
        </form>

        {decodedGift && !redeemedSuccess && (
          <div className="rounded-2xl bg-gradient-to-r from-pink-500/15 to-amber-500/15 border border-pink-400/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-pink-500/20 text-pink-300 flex items-center justify-center shrink-0">
                {decodedGift.giftType === 'pro' ? (
                  <Crown className="w-6 h-6" />
                ) : (
                  <Gamepad2 className="w-6 h-6" />
                )}
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-pink-300">
                  Gültiges Geschenk gefunden!
                </div>
                <div className="text-base font-black text-white">
                  {decodedGift.giftType === 'pro'
                    ? '1 Monat mich.io PRO Mitgliedschaft'
                    : decodedGift.gameTitle || 'Indie-Spiel Vollversion'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRedeem}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-amber-500 hover:brightness-110 text-white font-black text-xs shadow-lg cursor-pointer"
            >
              🎁 Geschenk jetzt einlösen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
