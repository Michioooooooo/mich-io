'use client';

import { useEffect, useState } from 'react';
import {
  CurrencyPack,
  createCurrencyPack,
  deleteCurrencyPack,
  fetchGameCurrencyPacks,
  getEffectiveCurrencyPackPrice,
  updateCurrencyPackDiscount,
} from '@/lib/inGameCurrencyStore';
import { Code, Coins, Copy, Plus, Trash2 } from 'lucide-react';

interface Props {
  supabase: any;
  gameId: string;
}

const ICONS = ['💎', '🪙', '⭐', '⚡', '🔥', '👑', '🔮', '🧪', '💰', '🎟️'];

export default function GameCurrencyEditor({ supabase, gameId }: Props) {
  const [packs, setPacks] = useState<CurrencyPack[]>([]);
  const [currencyName, setCurrencyName] = useState('Gems');
  const [currencyIcon, setCurrencyIcon] = useState('💎');
  const [amount, setAmount] = useState(500);
  const [priceCoins, setPriceCoins] = useState(120);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [bonusLabel, setBonusLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!gameId) return;
    fetchGameCurrencyPacks(supabase, gameId).then(setPacks);
  }, [gameId]);

  const handleCreate = async () => {
    if (!currencyName.trim() || amount <= 0 || priceCoins <= 0) return;
    setSaving(true);
    setNotice(null);
    try {
      const { pack, savedToSupabase } = await createCurrencyPack(supabase, {
        game_id: gameId,
        currency_name: currencyName.trim(),
        currency_icon: currencyIcon,
        amount: Math.max(1, Math.round(amount)),
        price_coins: Math.max(1, Math.round(priceCoins)),
        discount_percent: Math.max(0, Math.min(90, Math.round(discountPercent))),
        bonus_label: bonusLabel.trim() || undefined,
      });
      setPacks((prev) => [pack, ...prev]);
      setBonusLabel('');
      setDiscountPercent(0);
      setNotice(
        savedToSupabase
          ? `✓ Paket "${pack.amount} ${pack.currency_icon} ${pack.currency_name}" veröffentlicht & live auf deiner Spieleseite!`
          : 'Lokal gespeichert!'
      );
      setTimeout(() => setNotice(null), 4000);
    } finally {
      setSaving(false);
    }
  };

  const sampleSnippet = `<script>
// Ingame-Währung automatisch von mich.io empfangen!
window.addEventListener('message', (e) => {
  if (e.data?.type === 'MICH_CURRENCY_GRANT') {
    const { orderId, amount, currencyName } = e.data;
    // Hier die gekaufte Menge in deinem Spiel gutschreiben:
    console.log('Erhalten:', amount, currencyName);
    // Wichtig: Auslieferung bestätigen, damit es nur 1x gutgeschrieben wird!
    window.parent.postMessage({ type: 'MICH_CURRENCY_ACK', orderId }, '*');
  }
});
// Beim Spielstart offene Käufe abrufen:
window.parent.postMessage({ type: 'MICH_CHECK_CURRENCY' }, '*');
</script>`;

  return (
    <div className="bg-[#16202d] border border-[#2a475e] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2a475e]">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#beee11]" />
            <span>💎 In-Game-Währung für MichCoins verkaufen</span>
          </h3>
          <p className="text-xs text-[#8fa3b0] mt-0.5">
            Spieler kaufen Pakete deiner eigenen In-Game-Währung (z. B. Gems, Gold) mit MichCoins — die Gutschrift wird per <code className="text-[#66c0f4]">postMessage</code> direkt ins laufende Spiel geliefert!
          </p>
        </div>
        <span className="font-mono text-xs font-bold px-3 py-1 bg-[#0f1722] border border-[#2a475e] text-[#66c0f4]">
          {packs.length} {packs.length === 1 ? 'Paket' : 'Pakete'}
        </span>
      </div>

      {notice && (
        <div className="p-3 bg-[#4c6b22]/30 border border-[#a4d007]/50 text-[#beee11] text-xs font-bold">
          {notice}
        </div>
      )}

      {/* Create Box (div instead of nested form to prevent page reload!) */}
      <div className="bg-[#0f1722] border border-[#2a475e] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8fa3b0] mb-1">
              Währungs-Name
            </label>
            <input
              type="text"
              value={currencyName}
              onChange={(e) => setCurrencyName(e.target.value)}
              placeholder="z. B. Gems / Gold"
              className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-xs text-white outline-none focus:border-[#66c0f4]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8fa3b0] mb-1">
              Menge im Spiel
            </label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-xs text-white outline-none focus:border-[#66c0f4]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8fa3b0] mb-1">
              Preis (MichCoins 🪙)
            </label>
            <input
              type="number"
              min={1}
              value={priceCoins}
              onChange={(e) => setPriceCoins(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-xs text-white outline-none focus:border-[#66c0f4]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8fa3b0] mb-1">
              Bonus-Badge (optional)
            </label>
            <input
              type="text"
              value={bonusLabel}
              onChange={(e) => setBonusLabel(e.target.value)}
              placeholder="z. B. +100 BONUS"
              className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-xs text-white outline-none focus:border-[#66c0f4]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#8fa3b0] mb-1">
              Rabatt (%)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {[0, 10, 20, 30, 50].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setDiscountPercent(pct)}
                  className={`px-2 py-1.5 text-[11px] font-bold border cursor-pointer ${
                    discountPercent === pct
                      ? 'bg-rose-500 text-white border-rose-300'
                      : 'bg-[#16202d] text-[#c7d5e0] border-[#2a475e]'
                  }`}
                >
                  {pct === 0 ? '0%' : `-${pct}%`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase text-[#8fa3b0] mr-1">Icon:</span>
            {ICONS.map((ic) => (
              <button
                key={ic}
                type="button"
                onClick={() => setCurrencyIcon(ic)}
                className={`w-8 h-8 text-base border cursor-pointer ${
                  currencyIcon === ic
                    ? 'bg-[#66c0f4]/30 border-[#66c0f4]'
                    : 'bg-[#16202d] border-[#2a475e] hover:border-white/40'
                }`}
              >
                {ic}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCreate}
            disabled={saving || !currencyName.trim()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#5c7e10] hover:bg-[#75a114] text-white font-bold text-xs uppercase cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Speichert...' : 'Paket erstellen'}</span>
          </button>
        </div>
      </div>

      {/* Active Currency Packs */}
      {packs.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {packs.map((p) => {
            const disc = Math.max(0, Math.min(90, Math.round(Number(p.discount_percent) || 0)));
            const effPrice = getEffectiveCurrencyPackPrice(p);
            return (
            <div
              key={p.id}
              className="bg-[#0f1722] border border-[#2a475e] p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xl">{p.currency_icon}</span>
                    <span className="font-black text-sm text-white">
                      {p.amount.toLocaleString('de-DE')} {p.currency_name}
                    </span>
                    {disc > 0 && (
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-rose-500 text-white">
                        -{disc}%
                      </span>
                    )}
                    {p.bonus_label && (
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-[#4c6b22] text-[#beee11]">
                        {p.bonus_label}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-amber-300 mt-1 flex items-center gap-2">
                    {disc > 0 && (
                      <span className="line-through text-[#8f98a0]">
                        {p.price_coins.toLocaleString('de-DE')}
                      </span>
                    )}
                    <span>Preis: {effPrice.toLocaleString('de-DE')} 🪙</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteCurrencyPack(supabase, gameId, p.id);
                    setPacks((prev) => prev.filter((x) => x.id !== p.id));
                  }}
                  className="p-2 text-red-400 hover:bg-red-500/15 cursor-pointer"
                  title="Paket löschen"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-[#2a475e]/70">
                <span className="text-[10px] font-bold uppercase text-[#8f98a0] mr-1">Rabatt:</span>
                {[0, 10, 20, 30, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={async () => {
                      const updated = await updateCurrencyPackDiscount(supabase, gameId, p.id, pct);
                      setPacks(updated);
                    }}
                    className={`px-2 py-0.5 text-[10px] font-bold border cursor-pointer ${
                      disc === pct
                        ? 'bg-rose-500 text-white border-rose-300'
                        : 'bg-[#16202d] text-[#8f98a0] border-[#2a475e] hover:text-white'
                    }`}
                  >
                    {pct === 0 ? '0%' : `-${pct}%`}
                  </button>
                ))}
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* JavaScript Integration Snippet */}
      <div className="bg-[#0f1722] border border-[#66c0f4]/30 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#66c0f4]">
            <Code className="w-4 h-4" />
            <span>JavaScript-Code für automatische Ingame-Gutschrift</span>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(sampleSnippet);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="inline-flex items-center gap-1 px-3 py-1 bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-[11px] font-bold cursor-pointer"
          >
            <Copy className="w-3 h-3" />
            <span>{copied ? 'Kopiert ✓' : 'JS-Code kopieren'}</span>
          </button>
        </div>
        <pre className="bg-black/60 border border-[#2a475e] p-3 text-[11px] font-mono text-[#beee11] overflow-x-auto leading-relaxed">
          {sampleSnippet}
        </pre>
      </div>
    </div>
  );
}
