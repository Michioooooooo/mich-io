'use client';

import { useEffect, useState } from 'react';
import {
  PATCH_TYPE_META,
  PatchNote,
  PatchNoteType,
  createPatchNote,
  deletePatchNote,
  fetchGamePatchNotes,
} from '@/lib/patchNotesStore';
import { Plus, Trash2, Sparkles, Megaphone } from 'lucide-react';

export default function GamePatchNotesEditor({
  supabase,
  gameId,
}: {
  supabase: any;
  gameId: string;
}) {
  const [notes, setNotes] = useState<PatchNote[]>([]);
  const [version, setVersion] = useState('v1.1.0');
  const [type, setType] = useState<PatchNoteType>('minor');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [changesText, setChangesText] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetchGamePatchNotes(supabase, gameId).then(setNotes);
  }, [supabase, gameId]);

  const handlePublish = async () => {
    if (!title.trim() || !version.trim()) {
      setMsg({ type: 'err', text: 'Bitte Version und Titel eintragen.' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const changes = changesText
        .split('\n')
        .map((line) => line.replace(/^[-*•]\s*/, '').trim())
        .filter(Boolean);

      const { note, savedToSupabase } = await createPatchNote(supabase, {
        game_id: gameId,
        version: version.trim(),
        type,
        title: title.trim(),
        summary: summary.trim(),
        changes,
        banner_url: bannerUrl.trim() || undefined,
      });
      setNotes((prev) => [note, ...prev]);
      setTitle('');
      setSummary('');
      setChangesText('');
      setBannerUrl('');
      setMsg({
        type: 'ok',
        text: savedToSupabase
          ? '✅ Update veröffentlicht! Spieler sehen jetzt den UPDATE-Ping in /library.'
          : '⚠️ Lokal gespeichert (Supabase nicht erreichbar).',
      });
    } catch {
      setMsg({ type: 'err', text: 'Konnte Patch-Note nicht speichern.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const next = await deletePatchNote(supabase, gameId, id);
    setNotes(next);
  };

  return (
    <div className="bg-[#16202d] border border-[#2a475e] rounded-2xl p-6 sm:p-8 shadow-xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2a475e]">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#66c0f4]" />
            <span>⚡ Patch-Notes-Timeline &amp; „NEUES UPDATE“-Ping</span>
          </h3>
          <p className="text-xs text-[#8f98a0] mt-0.5">
            Veröffentliche Steam-style Updates für dein Spiel. Spieler in <strong className="text-[#c7d5e0]">/library</strong> bekommen automatisch ein leuchtendes <strong className="text-[#a4d007]">UPDATE</strong>-Badge!
          </p>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-1 bg-[#0f1722] border border-[#2a475e] text-[#66c0f4]">
          {notes.length} {notes.length === 1 ? 'Update' : 'Updates'}
        </span>
      </div>

      {/* Composer (div, NOT nested form) */}
      <div className="bg-[#0f1722] border border-[#2a475e] rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8f98a0] mb-1">
              Version
            </label>
            <input
              type="text"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="v1.4.0"
              className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8f98a0] mb-1">
              Update-Typ
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as PatchNoteType)}
              className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
            >
              <option value="major">MAJOR UPDATE</option>
              <option value="minor">UPDATE</option>
              <option value="hotfix">HOTFIX</option>
              <option value="event">EVENT</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8f98a0] mb-1">
              Banner-Bild URL (optional)
            </label>
            <input
              type="text"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8f98a0] mb-1">
            Update-Titel
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="z. B. Neuer Boss-Arena-Modus & Performance-Boost"
            className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8f98a0] mb-1">
            Kurzbeschreibung (optional)
          </label>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Was ist das Highlight in diesem Update?"
            className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8f98a0] mb-1">
            Changelog-Punkte (eine Zeile pro Änderung)
          </label>
          <textarea
            rows={3}
            value={changesText}
            onChange={(e) => setChangesText(e.target.value)}
            placeholder={'Neue Arena hinzugefügt\nFPS um 35 % verbessert\nSpeicher-Bug im Shop behoben'}
            className="w-full px-3 py-2 bg-[#16202d] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4] resize-y"
          />
        </div>

        {msg && (
          <div
            className={`text-xs font-bold px-3 py-2 border ${
              msg.type === 'ok'
                ? 'bg-[#5c7e10]/20 text-[#a4d007] border-[#a4d007]/40'
                : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            }`}
          >
            {msg.text}
          </div>
        )}

        <button
          type="button"
          onClick={handlePublish}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#5c7e10] hover:bg-[#75a114] disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{saving ? 'Veröffentliche...' : 'Update & Ping veröffentlichen'}</span>
        </button>
      </div>

      {/* Existing Notes */}
      {notes.length > 0 && (
        <div className="space-y-2.5">
          {notes.map((n) => {
            const meta = PATCH_TYPE_META[n.type] || PATCH_TYPE_META.minor;
            return (
              <div
                key={n.id}
                className="flex items-start justify-between gap-3 bg-[#0f1722] border border-[#2a475e] p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-black px-1.5 py-0.5 border ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                    <span className="text-[11px] font-mono text-[#66c0f4] font-bold">
                      {n.version}
                    </span>
                    <span className="text-sm font-bold text-white truncate">{n.title}</span>
                  </div>
                  {n.summary && <p className="text-xs text-[#8f98a0]">{n.summary}</p>}
                  <div className="text-[10px] text-[#8f98a0] flex items-center gap-2">
                    <Sparkles className="w-3 h-3 text-[#66c0f4]" />
                    <span>
                      {new Date(n.published_at).toLocaleDateString('de-DE')} · {n.changes.length}{' '}
                      Änderungen
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(n.id)}
                  className="p-1.5 text-[#8f98a0] hover:text-rose-400 cursor-pointer shrink-0"
                  title="Patch-Note löschen"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
