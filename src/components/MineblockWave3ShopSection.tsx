'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  SHOP_ITEMS,
  buyShopItem,
  equipShopItem,
  getCoinsBalance,
  getEquippedCosmetics,
  getOwnedItemIds,
} from '@/lib/coinsStore';
import {
  formatWave3Countdown,
  getMineblockWave3RemainingMs,
  isMineblockWave3Active,
} from '@/lib/mineblockWave3Store';
import { Check, Clock, Sparkles } from 'lucide-react';

interface MineblockWave3ShopSectionProps {
  onChanged?: () => void;
}

export default function MineblockWave3ShopSection({
  onChanged,
}: MineblockWave3ShopSectionProps) {
  const [remainingMs, setRemainingMs] = useState(0);
  const [active, setActive] = useState(false);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [equipped, setEquipped] = useState(getEquippedCosmetics());
  const [balance, setBalance] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  const sync = () => {
    setOwnedIds(getOwnedItemIds());
    setEquipped(getEquippedCosmetics());
    setBalance(getCoinsBalance());
  };

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      setActive(isMineblockWave3Active(now));
      setRemainingMs(getMineblockWave3RemainingMs(now));
    };
    tick();
    sync();
    const timer = window.setInterval(tick, 1000);
    window.addEventListener('mich-coins-updated', sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('mich-coins-updated', sync);
    };
  }, []);

  if (!active) return null;

  const wave3Items = SHOP_ITEMS.filter((i) => i.isMineblockWave3);

  const isItemEquipped = (id: string) =>
    equipped.frameId === id ||
    equipped.nameGlowId === id ||
    equipped.titleId === id ||
    equipped.profileEffectId === id ||
    equipped.gameThemeId === id;

  const handleBuy = (id: string, name: string) => {
    const res = buyShopItem(id);
    if (res.success) {
      setMsg(`✓ ${name} freigeschaltet! Jetzt auch im Spind (/locker) ausrüstbar.`);
      sync();
      onChanged?.();
    } else {
      setMsg(res.error || 'Kauf fehlgeschlagen.');
    }
    setTimeout(() => setMsg(null), 3500);
  };

  return (
    <section className="mb-8 relative overflow-hidden bg-gradient-to-br from-[#120826] via-[#0c1824] to-[#0a1d19] border-2 border-violet-400/75 shadow-[0_0_40px_rgba(139,92,246,0.28)] p-5 sm:p-6 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-400/35 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-gradient-to-r from-violet-500 to-emerald-400 text-black text-[10px] font-black uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Kooperation · 60-Minuten-Drop</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            ⚔️ MineBlock × mich.io — Welle 3
          </h2>
          <p className="text-xs text-[#c7d5e0]">
            5 exklusive Welle-3-Items — nur für <strong className="text-emerald-300">60 Minuten</strong> im Shop! Gekaufte Items bleiben dauerhaft in deinem{' '}
            <Link href="/locker" className="text-cyan-300 underline hover:text-white">
              Spind (/locker)
            </Link>
            .
          </p>
        </div>

        <div className="shrink-0 bg-black/55 border border-emerald-400/60 px-4 py-2.5 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>Endet in</span>
          </div>
          <div className="font-mono text-2xl font-black text-white tabular-nums">
            {formatWave3Countdown(remainingMs)}
          </div>
        </div>
      </div>

      {msg && (
        <div className="px-3.5 py-2 bg-black/60 border border-emerald-400/70 text-xs font-bold text-emerald-200">
          {msg}
        </div>
      )}

      {/* 5 Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {wave3Items.map((item) => {
          const owned = ownedIds.includes(item.id);
          const isEq = isItemEquipped(item.id);
          const canAfford = balance >= item.price;

          return (
            <div
              key={item.id}
              className="bg-black/45 border border-violet-400/45 hover:border-emerald-400 p-4 flex flex-col justify-between gap-3 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-3xl">{item.icon}</span>
                  <span className="px-1.5 py-0.5 bg-violet-500/25 border border-violet-300/60 text-violet-200 text-[9px] font-black uppercase">
                    Welle 3
                  </span>
                </div>
                <div className="text-sm font-black text-white leading-tight">
                  {item.name}
                </div>
                <p className="text-[11px] text-[#9fb3c8] leading-snug">
                  {item.description}
                </p>
              </div>

              {owned ? (
                <button
                  type="button"
                  onClick={() => {
                    equipShopItem(item.id);
                    sync();
                    onChanged?.();
                  }}
                  className={`w-full py-2 text-[11px] font-black uppercase cursor-pointer inline-flex items-center justify-center gap-1 ${
                    isEq
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400'
                      : 'bg-violet-600 hover:bg-violet-500 text-white'
                  }`}
                >
                  {isEq ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Ausgerüstet</span>
                    </>
                  ) : (
                    <span>Ausrüsten</span>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleBuy(item.id, item.name)}
                  disabled={!canAfford}
                  className="w-full py-2 bg-gradient-to-r from-violet-600 to-emerald-500 hover:brightness-110 disabled:opacity-50 text-white font-black text-[11px] uppercase cursor-pointer disabled:cursor-not-allowed"
                >
                  {item.price} 🪙 Kaufen
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
