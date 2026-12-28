'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { addCoins, playCoinSound } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import {
  formatWave3Countdown,
  getMineblockWave3RemainingMs,
  isMineblockWave3Active,
} from '@/lib/mineblockWave3Store';
import { ArrowRight, CheckCircle2, Clock, Gift, Sparkles } from 'lucide-react';

const DAILY_BONUS_KEY = 'mich_mb_w3_daily_bonus_v1';
const DAILY_BONUS_COINS = 300;

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export default function MineblockWave3GameWidget() {
  const [active, setActive] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);
  const [claimedToday, setClaimedToday] = useState(false);
  const [justClaimed, setJustClaimed] = useState(false);

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      setActive(isMineblockWave3Active(now));
      setRemainingMs(getMineblockWave3RemainingMs(now));
    };
    tick();
    try {
      setClaimedToday(localStorage.getItem(DAILY_BONUS_KEY) === todayKey());
    } catch {}
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!active) return null;

  const handleClaimBonus = () => {
    if (claimedToday) return;
    try {
      localStorage.setItem(DAILY_BONUS_KEY, todayKey());
    } catch {}
    addCoins(DAILY_BONUS_COINS);
    playCoinSound();
    syncStateToSupabaseAccount().catch(() => {});
    setClaimedToday(true);
    setJustClaimed(true);
    setTimeout(() => setJustClaimed(false), 3000);
  };

  return (
    <section className="my-5 overflow-hidden bg-gradient-to-br from-[#120826] via-[#0e1b29] to-[#0a201b] border-2 border-violet-400/75 shadow-[0_0_32px_rgba(139,92,246,0.28)] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-gradient-to-r from-violet-500 to-emerald-400 text-black text-[10px] font-black uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Live-Event · 60 Minuten</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-white">
            ⚔️ MineBlock × mich.io — Welle 3
          </h3>
          <p className="text-xs text-[#c7d5e0]">
            Sichere dir jetzt deinen täglichen Welle-3-Spieler-Bonus und hol dir die 5 limitierten Shop-Items!
          </p>
        </div>

        <div className="shrink-0 bg-black/55 border border-emerald-400/60 px-4 py-2 text-center">
          <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-300 inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>Event endet in</span>
          </div>
          <div className="font-mono text-xl font-black text-white tabular-nums">
            {formatWave3Countdown(remainingMs)}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={handleClaimBonus}
          disabled={claimedToday}
          className={`flex-1 py-2.5 px-4 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-all ${
            claimedToday
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/60 cursor-default'
              : 'bg-gradient-to-r from-amber-400 to-emerald-400 hover:brightness-110 text-black'
          }`}
        >
          {claimedToday ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>{justClaimed ? `+${DAILY_BONUS_COINS} 🪙 erhalten!` : 'Täglicher Bonus abgeholt'}</span>
            </>
          ) : (
            <>
              <Gift className="w-4 h-4" />
              <span>MineBlock-Bonus abholen (+{DAILY_BONUS_COINS} 🪙)</span>
            </>
          )}
        </button>

        <Link
          href="/shop"
          className="py-2.5 px-4 bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
        >
          <span>Welle-3-Shop</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>

        <Link
          href="/news"
          className="py-2.5 px-4 bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center"
        >
          📰 News
        </Link>
      </div>
    </section>
  );
}
