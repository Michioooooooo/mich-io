'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  SHOP_ITEMS,
  TIMADMIN_NULLPUNKT_ITEM_IDS,
  grantItemsAndEquip,
  isZeroPointExclusiveUser,
} from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import { CheckCircle2, Gift, Sparkles } from 'lucide-react';

const GIFT_FLAG_KEY = 'mich_timadmin_nullpunkt_pack_2026_12_28';

export default function TimAdminNullpunktGiftPopup() {
  const [open, setOpen] = useState(false);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (localStorage.getItem(GIFT_FLAG_KEY) === '1') return;
    } catch {
      return;
    }

    let cancelled = false;
    async function check() {
      try {
        const supabase = createClient();
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;
        if (!user || cancelled) return;

        let username =
          user.user_metadata?.username ||
          user.user_metadata?.display_name ||
          user.email?.split('@')[0] ||
          '';

        if (!isZeroPointExclusiveUser(username)) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('username')
            .eq('id', user.id)
            .maybeSingle();
          if (prof?.username) username = prof.username;
        }

        if (!cancelled && isZeroPointExclusiveUser(username)) {
          setOpen(true);
        }
      } catch {}
    }

    const t = window.setTimeout(check, 700);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, []);

  if (!open) return null;

  const packItems = SHOP_ITEMS.filter((i) =>
    TIMADMIN_NULLPUNKT_ITEM_IDS.includes(i.id)
  );

  const handleClaim = () => {
    try {
      if (localStorage.getItem(GIFT_FLAG_KEY) === '1') {
        setOpen(false);
        return;
      }
      localStorage.setItem(GIFT_FLAG_KEY, '1');
    } catch {}
    grantItemsAndEquip(TIMADMIN_NULLPUNKT_ITEM_IDS);
    syncStateToSupabaseAccount().catch(() => {});
    setClaimed(true);
  };

  return (
    <div className="fixed inset-0 z-[105] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg overflow-hidden bg-gradient-to-br from-[#0e1033] via-[#132459] to-[#2c1258] border-2 border-cyan-300 shadow-[0_0_55px_rgba(56,189,248,0.45),0_0_38px_rgba(168,85,247,0.4)] p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto bg-black/40 border-2 border-white ring-4 ring-cyan-300/70 flex items-center justify-center">
          {claimed ? (
            <CheckCircle2 className="w-9 h-9 text-[#beee11]" />
          ) : (
            <Gift className="w-9 h-9 text-cyan-200" />
          )}
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-cyan-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>1/1 Exklusiv-Geschenk für @TimADMIN</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-200 to-purple-300">
            {claimed ? 'Voll-Pack ausgerüstet!' : 'Nullpunkt (Fortnite) Voll-Pack'}
          </h2>
          <p className="text-xs sm:text-sm text-[#dbeafe] leading-relaxed">
            {claimed
              ? 'Alle 5 echten Nullpunkt-Items liegen jetzt in deinem Spind (/locker) und sind sofort aktiv!'
              : 'Nur für deinen Account @TimADMIN: Hole dir alle 5 echten 1/1 Nullpunkt-Cosmetics direkt in deinen Spind!'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
          {packItems.map((item) => (
            <div
              key={item.id}
              className="bg-black/40 border border-cyan-300/40 px-3 py-2 flex items-center gap-2.5"
            >
              <span className="text-xl shrink-0">{item.icon}</span>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{item.name}</div>
                <div className="text-[10px] text-cyan-200/80 uppercase">{item.type}</div>
              </div>
            </div>
          ))}
        </div>

        {claimed ? (
          <div className="flex flex-col sm:flex-row gap-2">
            <Link
              href="/locker"
              onClick={() => setOpen(false)}
              className="flex-1 py-3 bg-cyan-400 hover:bg-cyan-300 text-[#06101f] font-black uppercase tracking-wider text-xs"
            >
              🎒 Im Spind ansehen
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="py-3 px-5 bg-white/10 hover:bg-white/20 text-white font-bold uppercase tracking-wider text-xs cursor-pointer"
            >
              Schließen
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleClaim}
            className="w-full py-3 bg-gradient-to-r from-cyan-400 via-sky-300 to-purple-400 hover:brightness-110 text-[#071022] font-black uppercase tracking-wider text-sm cursor-pointer transition-all"
          >
            ◉ Alle 5 Items abholen &amp; ausrüsten
          </button>
        )}
      </div>
    </div>
  );
}
