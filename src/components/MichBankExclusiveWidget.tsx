'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { addCoins, playCoinSound } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import {
  PublicBankCardRecord,
  fetchAllPublicBankCards,
  getBankState,
  getBankVipTier,
  getWeeklyInterestRate,
} from '@/lib/bankStore';
import { Gift, Landmark, TrendingUp } from 'lucide-react';

const BONUS_KEY = 'mich_tycoon_daily_bonus_v1';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export default function MichBankExclusiveWidget({
  supabase,
}: {
  supabase: any;
}) {
  const [vaultBalance, setVaultBalance] = useState(0);
  const [weeklyPct, setWeeklyPct] = useState(3);
  const [publicCards, setPublicCards] = useState<PublicBankCardRecord[]>([]);
  const [claimedToday, setClaimedToday] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setVaultBalance(getBankState().vaultBalance);
      setWeeklyPct(Math.round(getWeeklyInterestRate() * 100));
      try {
        setClaimedToday(localStorage.getItem(BONUS_KEY) === todayKey());
      } catch {}
    };
    sync();
    fetchAllPublicBankCards(supabase).then(setPublicCards);
    window.addEventListener('mich-bank-updated', sync);
    window.addEventListener('mich-coins-updated', sync);
    return () => {
      window.removeEventListener('mich-bank-updated', sync);
      window.removeEventListener('mich-coins-updated', sync);
    };
  }, [supabase]);

  const { current: tier } = getBankVipTier(vaultBalance);
  const isGoldPlus = vaultBalance >= 25000;
  const bonusAmount = isGoldPlus ? 500 : 250;
  const totalServerVault = publicCards.reduce((sum, r) => sum + (r.vaultBalance || 0), 0);

  const handleClaimBonus = () => {
    if (claimedToday) return;
    addCoins(bonusAmount);
    playCoinSound();
    try {
      localStorage.setItem(BONUS_KEY, todayKey());
    } catch {}
    syncStateToSupabaseAccount().catch(() => {});
    setClaimedToday(true);
    setToast(`🎁 +${bonusAmount} 🪙 Tycoon-Spieler-Bonus gutgeschrieben!`);
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <section className="bg-gradient-to-br from-[#0a1d2e] via-[#13293d] to-[#2e2206] border border-amber-300/80 p-5 sm:p-6 space-y-4 shadow-[0_0_40px_rgba(251,191,36,0.22),0_0_24px_rgba(102,192,244,0.2)]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-gradient-to-r from-[#66c0f4] to-amber-300 text-[#0e141b] text-[10px] font-black uppercase tracking-wider px-2 py-0.5">
              ★ EXKLUSIV · NUR HIER
            </span>
            <span className="bg-[#0f1722] border border-amber-300/50 text-amber-300 text-[10px] font-bold uppercase px-2 py-0.5">
              Live Zentralbank-Cockpit
            </span>
          </div>
          <h3 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2">
            <Landmark className="w-5 h-5 text-amber-300" />
            <span>Offizielle MichBank Tycoon Edition</span>
          </h3>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            href="/bank"
            className="px-3.5 py-2 bg-[#2a475e] text-white text-xs font-bold uppercase border border-[#66c0f4]/50"
          >
            🏦 Zur Bank &amp; Glücksrad
          </Link>
          <Link
            href="/creator/michiooffizial"
            className="px-3.5 py-2 bg-[#0f1722] text-[#66c0f4] text-xs font-bold uppercase border border-[#66c0f4]/50"
          >
            ✓ Team-Profil
          </Link>
        </div>
      </div>

      {/* Live Bank Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#0f1722]/90 border border-[#2a475e] p-3">
          <div className="text-[10px] font-bold uppercase text-[#8f98a0]">Dein Tresor (/bank)</div>
          <div className="font-mono text-lg font-black text-[#beee11] mt-0.5">
            {vaultBalance.toLocaleString('de-DE')} 🪙
          </div>
        </div>
        <div className="bg-[#0f1722]/90 border border-[#2a475e] p-3">
          <div className="text-[10px] font-bold uppercase text-[#8f98a0]">Deine VIP-Karte</div>
          <div className="text-sm font-black mt-1" style={{ color: tier.accentColor }}>
            💳 {tier.name}
          </div>
        </div>
        <div className="bg-[#0f1722]/90 border border-[#2a475e] p-3">
          <div className="text-[10px] font-bold uppercase text-[#8f98a0]">Live-Zinssatz</div>
          <div className="font-mono text-lg font-black text-[#66c0f4] mt-0.5 flex items-center gap-1">
            <TrendingUp className="w-4 h-4" />
            <span>+{weeklyPct} %</span>
          </div>
        </div>
        <div className="bg-[#0f1722]/90 border border-[#2a475e] p-3">
          <div className="text-[10px] font-bold uppercase text-[#8f98a0]">
            mich.io Tresor-Gesamt
          </div>
          <div className="font-mono text-lg font-black text-amber-300 mt-0.5">
            {totalServerVault.toLocaleString('de-DE')} 🪙
          </div>
          <div className="text-[9px] text-[#8f98a0]">
            {publicCards.length} registrierte Karten
          </div>
        </div>
      </div>

      {/* Daily Tycoon Player Bonus */}
      <div className="bg-[#0f1722]/90 border border-amber-300/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-black uppercase text-amber-300 flex items-center gap-1.5">
            <Gift className="w-4 h-4" />
            <span>Täglicher Tycoon-Spieler-Bonus (1× pro Tag)</span>
          </div>
          <p className="text-[11px] text-[#c7d5e0] mt-0.5">
            {isGoldPlus
              ? 'Gold Card+ Bonus aktiv: Du erhältst heute +500 🪙 direkt in dein Wallet!'
              : 'Gratis +250 🪙 für MichBank-Tycoon-Spieler (mit Gold Card+ sogar +500 🪙!).'}
          </p>
        </div>
        <button
          type="button"
          disabled={claimedToday}
          onClick={handleClaimBonus}
          className="px-5 py-2.5 bg-[#5c7e10] disabled:opacity-45 text-white text-xs font-black uppercase cursor-pointer shrink-0"
        >
          {claimedToday ? 'Heute abgeholt ✓' : `+${bonusAmount} 🪙 abholen`}
        </button>
      </div>

      {toast && (
        <div className="text-xs font-black px-3 py-2 bg-[#4c6b22]/40 border border-[#a4d007] text-[#beee11]">
          {toast}
        </div>
      )}
    </section>
  );
}
