'use client';

import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_LOADER_CONFIG,
  GameLoaderConfig,
  fetchGameLoaderConfig,
  getLocalLoaderConfig,
  saveGameLoaderConfig,
} from '@/lib/loaderConfigStore';
import { Check, FolderOpen, Gamepad2, Lightbulb, Plus, Save, Sparkles, Trash2, X } from 'lucide-react';

interface GameLoaderEditorProps {
  supabase: any;
  gameId: string;
  gameTitle: string;
  defaultAccentColor: string;
  defaultCoverUrl?: string | null;
}

const COLOR_PRESETS = ['#66c0f4', '#a855f7', '#22c55e', '#f59e0b', '#ef4444', '#ec4899'];

export default function GameLoaderEditor({
  supabase,
  gameId,
  gameTitle,
  defaultAccentColor,
  defaultCoverUrl,
}: GameLoaderEditorProps) {
  const [cfg, setCfg] = useState<GameLoaderConfig>(DEFAULT_LOADER_CONFIG);
  const [tipDraft, setTipDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxW = 1280;
            const scale = Math.min(1, maxW / img.width);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('Canvas error'));
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          };
          img.onerror = () => reject(new Error('Image load error'));
          img.src = String(reader.result);
        };
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });
      setCfg((prev) => ({ ...prev, bgImageUrl: dataUrl, enabled: true }));
    } catch {
      // ignore invalid image
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    setCfg(getLocalLoaderConfig(gameId));
    fetchGameLoaderConfig(supabase, gameId).then((remote) => {
      setCfg(remote);
    });
  }, [supabase, gameId]);

  const effectiveColor = cfg.accentColor || defaultAccentColor || '#66c0f4';
  const effectiveBg = cfg.bgImageUrl || defaultCoverUrl || '';

  const handleAddTip = () => {
    const t = tipDraft.trim();
    if (!t || cfg.tips.length >= 6) return;
    setCfg((prev) => ({ ...prev, tips: [...prev.tips, t.slice(0, 120)] }));
    setTipDraft('');
  };

  const handleRemoveTip = (idx: number) => {
    setCfg((prev) => ({
      ...prev,
      tips: prev.tips.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(false);
    await saveGameLoaderConfig(supabase, gameId, cfg);
    setSaving(false);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2400);
  };

  return (
    <section className="rounded-2xl bg-[#0e1522] border border-[#2a475e] p-5 sm:p-6 space-y-5 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#66c0f4]/15 border border-[#66c0f4]/40 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#66c0f4]" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-white">
              Custom-Ladebildschirm (Cloud-Sandbox)
            </h3>
            <p className="text-[11px] text-[#8f98a0]">
              Eigene Farbe, Lade-Text, Hintergrundbild &amp; rotierende Tipps beim Starten deines Spiels.
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <span className="text-[11px] font-bold text-[#c7d5e0]">
            {cfg.enabled ? 'Aktiv' : 'Standard'}
          </span>
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => setCfg((prev) => ({ ...prev, enabled: e.target.checked }))}
            className="w-4 h-4 accent-[#66c0f4]"
          />
        </label>
      </div>

      {/* Controls + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* Subtitle */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
              Eigener Lade-Untertitel
            </label>
            <input
              type="text"
              maxLength={120}
              value={cfg.subtitle}
              onChange={(e) => setCfg((prev) => ({ ...prev, subtitle: e.target.value }))}
              placeholder="z. B. Lade 3D-Arena & Server-Verbindung..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b12] border border-[#2a475e] focus:border-[#66c0f4] text-xs text-white outline-none"
            />
          </div>

          {/* Accent Color */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
              Lade-Akzentfarbe
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="color"
                value={effectiveColor}
                onChange={(e) => setCfg((prev) => ({ ...prev, accentColor: e.target.value }))}
                className="w-10 h-9 rounded-lg bg-[#070b12] border border-[#2a475e] cursor-pointer"
              />
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCfg((prev) => ({ ...prev, accentColor: c }))}
                  style={{ backgroundColor: c }}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                    effectiveColor.toLowerCase() === c ? 'border-white scale-110' : 'border-black/50'
                  }`}
                  title={c}
                />
              ))}
              {cfg.accentColor && (
                <button
                  type="button"
                  onClick={() => setCfg((prev) => ({ ...prev, accentColor: '' }))}
                  className="text-[10px] font-bold text-[#94a3b8] hover:text-white underline cursor-pointer ml-1"
                >
                  Zurücksetzen
                </button>
              )}
            </div>
          </div>

          {/* Custom Background Image URL or Local File */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
              Eigenes Hintergrundbild (Datei oder URL · optional)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageFile}
              className="hidden"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploadingImg}
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-[#2a475e] hover:bg-[#3d6c8e] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#66c0f4]" />
                <span>{uploadingImg ? 'Lädt...' : 'Datei durchsuchen'}</span>
              </button>
              <input
                type="text"
                value={cfg.bgImageUrl.startsWith('data:') ? '' : cfg.bgImageUrl}
                onChange={(e) => setCfg((prev) => ({ ...prev, bgImageUrl: e.target.value }))}
                placeholder={
                  cfg.bgImageUrl.startsWith('data:')
                    ? '✓ Eigenes Bild geladen (oder URL einfügen)'
                    : 'Oder Bild-URL einfügen (leer = Spiel-Cover)'
                }
                className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl bg-[#070b12] border border-[#2a475e] focus:border-[#66c0f4] text-xs text-white outline-none"
              />
              {cfg.bgImageUrl && (
                <button
                  type="button"
                  onClick={() => setCfg((prev) => ({ ...prev, bgImageUrl: '' }))}
                  className="px-2.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-400/40 text-rose-200 text-xs cursor-pointer"
                  title="Hintergrundbild entfernen"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Cyber Grid Toggle */}
          <label className="inline-flex items-center gap-2 text-xs text-[#c7d5e0] cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.showCyberGrid}
              onChange={(e) => setCfg((prev) => ({ ...prev, showCyberGrid: e.target.checked }))}
              className="w-4 h-4 accent-[#66c0f4]"
            />
            <span>Dezentes Cyber-Grid im Hintergrund anzeigen</span>
          </label>

          {/* Rotating Tips */}
          <div className="space-y-2 pt-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
              Lade-Tipps ({cfg.tips.length}/6)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={120}
                value={tipDraft}
                onChange={(e) => setTipDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTip();
                  }
                }}
                placeholder="z. B. Tipp: Drücke Shift zum Sprinten!"
                className="flex-1 px-3 py-2 rounded-xl bg-[#070b12] border border-[#2a475e] focus:border-[#66c0f4] text-xs text-white outline-none"
              />
              <button
                type="button"
                onClick={handleAddTip}
                disabled={!tipDraft.trim() || cfg.tips.length >= 6}
                className="px-3.5 py-2 rounded-xl bg-[#2a475e] hover:bg-[#3d6c8e] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Hinzufügen</span>
              </button>
            </div>
            {cfg.tips.length > 0 && (
              <div className="space-y-1.5">
                {cfg.tips.map((t, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#070b12] border border-white/10 text-xs text-[#e2e8f0]"
                  >
                    <span className="truncate">
                      <Lightbulb className="w-3 h-3 inline text-amber-300 mr-1.5" />
                      {t}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTip(i)}
                      className="text-rose-300 hover:text-rose-200 cursor-pointer shrink-0"
                      title="Tipp entfernen"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Save Button */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-[#5c7e10] hover:bg-[#75a114] disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Speichert...' : 'Ladebildschirm speichern'}</span>
            </button>
            {savedMsg && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                <Check className="w-4 h-4" />
                Gespeichert!
              </span>
            )}
          </div>
        </div>

        {/* Live Mini Preview */}
        <div className="lg:col-span-5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8] mb-2">
            Live-Vorschau
          </div>
          <div className="relative h-64 rounded-2xl overflow-hidden bg-[#060a12] border border-white/15 flex items-center justify-center p-4">
            {effectiveBg && (
              <img
                src={effectiveBg}
                alt=""
                className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-lg opacity-35"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(15,23,42,0.3)_0%,rgba(5,9,18,0.92)_80%)]" />
            {cfg.showCyberGrid && (
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />
            )}
            <div className="relative z-10 w-full max-w-[260px] rounded-xl bg-[#0b1220]/90 border border-white/15 p-4 text-center space-y-2.5 shadow-2xl">
              <div
                className="w-11 h-11 mx-auto rounded-lg border-2 flex items-center justify-center overflow-hidden bg-[#111b2c]"
                style={{ borderColor: effectiveColor }}
              >
                {defaultCoverUrl ? (
                  <img src={defaultCoverUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Gamepad2 className="w-5 h-5" style={{ color: effectiveColor }} />
                )}
              </div>
              <div className="text-sm font-black text-white truncate">{gameTitle}</div>
              <div className="text-[10px] text-zinc-300 truncate">
                {cfg.subtitle || 'Entpacke Game-Archiv & initialisiere Runtime...'}
              </div>
              <div className="w-full h-1.5 rounded-full bg-black/60 overflow-hidden">
                <div
                  className="h-full w-3/4 rounded-full"
                  style={{ backgroundColor: effectiveColor }}
                />
              </div>
              {cfg.tips.length > 0 && (
                <div className="text-[9px] text-amber-200 bg-amber-400/10 border border-amber-300/30 rounded px-2 py-1 truncate">
                  💡 {cfg.tips[0]}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
