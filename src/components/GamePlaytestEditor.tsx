'use client';

import { useEffect, useState } from 'react';
import {
  fetchGamePlaytestBuildConfig,
  saveGamePlaytestBuildConfig,
} from '@/lib/playtestBuildStore';
import {
  normalizeExternalBuildUrl,
  uploadBuildFileSmart,
} from '@/lib/buildUrlHelper';
import { FlaskConical, UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react';

interface GamePlaytestEditorProps {
  supabase: any;
  gameId: string;
}

export default function GamePlaytestEditor({
  supabase,
  gameId,
}: GamePlaytestEditorProps) {
  const [enabled, setEnabled] = useState(false);
  const [zipUrl, setZipUrl] = useState('');
  const [zipName, setZipName] = useState('playtest-build.zip');
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [version, setVersion] = useState('playtest-1');
  const [notes, setNotes] = useState('');
  const [feedbackUrl, setFeedbackUrl] = useState('');
  const [requirePassword, setRequirePassword] = useState(false);
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetchGamePlaytestBuildConfig(gameId).then((cfg) => {
      if (!cfg) return;
      setEnabled(cfg.enabled);
      setZipUrl(cfg.zipUrl);
      setZipName(cfg.zipName || 'playtest-build.zip');
      setVersion(cfg.version || 'playtest-1');
      setNotes(cfg.notes || '');
      setFeedbackUrl(cfg.feedbackUrl || '');
      setRequirePassword(Boolean(cfg.requirePassword));
      setPassword(cfg.password || '');
    });
  }, [gameId]);

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      let finalUrl = zipUrl.trim();
      let finalName = zipName.trim() || 'playtest-build.zip';

      if (zipFile) {
        finalUrl = await uploadBuildFileSmart(
          supabase,
          'game-builds',
          `${gameId}/playtest`,
          zipFile,
          (msg) => setNotice({ type: 'ok', text: msg })
        );
        finalName = zipFile.name;
        setZipUrl(finalUrl);
        setZipName(finalName);
        setZipFile(null);
      } else {
        finalUrl = normalizeExternalBuildUrl(finalUrl);
        setZipUrl(finalUrl);
      }

      if (enabled && !finalUrl) {
        throw new Error('Bitte lade zuerst eine Playtest-ZIP hoch oder gib eine URL ein.');
      }
      if (enabled && requirePassword && !password.trim()) {
        throw new Error('Bitte lege ein Passwort fest oder deaktiviere den Passwortschutz.');
      }

      const { savedToSupabase } = await saveGamePlaytestBuildConfig(gameId, {
        enabled,
        zipUrl: finalUrl,
        zipName: finalName,
        version: version.trim() || 'playtest',
        notes: notes.trim(),
        feedbackUrl: feedbackUrl.trim(),
        requirePassword,
        password: password.trim(),
      });

      setNotice({
        type: 'ok',
        text: enabled
          ? `🧪 Playtest-ZIP gespeichert & aktiv! ${requirePassword ? 'Geschützt mit Passwort.' : 'Offen für alle Tester.'}${savedToSupabase ? '' : ' (Lokal gespeichert)'}`
          : 'Playtest-Build deaktiviert.',
      });
    } catch (err: any) {
      setNotice({
        type: 'err',
        text: err?.message || 'Fehler beim Speichern des Playtest-Builds.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#181826] border border-teal-400/35 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-teal-300" />
            <span>Playtest-ZIP (Community-Testversion)</span>
            <span
              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                enabled
                  ? 'bg-teal-500/20 border-teal-400/60 text-teal-200'
                  : 'bg-white/5 border-white/15 text-zinc-400'
              }`}
            >
              {enabled ? 'Aktiv' : 'Aus'}
            </span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Zusätzlich zur Public- und Dev-ZIP: Lade eine Vorab-Version hoch, damit Spieler neue Updates testen &amp; Feedback geben können (offen oder mit Passwort).
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="w-4 h-4 accent-teal-400"
          />
          <span>Playtest aktivieren</span>
        </label>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            notice.type === 'ok'
              ? 'bg-teal-500/15 border-teal-400/40 text-teal-200'
              : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
          }`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
            Playtest-ZIP Datei (bis 500 MB)
          </label>
          <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0e1522] border border-dashed border-teal-400/50 hover:border-teal-300 text-xs font-bold text-teal-200 cursor-pointer transition-colors">
            <UploadCloud className="w-4 h-4" />
            <span className="truncate">
              {zipFile ? zipFile.name : zipUrl ? `Aktiv: ${zipName}` : 'ZIP-Datei auswählen...'}
            </span>
            <input
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setZipFile(f);
                  setZipName(f.name);
                  setEnabled(true);
                }
              }}
            />
          </label>
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
            Oder direkte ZIP-URL
          </label>
          <input
            type="text"
            value={zipUrl}
            onChange={(e) => setZipUrl(e.target.value)}
            placeholder="https://.../playtest.zip"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e1522] border border-white/15 focus:border-teal-400 text-xs text-white outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
            Playtest-Version
          </label>
          <input
            type="text"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="z. B. v2.1-playtest"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e1522] border border-white/15 focus:border-teal-400 text-xs text-white outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
            Feedback-Link (optional · Discord / Formular)
          </label>
          <input
            type="url"
            value={feedbackUrl}
            onChange={(e) => setFeedbackUrl(e.target.value)}
            placeholder="https://discord.gg/..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e1522] border border-white/15 focus:border-teal-400 text-xs text-white outline-none"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
          Was soll getestet werden? (Test-Hinweis für Spieler)
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="z. B. Bitte testet das neue Kampfsystem, FPS auf der neuen Map & meldet Bugs!"
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e1522] border border-white/15 focus:border-teal-400 text-xs text-white outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={requirePassword}
              onChange={(e) => setRequirePassword(e.target.checked)}
              className="w-4 h-4 accent-teal-400"
            />
            <span>Optional mit Passwort schützen</span>
          </label>
          {requirePassword && (
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Playtest-Passwort..."
              className="px-3 py-1.5 rounded-lg bg-[#0e1522] border border-teal-400/40 text-xs text-white outline-none"
            />
          )}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-[#041417] font-black text-xs transition-all cursor-pointer disabled:opacity-50"
        >
          {saving ? 'Speichere Playtest...' : '🧪 Playtest-ZIP speichern'}
        </button>
      </div>
    </div>
  );
}
