'use client';

import { useEffect, useState } from 'react';
import {
  DEFAULT_VIP_DISCOUNT,
  GameVipDiscountRule,
  VipDiscountTierId,
  fetchGameVipDiscount,
  saveGameVipDiscount,
} from '@/lib/vipCardDiscountStore';
import { CreditCard } from 'lucide-react';

export default function GameVipDiscountEditor({
  supabase,
  gameId,
}: {
  supabase: any;
  gameId: string;
}) {
  const [rule, setRule] = useState<GameVipDiscountRule>(DEFAULT_VIP_DISCOUNT);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchGameVipDiscount(supabase, gameId).then(setRule);
  }, [supabase, gameId]);

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(null);
    const ok = await saveGameVipDiscount(supabase, gameId, rule);
    setSaving(false);
    setSavedMsg(
      ok ? '✅ VIP-Bankkarten-Rabatt gespeichert!' : '⚠️ Lokal gespeichert (Supabase offline).'
    );
    setTimeout(() => setSavedMsg(null), 3000);
  };

  return (
    <div className="bg-[#0f1722] border border-amber-400/40 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-black uppercase text-amber-300 flex items-center gap-1.5">
            <CreditCard className="w-4 h-4" />
            <span>💳 VIP-Bankkarten-Rabatt (Extra-Rabatt)</span>
          </div>
          <p className="text-[11px] text-[#8f98a0] mt-0.5">
            Besitzer der gewählten mich.io Bankkarte bekommen automatisch Extra-Rabatt auf dieses Spiel!
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRule((r) => ({ ...r, enabled: !r.enabled }))}
          className={`px-3 py-1 text-[11px] font-black uppercase border cursor-pointer ${
            rule.enabled
              ? 'bg-[#5c7e10] text-[#beee11] border-[#a4d007]'
              : 'bg-[#16202d] text-[#8f98a0] border-[#2a475e]'
          }`}
        >
          {rule.enabled ? 'AKTIV' : 'AUS'}
        </button>
      </div>

      {rule.enabled && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#2a475e]">
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
              Benötigte Bankkarte
            </label>
            <select
              value={rule.minTier}
              onChange={(e) =>
                setRule((r) => ({ ...r, minTier: e.target.value as VipDiscountTierId }))
              }
              className="w-full px-3 py-2 text-xs"
            >
              <option value="silver">Silber Card (ab 5.000 🪙)</option>
              <option value="gold">Gold Card (ab 25.000 🪙)</option>
              <option value="platinum">Platin Card (ab 75.000 🪙)</option>
              <option value="black">Black Card (ab 200.000 🪙)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
              Extra-Rabatt (%)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[10, 15, 20, 25, 35, 50].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setRule((r) => ({ ...r, discountPercent: pct }))}
                  className={`px-2.5 py-1.5 text-xs font-bold border cursor-pointer ${
                    rule.discountPercent === pct
                      ? 'bg-amber-400 text-black border-amber-200'
                      : 'bg-[#16202d] text-[#c7d5e0] border-[#2a475e]'
                  }`}
                >
                  -{pct}%
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-4 py-1.5 bg-[#5c7e10] disabled:opacity-50 text-white text-xs font-black uppercase cursor-pointer"
        >
          {saving ? 'Speichere...' : 'VIP-Rabatt speichern'}
        </button>
        {savedMsg && <span className="text-xs font-bold text-[#beee11]">{savedMsg}</span>}
      </div>
    </div>
  );
}
