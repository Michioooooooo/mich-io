'use client';

import { useEffect, useState } from 'react';
import {
  GameWebsiteConfig,
  WebsiteBlock,
  WebsiteBlockType,
  createEmptyBlock,
  fetchGameWebsiteConfig,
  generateAiGameWebsite,
  saveGameWebsiteConfig,
} from '@/lib/gameWebsiteStore';
import GameWebsiteRenderer from '@/components/GameWebsiteRenderer';
import {
  Wand2,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Trash2,
  Plus,
  Save,
  Globe,
} from 'lucide-react';

interface GameWebsiteBuilderPanelProps {
  gameId: string;
  gameTitle: string;
  gameGenre: string;
  defaultAccentColor: string;
}

const BLOCK_LABELS: Record<WebsiteBlockType, string> = {
  hero: '🦸 Hero / Banner',
  status: '🟢 Live-Status-Board',
  features: '✨ Feature-Karten',
  roadmap: '🗺️ Roadmap',
  blog: '📰 Blog / Dev-Posts',
  faq: '❓ FAQ / Hilfe',
};

export default function GameWebsiteBuilderPanel({
  gameId,
  gameTitle,
  gameGenre,
  defaultAccentColor,
}: GameWebsiteBuilderPanelProps) {
  const [config, setConfig] = useState<GameWebsiteConfig>({
    enabled: false,
    themeStyle: 'modern',
    accentColor: defaultAccentColor,
    blocks: [],
  });
  const [aiPrompt, setAiPrompt] = useState(
    'Moderne Game-Website mit Live-Server-Status, Feature-Karten, Roadmap und Blog-Posts'
  );
  const [expandedBlockId, setExpandedBlockId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchGameWebsiteConfig(gameId).then((loaded) => {
      if (loaded) setConfig(loaded);
    });
  }, [gameId]);

  const handleGenerateAi = () => {
    const generated = generateAiGameWebsite(aiPrompt, gameTitle, gameGenre);
    setConfig(generated);
    setExpandedBlockId(generated.blocks[0]?.id || null);
    setNotice('✨ KI hat deine komplette Game-Website erstellt! Du kannst jeden Block unten anpassen und dann speichern.');
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    const { savedToSupabase } = await saveGameWebsiteConfig(gameId, config);
    setNotice(
      savedToSupabase
        ? '🌐 Deine Game-Website wurde gespeichert und ist auf der Spieleseite live!'
        : '💾 Lokal gespeichert (führe das platform_settings SQL aus, damit Besucher sie sehen).'
    );
    setSaving(false);
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.blocks.length) return;
    const next = [...config.blocks];
    [next[idx], next[target]] = [next[target], next[idx]];
    setConfig((prev) => ({ ...prev, blocks: next }));
  };

  const toggleBlockVisible = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? { ...b, visible: !b.visible } : b)),
    }));
  };

  const deleteBlock = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== id),
    }));
  };

  const addBlock = (type: WebsiteBlockType) => {
    const block = createEmptyBlock(type, gameTitle);
    setConfig((prev) => ({
      ...prev,
      enabled: true,
      blocks: [...prev.blocks, block],
    }));
    setExpandedBlockId(block.id);
  };

  const updateBlockData = (id: string, updater: (block: WebsiteBlock) => WebsiteBlock) => {
    setConfig((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? updater(b) : b)),
    }));
  };

  return (
    <div className="bg-[#181826] border border-indigo-400/25 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-indigo-400" />
            <span>KI-Website-Baukasten (Wix-Style)</span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Baue deine Spieleseite wie eine eigene Website – mit KI-Generator, Live-Status, Blog-Posts, Roadmap &amp; frei verschiebbaren Blöcken.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-black text-indigo-200 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => setConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
            className="w-4 h-4 accent-indigo-400 cursor-pointer"
          />
          <span>Eigene Website aktivieren</span>
        </label>
      </div>

      {/* AI Generator */}
      <div className="rounded-2xl bg-gradient-to-br from-[#1f1738] to-[#111322] border border-indigo-400/30 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black text-indigo-200 flex items-center gap-1.5">
            <Wand2 className="w-4 h-4 text-indigo-300" />
            <span>🤖 Mit KI komplette Game-Website generieren</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            'Cyberpunk Sci-Fi Page mit Live-Server-Status, Roadmap & Blog',
            'Gemütliche Winter-Indie-Seite mit Features, Blog & FAQ',
            'Minimalistisches Status-Board mit Roadmap & Patchnotes',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAiPrompt(preset)}
              className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-indigo-500/20 border border-white/10 text-[11px] font-semibold text-zinc-200 cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Beschreibe deine Wunsch-Website (z. B. Sci-Fi mit Status, Blog, Roadmap)..."
            className="flex-1 bg-[#0b0b14] border border-white/15 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-400"
          />
          <button
            type="button"
            onClick={handleGenerateAi}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-[#fa5c5c] hover:brightness-110 text-white font-black text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Mit KI bauen</span>
          </button>
        </div>
      </div>

      {/* Theme Style & Preview Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-zinc-400">Stil:</span>
          {(['modern', 'cyber', 'retro', 'cozy'] as const).map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => setConfig((prev) => ({ ...prev, themeStyle: style }))}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer border ${
                config.themeStyle === style
                  ? 'bg-indigo-500/25 border-indigo-400 text-white'
                  : 'bg-black/30 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {style}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowPreview((p) => !p)}
          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{showPreview ? 'Editor anzeigen' : 'Live-Vorschau ansehen'}</span>
        </button>
      </div>

      {showPreview ? (
        <div className="rounded-2xl bg-[#090910] border border-white/10 p-4 sm:p-6">
          <GameWebsiteRenderer
            config={{ ...config, enabled: true }}
            fallbackAccentColor={defaultAccentColor}
          />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Add Block Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-zinc-400 mr-1">+ Block hinzufügen:</span>
            {(Object.keys(BLOCK_LABELS) as WebsiteBlockType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => addBlock(t)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/12 border border-white/10 text-[11px] font-bold text-zinc-200 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{BLOCK_LABELS[t]}</span>
              </button>
            ))}
          </div>

          {/* Blocks List */}
          {config.blocks.length === 0 ? (
            <div className="p-6 rounded-2xl bg-black/30 border border-dashed border-white/15 text-center text-xs text-zinc-400">
              Noch keine Blöcke – klicke oben auf „Mit KI bauen“ oder füge einzelne Blöcke hinzu.
            </div>
          ) : (
            <div className="space-y-3">
              {config.blocks.map((block, idx) => {
                const isExpanded = expandedBlockId === block.id;
                return (
                  <div
                    key={block.id}
                    className={`rounded-2xl border p-4 space-y-3 ${
                      block.visible
                        ? 'bg-[#11111a] border-white/12'
                        : 'bg-black/30 border-white/5 opacity-60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedBlockId(isExpanded ? null : block.id)}
                        className="text-xs sm:text-sm font-black text-white hover:text-indigo-300 cursor-pointer text-left"
                      >
                        {BLOCK_LABELS[block.type]} {isExpanded ? '▾' : '▸'}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => moveBlock(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5 text-zinc-300" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBlock(idx, 1)}
                          disabled={idx === config.blocks.length - 1}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5 text-zinc-300" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBlockVisible(block.id)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 cursor-pointer"
                        >
                          {block.visible ? (
                            <Eye className="w-3.5 h-3.5 text-emerald-300" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-zinc-500" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBlock(block.id)}
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-300" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-white/10 space-y-3 text-xs">
                        {block.type === 'hero' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={block.data.badge}
                              onChange={(e) =>
                                updateBlockData(block.id, (b) =>
                                  b.type === 'hero'
                                    ? { ...b, data: { ...b.data, badge: e.target.value } }
                                    : b
                                )
                              }
                              placeholder="Badge"
                              className="bg-[#181826] border border-white/10 rounded-xl px-3 py-2 text-white"
                            />
                            <input
                              type="text"
                              value={block.data.ctaLabel}
                              onChange={(e) =>
                                updateBlockData(block.id, (b) =>
                                  b.type === 'hero'
                                    ? { ...b, data: { ...b.data, ctaLabel: e.target.value } }
                                    : b
                                )
                              }
                              placeholder="Button-Text"
                              className="bg-[#181826] border border-white/10 rounded-xl px-3 py-2 text-white"
                            />
                            <input
                              type="text"
                              value={block.data.headline}
                              onChange={(e) =>
                                updateBlockData(block.id, (b) =>
                                  b.type === 'hero'
                                    ? { ...b, data: { ...b.data, headline: e.target.value } }
                                    : b
                                )
                              }
                              placeholder="Überschrift"
                              className="sm:col-span-2 bg-[#181826] border border-white/10 rounded-xl px-3 py-2 text-white font-bold"
                            />
                            <textarea
                              rows={2}
                              value={block.data.subheadline}
                              onChange={(e) =>
                                updateBlockData(block.id, (b) =>
                                  b.type === 'hero'
                                    ? { ...b, data: { ...b.data, subheadline: e.target.value } }
                                    : b
                                )
                              }
                              placeholder="Untertitel"
                              className="sm:col-span-2 bg-[#181826] border border-white/10 rounded-xl px-3 py-2 text-white"
                            />
                          </div>
                        )}

                        {block.type === 'status' && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <select
                              value={block.data.overallStatus}
                              onChange={(e) =>
                                updateBlockData(block.id, (b) =>
                                  b.type === 'status'
                                    ? {
                                        ...b,
                                        data: {
                                          ...b.data,
                                          overallStatus: e.target.value as any,
                                        },
                                      }
                                    : b
                                )
                              }
                              className="bg-[#181826] border border-white/10 rounded-xl px-3 py-2 text-white"
                            >
                              <option value="online">Online</option>
                              <option value="beta">Beta</option>
                              <option value="maintenance">Wartung</option>
                            </select>
                            <input
                              type="text"
                              value={block.data.version}
                              onChange={(e) =>
                                updateBlockData(block.id, (b) =>
                                  b.type === 'status'
                                    ? { ...b, data: { ...b.data, version: e.target.value } }
                                    : b
                                )
                              }
                              placeholder="Version"
                              className="bg-[#181826] border border-white/10 rounded-xl px-3 py-2 text-white"
                            />
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={block.data.nextUpdatePercent}
                              onChange={(e) =>
                                updateBlockData(block.id, (b) =>
                                  b.type === 'status'
                                    ? {
                                        ...b,
                                        data: {
                                          ...b.data,
                                          nextUpdatePercent: Number(e.target.value),
                                        },
                                      }
                                    : b
                                )
                              }
                              placeholder="Update %"
                              className="bg-[#181826] border border-white/10 rounded-xl px-3 py-2 text-white"
                            />
                          </div>
                        )}

                        {block.type === 'blog' && (
                          <div className="space-y-3">
                            <input
                              type="text"
                              value={block.data.heading}
                              onChange={(e) =>
                                updateBlockData(block.id, (b) =>
                                  b.type === 'blog'
                                    ? { ...b, data: { ...b.data, heading: e.target.value } }
                                    : b
                                )
                              }
                              className="w-full bg-[#181826] border border-white/10 rounded-xl px-3 py-2 text-white font-bold"
                            />
                            {block.data.posts.map((post, pIdx) => (
                              <div key={pIdx} className="p-3 rounded-xl bg-black/35 border border-white/10 space-y-2">
                                <input
                                  type="text"
                                  value={post.title}
                                  onChange={(e) =>
                                    updateBlockData(block.id, (b) => {
                                      if (b.type !== 'blog') return b;
                                      const posts = [...b.data.posts];
                                      posts[pIdx] = { ...posts[pIdx], title: e.target.value };
                                      return { ...b, data: { ...b.data, posts } };
                                    })
                                  }
                                  placeholder="Post-Titel"
                                  className="w-full bg-[#181826] border border-white/10 rounded-lg px-3 py-1.5 text-white font-bold"
                                />
                                <textarea
                                  rows={2}
                                  value={post.body}
                                  onChange={(e) =>
                                    updateBlockData(block.id, (b) => {
                                      if (b.type !== 'blog') return b;
                                      const posts = [...b.data.posts];
                                      posts[pIdx] = { ...posts[pIdx], body: e.target.value };
                                      return { ...b, data: { ...b.data, posts } };
                                    })
                                  }
                                  placeholder="Post-Inhalt"
                                  className="w-full bg-[#181826] border border-white/10 rounded-lg px-3 py-1.5 text-white"
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateBlockData(block.id, (b) =>
                                  b.type === 'blog'
                                    ? {
                                        ...b,
                                        data: {
                                          ...b.data,
                                          posts: [
                                            {
                                              title: 'Neuer Blog-Post',
                                              date: new Date().toLocaleDateString('de-DE'),
                                              tag: 'UPDATE',
                                              body: 'Schreibe hier deine Neuigkeiten...',
                                            },
                                            ...b.data.posts,
                                          ],
                                        },
                                      }
                                    : b
                                )
                              }
                              className="px-3 py-1.5 rounded-lg bg-indigo-500/20 text-indigo-200 font-bold cursor-pointer"
                            >
                              + Blog-Post hinzufügen
                            </button>
                          </div>
                        )}

                        {block.type === 'roadmap' && (
                          <div className="space-y-2">
                            {block.data.items.map((item, rIdx) => (
                              <div key={rIdx} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <select
                                  value={item.status}
                                  onChange={(e) =>
                                    updateBlockData(block.id, (b) => {
                                      if (b.type !== 'roadmap') return b;
                                      const items = [...b.data.items];
                                      items[rIdx] = { ...items[rIdx], status: e.target.value as any };
                                      return { ...b, data: { ...b.data, items } };
                                    })
                                  }
                                  className="bg-[#181826] border border-white/10 rounded-lg px-2.5 py-1.5 text-white"
                                >
                                  <option value="done">✅ Fertig</option>
                                  <option value="in_progress">🔄 In Arbeit</option>
                                  <option value="planned">⏳ Geplant</option>
                                </select>
                                <input
                                  type="text"
                                  value={item.title}
                                  onChange={(e) =>
                                    updateBlockData(block.id, (b) => {
                                      if (b.type !== 'roadmap') return b;
                                      const items = [...b.data.items];
                                      items[rIdx] = { ...items[rIdx], title: e.target.value };
                                      return { ...b, data: { ...b.data, items } };
                                    })
                                  }
                                  className="sm:col-span-2 bg-[#181826] border border-white/10 rounded-lg px-3 py-1.5 text-white"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        {(block.type === 'features' || block.type === 'faq') && (
                          <input
                            type="text"
                            value={block.data.heading}
                            onChange={(e) =>
                              updateBlockData(block.id, (b) =>
                                b.type === 'features' || b.type === 'faq'
                                  ? { ...b, data: { ...b.data, heading: e.target.value } }
                                  : b
                              )
                            }
                            placeholder="Sektions-Überschrift"
                            className="w-full bg-[#181826] border border-white/10 rounded-xl px-3 py-2 text-white font-bold"
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-xs font-bold text-indigo-200">
          {notice}
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-black text-xs flex items-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Speichert...' : '🌐 Game-Website speichern & veröffentlichen'}</span>
        </button>
      </div>
    </div>
  );
}
