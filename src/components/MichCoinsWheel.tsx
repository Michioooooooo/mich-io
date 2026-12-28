'use client';

import { useEffect, useState } from 'react';
import { addCoins, getCoinsBalance, playCoinSound, spendCoins } from '@/lib/coinsStore';
import { addSeasonXp } from '@/lib/seasonPassStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import { Coins, Gift, Lock, Sparkles } from 'lucide-react';

interface WheelSlice {
  id: string;
  label: string;
  coins: number;
  xp?: number;
  weight: number;
  color: string;
}

type WheelTierId = 'standard' | 'gold' | 'black';

interface WheelTierConfig {
  id: WheelTierId;
  name: string;
  minVault: number;
  extraSpinCost: number;
  badgeClass: string;
  slices: WheelSlice[];
}

const WHEEL_TIERS: WheelTierConfig[] = [
  {
    id: 'standard',
    name: 'Standard-Rad',
    minVault: 0,
    extraSpinCost: 150,
    badgeClass: 'bg-[#2a475e] text-[#66c0f4] border-[#4f7ea3]',
    slices: [
      { id: 'c50', label: '50 🪙', coins: 50, weight: 28, color: '#2a475e' },
      { id: 'c100', label: '100 🪙', coins: 100, weight: 24, color: '#1b2838' },
      { id: 'c250', label: '250 🪙', coins: 250, weight: 18, color: '#3b7da6' },
      { id: 'xp', label: '75🪙+XP', coins: 75, xp: 150, weight: 12, color: '#4c6b22' },
      { id: 'c500', label: '500 🪙', coins: 500, weight: 9, color: '#5c7e10' },
      { id: 'c1000', label: '1.000 🪙', coins: 1000, weight: 5, color: '#7c3aed' },
      { id: 'c2500', label: '2.500 🪙', coins: 2500, weight: 3, color: '#d97706' },
      { id: 'c5000', label: '5.000 🏆', coins: 5000, weight: 1, color: '#be123c' },
    ],
  },
  {
    id: 'gold',
    name: 'Gold-Rad',
    minVault: 25000,
    extraSpinCost: 450,
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/70',
    slices: [
      { id: 'g250', label: '250 🪙', coins: 250, weight: 28, color: '#5c3d08' },
      { id: 'g400', label: '400 🪙', coins: 400, weight: 22, color: '#784e0a' },
      { id: 'g650', label: '650 🪙', coins: 650, weight: 16, color: '#9c6610' },
      { id: 'gxp', label: '450🪙+XP', coins: 450, xp: 300, weight: 12, color: '#4c6b22' },
      { id: 'g1000', label: '1.000 🪙', coins: 1000, weight: 10, color: '#b45309' },
      { id: 'g2500', label: '2.500 🪙', coins: 2500, weight: 6, color: '#7c3aed' },
      { id: 'g5000', label: '5.000 🪙', coins: 5000, weight: 4, color: '#d97706' },
      { id: 'g10000', label: '10k 🏆', coins: 10000, weight: 2, color: '#be123c' },
    ],
  },
  {
    id: 'black',
    name: 'Black-Card-Rad',
    minVault: 200000,
    extraSpinCost: 950,
    badgeClass: 'bg-black text-[#beee11] border-[#beee11]/80',
    slices: [
      { id: 'b500', label: '500 🪙', coins: 500, weight: 26, color: '#111318' },
      { id: 'b800', label: '800 🪙', coins: 800, weight: 22, color: '#1c2029' },
      { id: 'b1500', label: '1.500 🪙', coins: 1500, weight: 17, color: '#27303f' },
      { id: 'bxp', label: '1k🪙+XP', coins: 1000, xp: 600, weight: 12, color: '#3b570d' },
      { id: 'b3000', label: '3.000 🪙', coins: 3000, weight: 10, color: '#5c7e10' },
      { id: 'b7500', label: '7.500 🪙', coins: 7500, weight: 7, color: '#6d28d9' },
      { id: 'b12500', label: '12,5k 🪙', coins: 12500, weight: 4, color: '#d97706' },
      { id: 'b25000', label: '25k 🏆', coins: 25000, weight: 2, color: '#be123c' },
    ],
  },
];

const MAX_EXTRA_SPINS_PER_DAY = 3;
const WHEEL_KEY = 'mich_daily_wheel_v2';

