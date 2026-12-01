'use client';

import { useState, useEffect } from 'react';
import { Achievement, RARITY_CONFIG } from '@/lib/achievements';
import { Trophy, Sparkles, X } from 'lucide-react';

export default function TrophyToast() {
  const [activeToast, setActiveToast] = useState<{
    achievement: Achievement;
    key: number;
  } | null>(null);

  useEffect(() => {
    const handleUnlock = (e: any) => {
      const achievement = e.detail?.achievement as Achievement;
      if (achievement) {
        setActiveToast({
          achievement,
          key: Date.now(),
        });
      }
    };

    window.addEventListener('mich-achievement-unlocked', handleUnlock);
    return () => {
      window.removeEventListener('mich-achievement-unlocked', handleUnlock);
    };
  }, []);

  // Auto-dismiss after 5 seconds
  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [activeToast]);

  if (!activeToast) return null;

  const { achievement } = activeToast;
  const rarity = RARITY_CONFIG[achievement.rarity];

  return (
    <div className="fixed top-5 right-5 z-50 max-w-sm sm:max-w-md w-full animate-in slide-in-from-top-6 fade-in duration-300">
      <div
        className={`relative overflow-hidden rounded-2xl bg-[#12121e]/95 backdrop-blur-xl border-2 ${rarity.border} ${rarity.shadow} shadow-2xl p-4 sm:p-5 flex items-center gap-4 text-white`}
      >
        {/* Glow backdrop */}
        <div
          style={{ backgroundColor: `${rarity.color}25` }}
          className="absolute -top-12 -left-12 w-32 h-32 rounded-full blur-2xl pointer-events-none"
        />

        {/* Trophy Icon Box */}
        <div
          style={{
            borderColor: `${rarity.color}60`,
            boxShadow: `0 0 20px ${rarity.color}35`,
          }}
          className={`w-14 h-14 rounded-2xl ${rarity.bg} border-2 flex flex-col items-center justify-center shrink-0 text-2xl select-none`}
        >
          <span>{achievement.icon}</span>
        </div>

        {/* Text Info */}
        <div className="flex-1 min-w-0 pr-6">
          <div className="flex items-center gap-2 mb-0.5">
            <span
              style={{ color: rarity.color }}
              className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
            >
              <Trophy className="w-3 h-3 fill-current" />
              Trophäe freigeschaltet!
            </span>
            <span className="text-[10px] bg-white/10 px-1.5 py-0.2 rounded font-bold text-zinc-300">
              +{achievement.xp} XP
            </span>
            <span className="text-[10px] bg-amber-400/15 border border-amber-400/30 px-1.5 py-0.2 rounded font-bold text-amber-300">
              +{achievement.rarity === 'platinum' ? 250 : achievement.rarity === 'gold' ? 100 : achievement.rarity === 'silver' ? 50 : 25} 🪙
            </span>
            <span
              style={{ color: rarity.color }}
              className="text-[10px] font-semibold capitalize"
            >
              • {rarity.label}
            </span>
          </div>

          <h4 className="text-base font-extrabold text-white truncate tracking-tight">
            {achievement.title}
          </h4>

          <p className="text-xs text-zinc-300 line-clamp-2 mt-0.5 leading-snug">
            {achievement.description}
          </p>

          {achievement.gameTitle && (
            <span className="inline-block mt-1 text-[10px] text-zinc-400 font-medium">
              Spiel: {achievement.gameTitle}
            </span>
          )}
        </div>

        {/* Close Button */}
        <button
          onClick={() => setActiveToast(null)}
          className="absolute top-3 right-3 p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Animated Progress bar line */}
        <div
          style={{ backgroundColor: rarity.color }}
          className="absolute bottom-0 left-0 h-1 w-full animate-[shrink_5s_linear_forwards]"
        />
      </div>
    </div>
  );
}
