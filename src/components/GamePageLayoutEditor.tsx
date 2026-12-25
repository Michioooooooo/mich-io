'use client';

import { useEffect, useState } from 'react';
import {
  DEFAULT_GAME_PAGE_LAYOUT,
  GameCustomWidget,
  GamePageLayoutConfig,
  GamePageSectionId,
  GameWidgetType,
  SECTION_LABELS,
  WIDGET_TEMPLATES,
  fetchGamePageLayout,
  saveGamePageLayout,
} from '@/lib/gamePageLayoutStore';
import {
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Save,
  LayoutTemplate,
} from 'lucide-react';

interface Props {
  supabase: any;
  gameId: string;
}

export default function GamePageLayoutEditor({ supabase, gameId }: Props) {
  const [config, setConfig] = useState<GamePageLayoutConfig>(DEFAULT_GAME_PAGE_LAYOUT);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!gameId) return;
    fetchGamePageLayout(supabase, gameId).then(setConfig);
  }, [gameId]);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.order.length) return;
    const nextOrder = [...config.order];
    [nextOrder[idx], nextOrder[target]] = [nextOrder[target], nextOrder[idx]];
    setConfig({ ...config, order: nextOrder });
  };

  const toggleHidden = (id: GamePageSectionId) => {
    const isHidden = config.hidden.includes(id);
    setConfig({
      ...config,
      hidden: isHidden ? config.hidden.filter((x) => x !== id) : [...config.hidden, id],
    });
  };

  const addWidget = (type: GameWidgetType) => {
    const tpl = WIDGET_TEMPLATES[type];
    const next: GameCustomWidget = {
      id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: tpl.type,
      title: tpl.title,
      items: tpl.items.map((it) => ({ ...it })),
    };
    setConfig({ ...config, widgets: [...config.widgets, next] });
  };

  const removeWidget = (id: string) => {
    setConfig({ ...config, widgets: config.widgets.filter((w) => w.id !== id) });
  };

  const updateWidgetTitle = (id: string, title: string) => {
    setConfig({
      ...config,
      widgets: config.widgets.map((w) => (w.id === id ? { ...w, title } : w)),
    });
  };

  const updateWidgetItem = (
    widgetId: string,
    itemIdx: number,
    field: 'label' | 'value' | 'url',
    val: string
  ) => {
    setConfig({
      ...config,
      widgets: config.widgets.map((w) => {
        if (w.id !== widgetId) return w;
        const items = [...w.items];
        items[itemIdx] = { ...items[itemIdx], [field]: val };
        return { ...w, items };
      }),
    });
  };

  const addWidgetItem = (widgetId: string, isLink: boolean) => {
    setConfig({
      ...config,
      widgets: config.widgets.map((w) =>
        w.id === widgetId
          ? {
              ...w,
              items: [
                ...w.items,
                isLink
                  ? { label: 'Neuer Link', value: 'Öffnen', url: 'https://' }
                  : { label: 'Begriff', value: 'Beschreibung' },
              ],
            }
          : w
      ),
    });
  };

  const removeWidgetItem = (widgetId: string, itemIdx: number) => {
    setConfig({
      ...config,
      widgets: config.widgets.map((w) =>
        w.id === widgetId
          ? { ...w, items: w.items.filter((_, idx) => idx !== itemIdx) }
          : w
      ),
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    const res = await saveGamePageLayout(supabase, gameId, config);
    setNotice(
      res.savedToSupabase
        ? '✓ Layout & Custom-Widgets gespeichert und live auf deiner Spieleseite!'
        : '💾 Lokal gespeichert (global sichtbar sobald Supabase erreichbar ist).'
    );
    setSaving(false);
    setTimeout(() => setNotice(null), 4000);
  };

  return (
    <div className="bg-[#16202d] border border-[#2a475e] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2a475e]">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <LayoutTemplate className="w-5 h-5 text-[#66c0f4]" />
            <span>Spieleseite umbauen: Reihenfolge &amp; Custom-Widgets</span>
          </h3>
          <p className="text-xs text-[#8fa3b0] mt-0.5">
            Sortiere alle Blöcke auf deiner <strong>/games/[slug]</strong>-Seite frei, blende Bereiche ein/aus und füge eigene Karten hinzu!
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#5c7e10] hover:bg-[#75a114] text-white font-bold text-xs uppercase cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Speichert...' : 'Layout speichern'}</span>
        </button>
      </div>

      {notice && (
        <div className="p-3 bg-[#4c6b22]/30 border border-[#a4d007]/50 text-[#beee11] text-xs font-bold">
          {notice}
        </div>
      )}

      {/* 1. REIHENFOLGE & SICHTBARKEIT */}
      <div className="space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wider text-[#66c0f4]">
          1. Blöcke sortieren &amp; ein-/ausblenden
        </div>
        <div className="space-y-2">
          {config.order.map((id, idx) => {
            const meta = SECTION_LABELS[id];
            const hidden = config.hidden.includes(id);
            return (
              <div
                key={id}
                className={`flex items-center justify-between gap-3 p-3 border ${
                  hidden
                    ? 'bg-[#0f1722]/50 border-[#2a475e]/50 opacity-60'
                    : 'bg-[#0f1722] border-[#2a475e]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-[#66c0f4] w-5 text-center">
                    {idx + 1}.
                  </span>
                  <span className="text-lg">{meta.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{meta.label}</div>
                    <div className="text-[10px] text-[#8fa3b0] truncate">{meta.desc}</div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 bg-[#2a475e] hover:bg-[#3d6c8e] disabled:opacity-30 text-white cursor-pointer"
                    title="Nach oben"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === config.order.length - 1}
                    className="p-1.5 bg-[#2a475e] hover:bg-[#3d6c8e] disabled:opacity-30 text-white cursor-pointer"
                    title="Nach unten"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHidden(id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                      hidden
                        ? 'bg-[#1b2838] text-[#8fa3b0] border border-[#2a475e]'
                        : 'bg-[#4c6b22] text-[#beee11]'
                    }`}
                  >
                    {hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{hidden ? 'Aus' : 'An'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. CUSTOM-KARTEN & EIGEN-WIDGETS */}
      <div className="space-y-3 pt-4 border-t border-[#2a475e]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#66c0f4]">
            2. Custom-Karten &amp; Eigen-Widgets ({config.widgets.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { type: 'controls', label: '+ Tastenbelegung' },
                { type: 'patchnotes', label: '+ Patchnotes' },
                { type: 'credits', label: '+ Team-Credits' },
                { type: 'cta_links', label: '+ Link-Buttons' },
              ] as { type: GameWidgetType; label: string }[]
            ).map((btn) => (
              <button
                key={btn.type}
                type="button"
                onClick={() => addWidget(btn.type)}
                className="px-2.5 py-1.5 bg-[#2a475e] hover:bg-[#66c0f4] hover:text-[#0e141b] text-white text-[11px] font-bold cursor-pointer transition-colors"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {config.widgets.length === 0 ? (
          <p className="text-xs text-[#8fa3b0] bg-[#0f1722] border border-dashed border-[#2a475e] p-4 text-center">
            Noch keine eigenen Karten angelegt — klicke oben auf z. B. <strong>+ Tastenbelegung</strong> oder <strong>+ Patchnotes</strong>!
          </p>
        ) : (
          <div className="space-y-4">
            {config.widgets.map((w) => (
              <div
                key={w.id}
                className="bg-[#0f1722] border border-[#2a475e] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={w.title}
                    onChange={(e) => updateWidgetTitle(w.id, e.target.value)}
                    className="flex-1 bg-[#16202d] border border-[#2a475e] px-3 py-1.5 text-sm font-bold text-white outline-none focus:border-[#66c0f4]"
                  />
                  <button
                    type="button"
                    onClick={() => removeWidget(w.id)}
                    className="p-2 text-red-400 hover:bg-red-500/15 cursor-pointer"
                    title="Widget löschen"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  {w.items.map((it, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={it.label}
                        onChange={(e) => updateWidgetItem(w.id, idx, 'label', e.target.value)}
                        placeholder={w.type === 'controls' ? 'Taste' : 'Titel'}
                        className={`${
                          w.type === 'cta_links' ? 'col-span-3' : 'col-span-4'
                        } bg-[#16202d] border border-[#2a475e] px-2.5 py-1.5 text-xs text-white outline-none`}
                      />
                      <input
                        type="text"
                        value={it.value}
                        onChange={(e) => updateWidgetItem(w.id, idx, 'value', e.target.value)}
                        placeholder={w.type === 'controls' ? 'Aktion' : 'Text'}
                        className={`${
                          w.type === 'cta_links' ? 'col-span-3' : 'col-span-7'
                        } bg-[#16202d] border border-[#2a475e] px-2.5 py-1.5 text-xs text-[#c7d5e0] outline-none`}
                      />
                      {w.type === 'cta_links' && (
                        <input
                          type="url"
                          value={it.url || ''}
                          onChange={(e) => updateWidgetItem(w.id, idx, 'url', e.target.value)}
                          placeholder="https://..."
                          className="col-span-5 bg-[#16202d] border border-[#2a475e] px-2.5 py-1.5 text-xs text-[#66c0f4] outline-none"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => removeWidgetItem(w.id, idx)}
                        className="col-span-1 text-center text-red-400 hover:text-red-300 text-xs font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => addWidgetItem(w.id, w.type === 'cta_links')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#66c0f4] hover:text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Zeile hinzufügen</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