interface WheelSave {
  lastSpinDate: string;
  extraSpinsUsedToday: number;
  lastRewardLabel: string;
  totalWon: number;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readWheelSave(): WheelSave {
  if (typeof window === 'undefined') {
    return { lastSpinDate: '', extraSpinsUsedToday: 0, lastRewardLabel: '', totalWon: 0 };
  }
  try {
    const raw = localStorage.getItem(WHEEL_KEY) || localStorage.getItem('mich_daily_wheel_v1');
    if (!raw) return { lastSpinDate: '', extraSpinsUsedToday: 0, lastRewardLabel: '', totalWon: 0 };
    const p = JSON.parse(raw) as Partial<WheelSave>;
    const isToday = p.lastSpinDate === todayKey();
    return {
      lastSpinDate: p.lastSpinDate || '',
      extraSpinsUsedToday: isToday ? Math.max(0, Number(p.extraSpinsUsedToday) || 0) : 0,
      lastRewardLabel: p.lastRewardLabel || '',
      totalWon: Math.max(0, Math.floor(Number(p.totalWon) || 0)),
    };
  } catch {
    return { lastSpinDate: '', extraSpinsUsedToday: 0, lastRewardLabel: '', totalWon: 0 };
  }
}

function pickWeightedSliceIndex(slices: WheelSlice[]): number {
  const total = slices.reduce((acc, s) => acc + s.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < slices.length; i++) {
    r -= slices[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}

export default function MichCoinsWheel({
  vaultBalance = 0,
  onWon,
}: {
  vaultBalance?: number;
  onWon?: (label: string, coins: number) => void;
}) {
  const [save, setSave] = useState<WheelSave>({
    lastSpinDate: '',
    extraSpinsUsedToday: 0,
    lastRewardLabel: '',
    totalWon: 0,
  });
  const [selectedTierId, setSelectedTierId] = useState<WheelTierId>('standard');
  const [walletBalance, setWalletBalance] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winBanner, setWinBanner] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    setSave(readWheelSave());
    setWalletBalance(getCoinsBalance());
    const onCoins = () => setWalletBalance(getCoinsBalance());
    window.addEventListener('mich-coins-updated', onCoins);
    return () => window.removeEventListener('mich-coins-updated', onCoins);
  }, []);

  const tier = WHEEL_TIERS.find((t) => t.id === selectedTierId) || WHEEL_TIERS[0];
  const tierUnlocked = vaultBalance >= tier.minVault;
  const freeSpinAvailable = save.lastSpinDate !== todayKey();
  const extraSpinsLeft = Math.max(0, MAX_EXTRA_SPINS_PER_DAY - save.extraSpinsUsedToday);

  const sliceDeg = 360 / tier.slices.length;
  const conicGradient = tier.slices
    .map((s, i) => `${s.color} ${i * sliceDeg}deg ${(i + 1) * sliceDeg}deg`)
    .join(', ');

  const runSpin = (isExtra: boolean) => {
    if (spinning || !tierUnlocked) return;
    setErrMsg(null);
    setWinBanner(null);

    if (isExtra) {
      if (extraSpinsLeft <= 0) {
        setErrMsg('Alle Extra-Drehs für heute aufgebraucht.');
        return;
      }
      const pay = spendCoins(tier.extraSpinCost);
      if (!pay.success) {
        setErrMsg(`Nicht genug MichCoins! Du brauchst ${tier.extraSpinCost} 🪙.`);
        return;
      }
      setWalletBalance(getCoinsBalance());
    }

    setSpinning(true);
    const winIndex = pickWeightedSliceIndex(tier.slices);
    const wonSlice = tier.slices[winIndex];
    const targetCenter = winIndex * sliceDeg + sliceDeg / 2;
    const extraSpins = 360 * 6;
    const finalRot = rotation + extraSpins + (360 - (rotation % 360)) + (360 - targetCenter);
    setRotation(finalRot);

    window.setTimeout(() => {
      addCoins(wonSlice.coins);
      if (wonSlice.xp) addSeasonXp(wonSlice.xp);
      playCoinSound();
      const nextSave: WheelSave = {
        lastSpinDate: todayKey(),
        extraSpinsUsedToday: isExtra ? save.extraSpinsUsedToday + 1 : save.extraSpinsUsedToday,
        lastRewardLabel: wonSlice.xp
          ? `+${wonSlice.coins.toLocaleString('de-DE')} 🪙 & +${wonSlice.xp} XP`
          : `+${wonSlice.coins.toLocaleString('de-DE')} 🪙`,
        totalWon: save.totalWon + wonSlice.coins,
      };
      try {
        localStorage.setItem(WHEEL_KEY, JSON.stringify(nextSave));
      } catch {}
      syncStateToSupabaseAccount().catch(() => {});
      setSave(nextSave);
      setWalletBalance(getCoinsBalance());
      setWinBanner(`🎉 (${tier.name}) Gewinn: ${nextSave.lastRewardLabel}!`);
      setSpinning(false);
      onWon?.(nextSave.lastRewardLabel, wonSlice.coins);
    }, 4200);
  };

