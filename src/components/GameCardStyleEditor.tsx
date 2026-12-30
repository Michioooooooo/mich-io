'use client';

import { useEffect, useState } from 'react';
import {
  CardBorderStyle,
  CardCornerStyle,
  CardHoverStyle,
  DEFAULT_GAME_CARD_STYLE,
  GAME_CARD_PRESETS,
  GameCardStyle,
  fetchGameCardStyle,
  getCardStyleCss,
  getLocalGameCardStyle,
  saveGameCardStyle,
} from '@/lib/gameCardStyleStore';
import { Check, Palette, RotateCcw, Save } from 'lucide-react';

interface GameCardStyleEditorProps {
  supabase: any;
  gameId: string;
  gameTitle: string;
  gameGenre: string;
  coverUrl?: string | null;
}

export default function GameCardStyleEditor({
  supabase,
  gameId,
  gameTitle,
  gameGenre,
  coverUrl,
}: GameCardStyleEditorProps) {
  const [style, setStyle] = useState<GameCardStyle>(DEFAULT_GAME_CARD_STYLE);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    setStyle(getLocalGameCardStyle(gameId));
    fetchGameCardStyle(supabase, gameId).then((remote) => {
      setStyle(remote);
    });
  }, [supabase, gameId]);

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(false);
    await saveGameCardStyle(supabase, gameId, style);
    setSaving(false);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2400);
  };

  const previewCss = style.enabled ? getCardStyleCss(style) : null;

  return (
    <section className="rounded-2xl bg-[#0e1522] border border-[#2a475e] p-5 sm:p-6 space-y-5 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center">
            <Palette className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-white">
              Custom Store-Karte (im Katalog)
            </h3>
            <p className="text-[11px] text-[#8f98a0]">
              Passe Farben, Rahmen, Glow, Ecken, Hover-Effekt &amp; eigenes Promo-Badge deiner Spielkarte im Store an!
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <span className="text-[11px] font-bold text-[#c7d5e0]">
            {style.enabled ? 'Custom aktiv' : 'Standard'}
          </span>
          <input
            type="checkbox"
            checked={style.enabled}
            onChange={(e) => setStyle((p) => ({ ...p, enabled: e.target.checked }))}
            className="w-4 h-4 accent-amber-400"
          />
        </label>
      </div>

      {/* 1-Click Presets */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
          1-Klick Karten-Vorlagen
        </div>
        <div className="flex flex-wrap gap-2">
          {GAME_CARD_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => setStyle({ ...p.style })}
              className="px-3 py-1.5 rounded-lg bg-[#070b12] hover:bg-white/10 border border-white/15 text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>{p.emoji}</span>
              <span>{p.name}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setStyle({ ...DEFAULT_GAME_CARD_STYLE })}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-[#94a3b8] cursor-pointer inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Standard
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(
              [
                ['bgFrom', 'Farbe oben'],
                ['bgTo', 'Farbe unten'],
                ['borderColor', 'Rahmen'],
                ['glowColor', 'Glow'],
                ['titleColor', 'Titel'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="space-y-1 block">
                <span className="text-[10px] font-bold uppercase text-[#94a3b8] block">
                  {label}
                </span>
                <input
                  type="color"
                  value={style[key]}
                  onChange={(e) =>
                    setStyle((p) => ({ ...p, [key]: e.target.value, enabled: true }))
                  }
                  className="w-full h-9 rounded-lg bg-[#070b12] border border-[#2a475e] cursor-pointer"
                />
              </label>
            ))}
          </div>

          {/* Style Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <span className="text-[10px] font-bold uppercase text-[#94a3b8]">Rahmen-Stil</span>
              <select
                value={style.borderStyle}
                onChange={(e) =>
                  setStyle((p) => ({ ...p, borderStyle: e.target.value as CardBorderStyle, enabled: true }))
                }
                className="w-full px-3 py-2 rounded-lg bg-[#070b12] border border-[#2a475e] text-xs text-white outline-none"
              >
                <option value="solid">Schlicht (Solid)</option>
                <option value="glow">Neon-Glow</option>
                <option value="gold">Dicker VIP-Rahmen</option>
                <option value="dashed">Gestrichelt</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[10px] font-bold uppercase text-[#94a3b8]">Ecken</span>
              <select
                value={style.corners}
                onChange={(e) =>
                  setStyle((p) => ({ ...p, corners: e.target.value as CardCornerStyle, enabled: true }))
                }
                className="w-full px-3 py-2 rounded-lg bg-[#070b12] border border-[#2a475e] text-xs text-white outline-none"
              >
                <option value="sharp">Eckig (Arcade)</option>
                <option value="rounded">Abgerundet</option>
                <option value="pill">Extra rund</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[10px] font-bold uppercase text-[#94a3b8]">Hover-Effekt</span>
              <select
                value={style.hoverEffect}
                onChange={(e) =>
                  setStyle((p) => ({ ...p, hoverEffect: e.target.value as CardHoverStyle, enabled: true }))
                }
                className="w-full px-3 py-2 rounded-lg bg-[#070b12] border border-[#2a475e] text-xs text-white outline-none"
              >
                <option value="lift">Hochschweben</option>
                <option value="scale">Zoom-Effekt</option>
                <option value="glow">Aufleuchten</option>
              </select>
            </label>
          </div>

          {/* Custom Promo Badge */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <label className="sm:col-span-6 space-y-1 block">
              <span className="text-[10px] font-bold uppercase text-[#94a3b8]">
                Eigenes Promo-Badge (optional, max. 24 Zeichen)
              </span>
              <input
                type="text"
                maxLength={24}
                value={style.badgeText}
                onChange={(e) =>
                  setStyle((p) => ({ ...p, badgeText: e.target.value, enabled: true }))
                }
                placeholder="z. B. SEASON 2 · MEGA UPDATE"
                className="w-full px-3 py-2 rounded-lg bg-[#070b12] border border-[#2a475e] text-xs text-white outline-none"
              />
            </label>
            <label className="sm:col-span-3 space-y-1 block">
              <span className="text-[10px] font-bold uppercase text-[#94a3b8]">Badge-Bg</span>
              <input
                type="color"
                value={style.badgeBg}
                onChange={(e) =>
                  setStyle((p) => ({ ...p, badgeBg: e.target.value, enabled: true }))
                }
                className="w-full h-9 rounded-lg bg-[#070b12] border border-[#2a475e] cursor-pointer"
              />
            </label>
            <label className="sm:col-span-3 space-y-1 block">
              <span className="text-[10px] font-bold uppercase text-[#94a3b8]">Badge-Text</span>
              <input
                type="color"
                value={style.badgeTextColor}
                onChange={(e) =>
                  setStyle((p) => ({ ...p, badgeTextColor: e.target.value, enabled: true }))
                }
                className="w-full h-9 rounded-lg bg-[#070b12] border border-[#2a475e] cursor-pointer"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Speichert...' : 'Store-Karte speichern'}</span>
            </button>
            {savedMsg && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                <Check className="w-4 h-4" /> Gespeichert!
              </span>
            )}
          </div>
        </div>

        {/* Live Store Card Preview */}
        <div className="lg:col-span-5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8] mb-2">
            Live-Vorschau im Store
          </div>
          <div
            className={`overflow-hidden transition-all duration-300 ${
              previewCss
                ? previewCss.className
                : 'bg-[#12121e] border border-white/10 rounded-3xl'
            }`}
            style={previewCss?.inlineStyle}
          >
            <div className="relative aspect-[16/10] bg-[#0a0f18] overflow-hidden">
              {coverUrl ? (
                <img src={coverUrl} alt={gameTitle} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl">🎮</div>
              )}
              <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                <span className="bg-sky-500/80 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded">
                  BROWSER
                </span>
                {style.enabled && style.badgeText.trim() && (
                  <span
                    className="text-[9px] font-black uppercase px-2 py-0.5 rounded shadow"
                    style={{ backgroundColor: style.badgeBg, color: style.badgeTextColor }}
                  >
                    {style.badgeText}
                  </span>
                )}
              </div>
              <span className="absolute bottom-2 left-2 bg-black/75 text-zinc-200 text-[9px] font-bold uppercase px-2 py-0.5 rounded">
                {gameGenre}
              </span>
            </div>
            <div className="p-4 space-y-1.5">
              <div
                className="font-extrabold text-base truncate"
                style={{ color: style.enabled ? style.titleColor : '#ffffff' }}
              >
                {gameTitle}
              </div>
              <div className="text-[11px] text-zinc-400">
                So erscheint deine Karte für alle Spieler im Store!
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
