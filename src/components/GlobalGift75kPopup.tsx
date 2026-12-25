'use client';

import { useEffect, useState } from 'react';
import { addCoins, playCoinSound } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import { Gift, CheckCircle2 } from 'lucide-react';

const GIFT_FLAG_KEY = 'mich_xmas_gift_75k_2026_12_25';
const GIFT_AMOUNT = 75000;

export default function GlobalGift75kPopup() {
  const [open, setOpen] = useState(false);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (localStorage.getItem(GIFT_FLAG_KEY) === '1') return;
      // Show shortly after page load so it feels smooth
      const t = window.setTimeout(() => setOpen(true), 450);
      return () => window.clearTimeout(t);
    } catch {}
  }, []);

  if (!open) return null;

  const handleClaim = () => {
    try {
      if (localStorage.getItem(GIFT_FLAG_KEY) === '1') {
        setOpen(false);
        return;
      }
      localStorage.setItem(GIFT_FLAG_KEY, '1');
    } catch {}
    addCoins(GIFT_AMOUNT);
    playCoinSound();
    syncStateToSupabaseAccount().catch(() => {});
    setClaimed(true);
    setTimeout(() => setOpen(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-[99] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#16202d] border-2 border-[#a4d007] shadow-[0_0_40px_rgba(164,208,7,0.3)] p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto bg-[#4c6b22] border border-[#a4d007] flex items-center justify-center">
          {claimed ? (
            <CheckCircle2 className="w-9 h-9 text-[#beee11]" />
          ) : (
            <Gift className="w-9 h-9 text-[#beee11]" />
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#beee11]">
            🎁 Weihnachtsgeschenk für alle
          </div>
          <h2 className="text-2xl font-black text-white">
            {claimed ? 'Frohe Weihnachten!' : 'Dein 75.000 🪙 Geschenk!'}
          </h2>
          <p className="text-xs sm:text-sm text-[#c7d5e0] leading-relaxed">
            {claimed
              ? 'Die +75.000 MichCoins sind jetzt auf deinem Wallet. Viel Spaß im Shop, Pass & bei deinen Games!'
              : 'Als Dankeschön schenkt mich.io jedem Spieler & Entwickler einmalig +75.000 MichCoins!'}
          </p>
        </div>

        <div className="bg-[#0f1722] border border-[#2a475e] py-3 px-4 font-mono text-3xl font-black text-[#beee11]">
          +75.000 🪙
        </div>

        {!claimed && (
          <button
            type="button"
            onClick={handleClaim}
            className="w-full py-3 bg-[#5c7e10] hover:bg-[#75a114] text-white font-black uppercase tracking-wider text-sm cursor-pointer transition-colors"
          >
            75.000 🪙 jetzt abholen
          </button>
        )}
      </div>
    </div>
  );
}
