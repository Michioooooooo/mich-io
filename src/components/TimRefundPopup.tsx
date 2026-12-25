'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { addCoins, playCoinSound } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import { Gift, CheckCircle2 } from 'lucide-react';

const REFUND_FLAG_KEY = 'mich_tim_refund_40k_2026_12_25';
const REFUND_AMOUNT = 40000;

export default function TimRefundPopup() {
  const [open, setOpen] = useState(false);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (localStorage.getItem(REFUND_FLAG_KEY) === '1') return;
    } catch {
      return;
    }

    const supabase = createClient();
    const checkUser = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        const user = data?.user;
        if (!user) return;

        const { data: profile } = await supabase
          .from('profiles')
          .select('username, display_name')
          .eq('id', user.id)
          .maybeSingle();

        const uname = (
          profile?.username ||
          user.user_metadata?.username ||
          user.email?.split('@')[0] ||
          ''
        )
          .toString()
          .trim()
          .toLowerCase();

        if (uname === 'tim') {
          setOpen(true);
        }
      } catch {}
    };

    checkUser();
  }, []);

  if (!open) return null;

  const handleClaim = () => {
    try {
      if (localStorage.getItem(REFUND_FLAG_KEY) === '1') {
        setOpen(false);
        return;
      }
      localStorage.setItem(REFUND_FLAG_KEY, '1');
    } catch {}
    addCoins(REFUND_AMOUNT);
    playCoinSound();
    syncStateToSupabaseAccount().catch(() => {});
    setClaimed(true);
    setTimeout(() => setOpen(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#16202d] border-2 border-[#66c0f4] shadow-2xl p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto bg-[#2a475e] border border-[#66c0f4]/60 flex items-center justify-center">
          {claimed ? (
            <CheckCircle2 className="w-9 h-9 text-[#beee11]" />
          ) : (
            <Gift className="w-9 h-9 text-[#beee11]" />
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#66c0f4]">
            Account-Gutschrift · @Tim
          </div>
          <h2 className="text-2xl font-black text-white">
            {claimed ? 'Erfolgreich gutgeschrieben!' : 'Rückerstattung erhalten!'}
          </h2>
          <p className="text-xs sm:text-sm text-[#c7d5e0] leading-relaxed">
            {claimed
              ? 'Die +40.000 🪙 wurden deinem Wallet gutgeschrieben und mit deinem Konto synchronisiert.'
              : 'Dein Account erhält einmalig eine Rückerstattung von +40.000 MichCoins.'}
          </p>
        </div>

        <div className="bg-[#0f1722] border border-[#2a475e] py-3 px-4 font-mono text-3xl font-black text-[#beee11]">
          +40.000 🪙
        </div>

        {!claimed && (
          <button
            type="button"
            onClick={handleClaim}
            className="w-full py-3 bg-[#5c7e10] hover:bg-[#75a114] text-white font-black uppercase tracking-wider text-sm cursor-pointer transition-colors"
          >
            40.000 🪙 jetzt abholen
          </button>
        )}
      </div>
    </div>
  );
}
