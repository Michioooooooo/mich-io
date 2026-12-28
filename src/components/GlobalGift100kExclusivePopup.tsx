'use client';

import { useEffect, useState } from 'react';
import { addCoins, playCoinSound } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import { Gift, CheckCircle2 } from 'lucide-react';

const GIFT_FLAG_KEY = 'mich_exclusive_gift_100k_2026_12_28';
const GIFT_AMOUNT = 100000;

export default function GlobalGift100kExclusivePopup() {
  const [open, setOpen] = useState(false);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (localStorage.getItem(GIFT_FLAG_KEY) === '1') return;
      const t = window.setTimeout(() => setOpen(true), 600);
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
    <div className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0f1722] border-2 border-[#66c0f4] shadow-[0_0_44px_rgba(102,192,244,0.35)] p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto bg-[#2a475e] border border-[#66c0f4] flex items-center justify-center">
          {claimed ? (
            <CheckCircle2 className="w-9 h-9 text-[#beee11]" />
          ) : (
            <Gift className="w-9 h-9 text-amber-300" />
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#66c0f4]">
            🎁 Trost-Geschenk für alle
          </div>
          <h2 className="text-2xl font-black text-white">
            {claimed ? 'Gutgeschrieben!' : 'Deine 100.000 🪙 MichCoins!'}
          </h2>
          <p className="text-xs sm:text-sm text-[#c7d5e0] leading-relaxed">
            {claimed
              ? 'Die +100.000 MichCoins sind jetzt auf deinem Wallet. Viel Spaß im Shop, in der Bank & bei MichBank Tycoon!'
              : 'Weil es zuletzt so viele exklusive Features & Deals gab, schenkt das mich.io Team allen Spielern einmalig +100.000 MichCoins als Trost!'}
          </p>
        </div>

        <div className="bg-black/50 border border-amber-300/60 py-3 px-4 font-mono text-3xl font-black text-amber-300">
          +100.000 🪙
        </div>

        {!claimed && (
          <button
            type="button"
            onClick={handleClaim}
            className="w-full py-3 bg-[#66c0f4] hover:bg-[#82cff9] text-[#0b131e] font-black uppercase tracking-wider text-sm cursor-pointer transition-colors"
          >
            100.000 🪙 jetzt abholen
          </button>
        )}
      </div>
    </div>
  );
}
