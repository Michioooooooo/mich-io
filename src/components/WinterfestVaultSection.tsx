'use client';

import { useEffect, useState } from 'react';
import {
  SHOP_ITEMS,
  ShopItem,
  WINTERFEST_VAULT_END_ISO,
  buyShopItem,
  equipShopItem,
  getCoinsBalance,
  getEquippedCosmetics,
  getOwnedItemIds,
  isWinterfestVaultActive,
} from '@/lib/coinsStore';
import { Snowflake } from 'lucide-react';

export default function WinterfestVaultSection({
  onChanged,
}: {
  onChanged?: () => void;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [balance, setBalance] = useState(0);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [equipped, setEquipped] = useState<ReturnType<typeof getEquippedCosmetics>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const sync = () => {
    setBalance(getCoinsBalance());
    setOwnedIds(getOwnedItemIds());
    setEquipped(getEquippedCosmetics());
  };

  useEffect(() => {
    setNowMs(Date.now());
    sync();
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    window.addEventListener('mich-coins-updated', sync);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener('mich-coins-updated', sync);
    };
  }, []);

  if (nowMs === null || !isWinterfestVaultActive(nowMs)) return null;

  const vaultItems = SHOP_ITEMS.filter((i) => i.isWinterfestVault);
  const diff = Math.max(0, new Date(WINTERFEST_VAULT_END_ISO).getTime() - nowMs);
  const mins = String(Math.floor(diff / 60000)).padStart(2, '0');
  const secs = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');

  const isItemEquipped = (item: ShopItem) =>
    equipped.frame === item.id ||
    equipped.title === item.id ||
    equipped.nameGlow === item.id ||
    equipped.profileEffect === item.id ||
    equipped.soundPack === item.id;

  const handleBuy = (item: ShopItem) => {
    const res = buyShopItem(item.id);
    if (res.success) {
      setMsg(`✅ „${item.name}“ gesichert!`);
      sync();
      onChanged?.();
    } else {
      setMsg(`⚠️ ${res.error || 'Nicht genug MichCoins.'}`);
    }
    setTimeout(() => setMsg(null), 3000);
  };

  const handleEquip = (item: ShopItem) => {
    equipShopItem(item.id);
    setMsg(`✨ „${item.name}“ ausgerüstet!`);
    sync();
    onChanged?.();
    setTimeout(() => setMsg(null), 2500);
  };

  return (
    <section className="bg-gradient-to-br from-[#0a1f33] via-[#13293d] to-[#16202d] border border-sky-300/70 p-5 sm:p-6 space-y-4 shadow-[0_0_30px_rgba(125,211,252,0.22)]">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sky-300/25">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest bg-sky-300 text-[#0e141b] px-2 py-0.5">
            <Snowflake className="w-3 h-3" />
            <span>Winterfest-Tresor · 60 Min. Comeback</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Alle Winterfest-Items kurzzeitig zurück!
          </h2>
          <p className="text-xs text-sky-100/80">
            Nur für 60 Minuten (bis 00:30 Uhr) in diesem Extra-Bereich — gekaufte Items behältst du dauerhaft.
          </p>
        </div>
        <div className="bg-[#0f1722] border border-sky-300/60 px-4 py-2 text-center shrink-0">
          <div className="text-[9px] font-bold uppercase text-sky-300">Endet in</div>
          <div className="font-mono text-2xl font-black text-white tabular-nums">
            {mins}:{secs}
          </div>
        </div>
      </div>

      {msg && (
        <div className="text-xs font-bold px-3 py-2 bg-[#0f1722] border border-sky-300/50 text-sky-200">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {vaultItems.map((item) => {
          const owned = ownedIds.includes(item.id);
          const eq = isItemEquipped(item);
          const canAfford = balance >= item.price;
          return (
            <div
              key={item.id}
              className={`bg-[#0f1722] border p-3.5 flex flex-col justify-between gap-3 ${
                eq ? 'border-[#a4d007]' : 'border-sky-300/35 hover:border-sky-300'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xl">{item.icon}</span>
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-sky-300/20 text-sky-200 border border-sky-300/40">
                    Winterfest
                  </span>
                </div>
                <div className="text-sm font-bold text-white leading-snug">{item.name}</div>
                <p className="text-[11px] text-[#8f98a0] line-clamp-2">{item.description}</p>
              </div>

              {!owned ? (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleBuy(item)}
                  className="w-full py-1.5 bg-[#5c7e10] disabled:opacity-40 text-white text-xs font-black uppercase cursor-pointer"
                >
                  Kaufen · {item.price} 🪙
                </button>
              ) : item.type === 'game_theme' ? (
                <div className="w-full py-1.5 text-center bg-[#2a475e] text-[#beee11] text-[11px] font-bold">
                  Im Besitz ✓
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleEquip(item)}
                  className={`w-full py-1.5 text-xs font-bold uppercase cursor-pointer ${
                    eq
                      ? 'bg-[#4c6b22] text-[#beee11]'
                      : 'bg-[#2a475e] text-white'
                  }`}
                >
                  {eq ? 'Ausgerüstet ✓' : 'Ausrüsten'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