  return (
    <section className="bg-[#16202d] border border-[#2a475e] p-6 space-y-5 shadow-xl">
      {/* VIP Wheel Tier Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2a475e]">
        <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#beee11]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>1× täglich gratis · + bis zu {MAX_EXTRA_SPINS_PER_DAY} Extra-Drehs</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {WHEEL_TIERS.map((t) => {
            const unlocked = vaultBalance >= t.minVault;
            const active = selectedTierId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                disabled={spinning}
                onClick={() => {
                  setSelectedTierId(t.id);
                  setErrMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                  active
                    ? 'bg-[#2a475e] text-white border-[#66c0f4]'
                    : 'bg-[#0f1722] text-[#8f98a0] border-[#2a475e] hover:text-white'
                }`}
              >
                {!unlocked && <Lock className="w-3 h-3 text-amber-300" />}
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Wheel */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative py-2">
          <div
            aria-hidden="true"
            className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-[#beee11] z-20 -mb-2 drop-shadow-md"
          />
          <div className="relative w-60 h-60 sm:w-64 sm:h-64 rounded-full border-4 border-[#66c0f4] shadow-[0_0_30px_rgba(102,192,244,0.3)] overflow-hidden">
            <div
              style={{
                background: `conic-gradient(${conicGradient})`,
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 4s cubic-bezier(0.15, 0.88, 0.18, 1)' : 'none',
              }}
              className="w-full h-full relative rounded-full"
            >
              {tier.slices.map((s, i) => (
                <div
                  key={s.id}
                  style={{ transform: `rotate(${i * sliceDeg + sliceDeg / 2}deg)` }}
                  className="absolute inset-0 flex justify-center pt-5 pointer-events-none"
                >
                  <span className="text-[11px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-12 h-12 rounded-full bg-[#0f1722] border-2 border-[#beee11] flex items-center justify-center text-lg shadow-xl">
                {tierUnlocked ? '🎰' : '🔒'}
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="md:col-span-7 space-y-4">
          <div className="space-y-1.5">
            <span className={`inline-block text-[10px] font-black uppercase px-2 py-0.5 border ${tier.badgeClass}`}>
              {tier.name}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Tägliches MichCoins-Glücksrad
            </h2>
            <p className="text-xs sm:text-sm text-[#c7d5e0]/85 leading-relaxed">
              {tierUnlocked ? (
                <>
                  Gewinne auf diesem Rad:{' '}
                  <strong className="text-white">
                    {tier.slices[0].coins.toLocaleString('de-DE')}
                  </strong>{' '}
                  bis{' '}
                  <strong className="text-[#beee11]">
                    {tier.slices[tier.slices.length - 1].coins.toLocaleString('de-DE')} 🪙
                  </strong>{' '}
                  + Bonus-Season-XP!
                </>
              ) : (
                <>
                  Für das <strong className="text-amber-300">{tier.name}</strong> brauchst du{' '}
                  <strong className="text-white">
                    {tier.minVault.toLocaleString('de-DE')} 🪙
                  </strong>{' '}
                  im `/bank`-Tresor.
                </>
              )}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="bg-[#0f1722] border border-[#2a475e] p-2.5">
              <div className="text-[9px] uppercase font-bold text-[#8f98a0]">Letzter Gewinn</div>
              <div className="font-mono font-black text-[#beee11] mt-0.5 truncate">
                {save.lastRewardLabel || '—'}
              </div>
            </div>
            <div className="bg-[#0f1722] border border-[#2a475e] p-2.5">
              <div className="text-[9px] uppercase font-bold text-[#8f98a0]">Gesamt gewonnen</div>
              <div className="font-mono font-black text-white mt-0.5 truncate">
                +{save.totalWon.toLocaleString('de-DE')} 🪙
              </div>
            </div>
            <div className="bg-[#0f1722] border border-[#2a475e] p-2.5">
              <div className="text-[9px] uppercase font-bold text-[#8f98a0]">Extra-Drehs</div>
              <div className="font-mono font-black text-[#66c0f4] mt-0.5">
                {extraSpinsLeft} / {MAX_EXTRA_SPINS_PER_DAY}
              </div>
            </div>
          </div>

          {winBanner && (
            <div className="px-4 py-2.5 bg-[#4c6b22]/40 border border-[#a4d007] text-[#beee11] text-sm font-black">
              {winBanner}
            </div>
          )}
          {errMsg && (
            <div className="px-4 py-2 bg-rose-500/20 border border-rose-400/60 text-rose-200 text-xs font-bold">
              {errMsg}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            {freeSpinAvailable ? (
              <button
                type="button"
                disabled={spinning || !tierUnlocked}
                onClick={() => runSpin(false)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#5c7e10] disabled:opacity-45 text-white text-xs sm:text-sm font-black uppercase tracking-wider cursor-pointer"
              >
                <Gift className="w-4 h-4" />
                <span>{spinning ? 'Rad dreht sich...' : 'Gratis drehen!'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={
                  spinning ||
                  !tierUnlocked ||
                  extraSpinsLeft <= 0 ||
                  walletBalance < tier.extraSpinCost
                }
                onClick={() => runSpin(true)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#2a475e] disabled:opacity-45 text-white text-xs sm:text-sm font-black uppercase tracking-wider cursor-pointer border border-[#66c0f4]/60"
              >
                <Coins className="w-4 h-4 text-[#beee11]" />
                <span>
                  {spinning
                    ? 'Rad dreht sich...'
                    : extraSpinsLeft <= 0
                    ? 'Alle Drehs aufgebraucht'
                    : `Extra-Dreh · ${tier.extraSpinCost} 🪙`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
