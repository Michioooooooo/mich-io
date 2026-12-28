'use client';

import { useEffect, useState } from 'react';
import { addCoins, playCoinSound } from '@/lib/coinsStore';
import { addSeasonXp } from '@/lib/seasonPassStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import { Gift, Sparkles } from 'lucide-react';

interface WheelSlice {
  id: string;
  label: string;
  coins: number;
  xp?: number;
  weight: number;
  color: string;
}

const SLICES: WheelSlice[] = [
  { id: 'c50', label: '50 🪙', coins: 50, weight: 28, color: '#2a475e' },
  { id: 'c100', label: '100 🪙', coins: 100, weight: 24, color: '#1b2838' },
  { id: 'c250', label: '250 🪙', coins: 250, weight: 18, color: '#3b7da6' },
  { id: 'xp', label: '75🪙+XP', coins: 75, xp: 150, weight: 12, color: '#4c6b22' },
  { id: 'c500', label: '500 🪙', coins: 500, weight: 9, color: '#5c7e10' },
  { id: 'c1000', label: '1.000 🪙', coins: 1000, weight: 5, color: '#7c3aed' },
  { id: 'c2500', label: '2.500 🪙', coins: 2500, weight: 3, color: '#d97706' },
  { id: 'c5000', label: '5.000 🏆', coins: 5000, weight: 1, color: '#be123c' },
];

const WHEEL_KEY = 'mich_daily_wheel_v1';

interface WheelSave {
  lastSpinDate: string; // YYYY-MM-DD
  lastRewardLabel: string;
  totalWon: number;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readWheelSave(): WheelSave {
  if (typeof window === 'undefined') {
    return { lastSpinDate: '', lastRewardLabel: '', totalWon: 0 };
  }
  try {
    const raw = localStorage.getItem(WHEEL_KEY);
    if (!raw) return { lastSpinDate: '', lastRewardLabel: '', totalWon: 0 };
    const p = JSON.parse(raw) as Partial<WheelSave>;
    return {
      lastSpinDate: p.lastSpinDate || '',
      lastRewardLabel: p.lastRewardLabel || '',
      totalWon: Math.max(0, Math.floor(Number(p.totalWon) || 0)),
    };
  } catch {
    return { lastSpinDate: '', lastRewardLabel: '', totalWon: 0 };
  }
}

function pickWeightedSliceIndex(): number {
  const total = SLICES.reduce((acc, s) => acc + s.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SLICES.length; i++) {
    r -= SLICES[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}

export default function MichCoinsWheel({
  onWon,
}: {
  onWon?: (label: string, coins: number) => void;
}) {
  const [save, setSave] = useState<WheelSave>({
    lastSpinDate: '',
    lastRewardLabel: '',
    totalWon: 0,
  });
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winBanner, setWinBanner] = useState<string | null>(null);

  useEffect(() => {
    setSave(readWheelSave());
  }, []);

  const alreadySpunToday = save.lastSpinDate === todayKey();
  const sliceDeg = 360 / SLICES.length;

  const conicGradient = SLICES.map(
    (s, i) => `${s.color} ${i * sliceDeg}deg ${(i + 1) * sliceDeg}deg`
  ).join(', ');

  const handleSpin = () => {
    if (spinning || alreadySpunToday) return;
    setSpinning(true);
    setWinBanner(null);

    const winIndex = pickWeightedSliceIndex();
    const wonSlice = SLICES[winIndex];
    // Land pointer (top = 0deg) right in the center of the winning slice
    const targetCenter = winIndex * sliceDeg + sliceDeg / 2;
    const extraSpins = 360 * 6;
    const finalRot = rotation + extraSpins + (360 - (rotation % 360)) + (360 - targetCenter);
    setRotation(finalRot);

    window.setTimeout(() => {
      addCoins(wonSlice.coins);
      if (wonSlice.xp) {
        addSeasonXp(wonSlice.xp);
      }
      playCoinSound();
      const nextSave: WheelSave = {
        lastSpinDate: todayKey(),
        lastRewardLabel: wonSlice.xp
          ? `+${wonSlice.coins} 🪙 & +${wonSlice.xp} XP`
          : `+${wonSlice.coins.toLocaleString('de-DE')} 🪙`,
        totalWon: save.totalWon + wonSlice.coins,
      };
      try {
        localStorage.setItem(WHEEL_KEY, JSON.stringify(nextSave));
      } catch {}
      syncStateToSupabaseAccount().catch(() => {});
      setSave(nextSave);
      setWinBanner(`🎉 Gewinn: ${nextSave.lastRewardLabel}!`);
      setSpinning(false);
      onWon?.(nextSave.lastRewardLabel, wonSlice.coins);
    }, 4200);
  };

  return (
    <section className="bg-[#16202d] border border-[#2a475e] p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center shadow-xl">
      {/* Wheel */}
      <div className="md:col-span-5 flex flex-col items-center justify-center relative py-2">
        {/* Top Pointer */}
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
            {SLICES.map((s, i) => {
              const angle = i * sliceDeg + sliceDeg / 2;
              return (
                <div
                  key={s.id}
                  style={{
                    transform: `rotate(${angle}deg)`,
                  }}
                  className="absolute inset-0 flex justify-center pt-5 pointer-events-none"
                >
                  <span className="text-[11px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
          {/* Center Cap */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-[#0f1722] border-2 border-[#beee11] flex items-center justify-center text-lg shadow-xl">
              🎰
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="md:col-span-7 space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#beee11]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>1× täglich gratis</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Tägliches MichCoins-Glücksrad
          </h2>
          <p className="text-xs sm:text-sm text-[#c7d5e0]/85 leading-relaxed">
            Drehe einmal pro Tag kostenlos und gewinne zwischen{' '}
            <strong className="text-white">50</strong> und{' '}
            <strong className="text-[#beee11]">5.000 🪙</strong> oder extra Season-Pass-XP!
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="bg-[#0f1722] border border-[#2a475e] p-3">
            <div className="text-[10px] uppercase font-bold text-[#8f98a0]">Letzter Gewinn</div>
            <div className="font-mono font-black text-[#beee11] mt-0.5">
              {save.lastRewardLabel || '—'}
            </div>
          </div>
          <div className="bg-[#0f1722] border border-[#2a475e] p-3">
            <div className="text-[10px] uppercase font-bold text-[#8f98a0]">Gesamt gewonnen</div>
            <div className="font-mono font-black text-white mt-0.5">
              +{save.totalWon.toLocaleString('de-DE')} 🪙
            </div>
          </div>
        </div>

        {winBanner && (
          <div className="px-4 py-2.5 bg-[#4c6b22]/40 border border-[#a4d007] text-[#beee11] text-sm font-black">
            {winBanner}
          </div>
        )}

        <button
          type="button"
          disabled={spinning || alreadySpunToday}
          onClick={handleSpin}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#5c7e10] disabled:opacity-45 text-white text-sm font-black uppercase tracking-wider cursor-pointer w-full sm:w-auto"
        >
          <Gift className="w-4 h-4" />
          <span>
            {spinning
              ? 'Rad dreht sich...'
              : alreadySpunToday
              ? 'Heute bereits gedreht (morgen wieder!)'
              : 'Jetzt gratis drehen!'}
          </span>
        </button>
      </div>
    </section>
  );
}
