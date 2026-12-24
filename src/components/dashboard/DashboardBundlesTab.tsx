'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Game } from '@/types/database';
import { euroToMichCoins } from '@/lib/gamePurchasesStore';
import {
  GameBundle,
  fetchAllBundles,
  saveBundle,
  deleteBundle,
} from '@/lib/bundlesStore';
import { PackagePlus, Trash2, Plus, Check, ExternalLink, Sparkles } from 'lucide-react';

interface Props {
  supabase: any;
  userId: string;
  username: string;
  games: Game[];
  onToast: (type: 'success' | 'error', text: string) => void;
}

export default function DashboardBundlesTab({
  supabase,
  userId,
  username,
  games,
  onToast,
}: Props) {
  const [bundles, setBundles] = useState<GameBundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Builder form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [discountPercent, setDiscountPercent] = useState(30);

  const loadBundles = async () => {
    setLoading(true);
    try {
      const all = await fetchAllBundles(supabase);
      setBundles(all.filter((b) => b.creatorId === userId));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBundles();
    const handler = () => loadBundles();
    window.addEventListener('mich-bundles-updated', handler);
    return () => window.removeEventListener('mich-bundles-updated', handler);
  }, [userId]);

  const toggleGame = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedGames = games.filter((g) => selectedIds.includes(g.id));
  const originalCoinsSum = selectedGames.reduce((sum, g) => {
    const baseEur = Number(g.min_price) > 0 ? Number(g.min_price) : 1.0;
    return sum + euroToMichCoins(baseEur);
  }, 0);
  const bundlePriceCoins = Math.max(
    10,
    Math.round(originalCoinsSum * ((100 - discountPercent) / 100))
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onToast('error', 'Bitte gib dem Bundle einen Namen.');
      return;
    }
    if (selectedIds.length < 2) {
      onToast('error', 'Wähle mindestens 2 deiner Spiele für ein Bundle aus.');
      return;
    }

    setSaving(true);
    try {
      const newBundle: GameBundle = {
        id: `bundle-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        creatorId: userId,
        creatorUsername: username || 'Creator',
        title: title.trim(),
        description:
          description.trim() ||
          `Sichere dir ${selectedIds.length} Spiele zusammen mit ${discountPercent} % Paket-Rabatt!`,
        gameIds: selectedIds,
        discountPercent,
        priceCoins: bundlePriceCoins,
        originalPriceCoins: originalCoinsSum,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      const res = await saveBundle(supabase, newBundle);
      setBundles(res.bundles.filter((b) => b.creatorId === userId));
      setTitle('');
      setDescription('');
      setSelectedIds([]);
      setDiscountPercent(30);
      onToast(
        'success',
        res.savedToSupabase
          ? `💳 Bundle "${newBundle.title}" erstellt & live im Shop!`
          : `💳 Bundle "${newBundle.title}" lokal gespeichert!`
      );
    } catch (err: any) {
      onToast('error', err?.message || 'Fehler beim Erstellen des Bundles.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (bundle: GameBundle) => {
    const updated = { ...bundle, isActive: !bundle.isActive };
    const res = await saveBundle(supabase, updated);
    setBundles(res.bundles.filter((b) => b.creatorId === userId));
    onToast(
      'success',
      updated.isActive ? 'Bundle aktiviert & im Shop sichtbar.' : 'Bundle pausiert.'
    );
  };

  const handleDelete = async (bundleId: string, name: string) => {
    if (!confirm(`Bundle "${name}" wirklich löschen?`)) return;
    const res = await deleteBundle(supabase, bundleId);
    setBundles(res.bundles.filter((b) => b.creatorId === userId));
    onToast('success', `Bundle "${name}" gelöscht.`);
  };

  return (
    <div className="space-y-6">
      {/* Builder Card */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-[#131320] border-2 border-white/15 p-6 sm:p-8 shadow-[6px_6px_0_rgba(0,0,0,0.45)] space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-white/10">
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <PackagePlus className="w-5 h-5 text-[#facc15]" />
              <span>💳 Bundle-Builder</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Packe 2 oder mehr deiner Spiele in ein rabattiertes Paket — Spieler schalten alle Spiele mit 1 Klick per MichCoins frei!
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/12 border-2 border-white/15 text-xs font-bold text-zinc-200"
          >
            <span>Bundles im Shop ansehen</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {games.length < 2 ? (
          <div className="rounded-xl bg-amber-500/10 border-2 border-amber-400/35 p-5 text-sm text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>
              Du hast aktuell <strong>{games.length}</strong> Spiel(e). Lade mindestens <strong>2 Spiele</strong> hoch, um ein Bundle zu erstellen!
            </span>
            <Link
              href="/dashboard/upload"
              className="px-4 py-2 rounded-xl bg-[#facc15] text-black font-black text-xs border-2 border-black shrink-0"
            >
              + Spiel hochladen
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Form + Game Selection */}
            <div className="lg:col-span-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-300 mb-1.5">
                    Bundle-Name *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="z. B. Ultimate Indie-Pack"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border-2 border-white/15 focus:border-[#facc15] outline-none text-sm text-white font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-zinc-300 mb-1.5">
                    Rabatt: <span className="text-[#facc15]">-{discountPercent} %</span>
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={70}
                    step={5}
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Number(e.target.value))}
                    className="w-full accent-[#facc15] mt-2 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-zinc-300 mb-1.5">
                  Kurzbeschreibung
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Alle meine Top-Games in einem Paket zum Vorteilspreis!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border-2 border-white/15 focus:border-[#facc15] outline-none text-sm text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-black uppercase tracking-wider text-zinc-300">
                  Spiele auswählen ({selectedIds.length} gewählt · mind. 2)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {games.map((g) => {
                    const checked = selectedIds.includes(g.id);
                    const baseEur = Number(g.min_price) > 0 ? Number(g.min_price) : 1.0;
                    const coins = euroToMichCoins(baseEur);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGame(g.id)}
                        className={`text-left flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                          checked
                            ? 'bg-[#facc15]/15 border-[#facc15] shadow-[3px_3px_0_0_#facc15]'
                            : 'bg-black/30 border-white/15 hover:border-white/35'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-lg bg-zinc-900 border border-white/15 overflow-hidden shrink-0">
                          {g.cover_url ? (
                            <img src={g.cover_url} alt={g.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-lg">🎮</div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-black text-white truncate">{g.title}</div>
                          <div className="text-[11px] text-zinc-400">
                            {Number(g.min_price) > 0 ? `${Number(g.min_price).toFixed(2)} €` : 'Free / Basis'} · {coins} 🪙
                          </div>
                        </div>
                        <div
                          className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-[#facc15] border-black text-black'
                              : 'border-white/25 text-transparent'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Live Preview Card */}
            <div className="lg:col-span-4 rounded-2xl bg-[#0b0b14] border-2 border-[#facc15]/60 p-5 flex flex-col justify-between gap-4 shadow-[4px_4px_0_0_#facc15]">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 bg-[#facc15] text-black border border-black">
                    LIVE-VORSCHAU
                  </span>
                  <span className="text-[10px] font-black text-emerald-300 bg-emerald-500/15 border border-emerald-400/40 px-2 py-0.5">
                    -{discountPercent} %
                  </span>
                </div>
                <h3 className="text-lg font-black text-white truncate">
                  {title.trim() || 'Dein Bundle-Name'}
                </h3>
                <p className="text-xs text-zinc-400 line-clamp-2">
                  {description.trim() || 'Wähle links mindestens 2 Spiele aus.'}
                </p>

                <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs">
                  <div className="flex justify-between text-zinc-400">
                    <span>Spiele enthalten:</span>
                    <span className="font-bold text-white">{selectedIds.length}x</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Einzelpreis gesamt:</span>
                    <span className="line-through">{originalCoinsSum.toLocaleString('de-DE')} 🪙</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-1">
                    <span className="font-black text-white">Bundle-Preis:</span>
                    <span className="text-xl font-black text-[#facc15]">
                      {selectedIds.length >= 2 ? bundlePriceCoins.toLocaleString('de-DE') : 0} 🪙
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || selectedIds.length < 2 || !title.trim()}
                className="w-full py-3 rounded-xl bg-[#facc15] hover:bg-amber-300 text-black font-black uppercase tracking-wider text-xs border-2 border-black shadow-[3px_3px_0_#000] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? 'Speichert...' : 'Bundle veröffentlichen'}</span>
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Existing Bundles */}
      <div className="rounded-2xl bg-[#131320] border-2 border-white/15 p-6 shadow-[6px_6px_0_rgba(0,0,0,0.45)] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#facc15]" />
            <span>Deine aktiven Bundles ({bundles.length})</span>
          </h3>
        </div>

        {loading ? (
          <p className="text-xs text-zinc-400">Lade Bundles...</p>
        ) : bundles.length === 0 ? (
          <p className="text-xs text-zinc-400">
            Noch keine Bundles erstellt. Nutze den Bundle-Builder oben, um dein erstes Spiele-Paket zu veröffentlichen!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bundles.map((b) => {
              const includedTitles = b.gameIds
                .map((id) => games.find((g) => g.id === id)?.title || 'Spiel')
                .join(' · ');
              return (
                <div
                  key={b.id}
                  className={`rounded-xl border-2 p-4 space-y-3 ${
                    b.isActive
                      ? 'bg-black/35 border-white/20'
                      : 'bg-black/20 border-white/10 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-white text-sm truncate">{b.title}</h4>
                        <span className="text-[10px] font-black px-2 py-0.5 bg-[#facc15] text-black border border-black">
                          -{b.discountPercent}%
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5 truncate">{includedTitles}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-zinc-500 line-through">
                        {b.originalPriceCoins.toLocaleString('de-DE')} 🪙
                      </div>
                      <div className="text-sm font-black text-[#facc15]">
                        {b.priceCoins.toLocaleString('de-DE')} 🪙
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10 gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(b)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-black border cursor-pointer ${
                        b.isActive
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                          : 'bg-zinc-800 text-zinc-300 border-white/15'
                      }`}
                    >
                      {b.isActive ? '● Aktiv im Shop' : '○ Pausiert'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id, b.title)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-black bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-400/35 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Löschen</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
