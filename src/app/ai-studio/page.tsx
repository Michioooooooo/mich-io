'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AiGameTemplate,
  AiQuotaInfo,
  AiRemixFlags,
  GeneratedAiGame,
  generateAiGameCode,
  getCreativeAiHistory,
  getCreativeAiQuota,
} from '@/lib/creativeAiStore';
import {
  Sparkles,
  Bot,
  Play,
  Code2,
  Copy,
  Check,
  Download,
  Crown,
  Wand2,
  ArrowLeft,
  UploadCloud,
  Infinity as InfinityIcon,
  AlertCircle,
  History,
  Zap,
} from 'lucide-react';

const QUICK_PROMPTS = [
  {
    label: '🚀 Neon Space Shooter',
    prompt: 'Neon Space Shooter in Cyan mit Laser-Explosionen',
    template: 'shooter' as const,
  },
  {
    label: '🏃 2D Jump & Run',
    prompt: '2D Jump and Run Platformer mit Gold-Münzen',
    template: 'platformer' as const,
  },
  {
    label: '🐍 Matrix Snake',
    prompt: 'Schnelles Matrix Snake Spiel in Grün',
    template: 'snake' as const,
  },
  {
    label: '⚡ Cyber Clicker Tycoon',
    prompt: 'Cyber Clicker Tycoon mit Drohnen und Reaktor in Lila',
    template: 'clicker' as const,
  },
  {
    label: '🧱 Breakout Breaker',
    prompt: 'Neon Breakout Brick-Breaker in Gold',
    template: 'breakout' as const,
  },
  {
    label: '🐦 Flappy Arcade',
    prompt: 'Schnelles Flappy Arcade Spiel in Pink',
    template: 'flappy' as const,
  },
  {
    label: '🏎️ Neon Racer',
    prompt: 'Top-Down Neon Racer Autobahn Spiel in Cyan',
    template: 'racer' as const,
  },
  {
    label: '🧠 Memory Match',
    prompt: 'Emoji Memory Match Kartenspiel in Lila',
    template: 'memory' as const,
  },
];

export default function CreativeAiStudioPage() {
  const [quota, setQuota] = useState<AiQuotaInfo>(() => getCreativeAiQuota());
  const [prompt, setPrompt] = useState('Neon Space Shooter in Cyan mit Laser-Explosionen');
  const [preferredTemplate, setPreferredTemplate] = useState<'auto' | AiGameTemplate>('auto');
  const [remixFlags, setRemixFlags] = useState<AiRemixFlags>({});
  const [currentGame, setCurrentGame] = useState<GeneratedAiGame | null>(null);
  const [editableCode, setEditableCode] = useState('');
  const [history, setHistory] = useState<GeneratedAiGame[]>([]);
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncAll = () => {
    setQuota(getCreativeAiQuota());
    const hist = getCreativeAiHistory();
    setHistory(hist);
    if (!currentGame && hist.length > 0) {
      setCurrentGame(hist[0]);
      setEditableCode(hist[0].htmlCode);
    }
  };

  useEffect(() => {
    syncAll();
    const handler = () => setQuota(getCreativeAiQuota());
    window.addEventListener('mich-ai-quota-updated', handler);
    window.addEventListener('mich-premium-updated', handler);
    return () => {
      window.removeEventListener('mich-ai-quota-updated', handler);
      window.removeEventListener('mich-premium-updated', handler);
    };
  }, []);

  const handleGenerate = (customPrompt?: string, isRemix = false, overrideFlags?: AiRemixFlags) => {
    setError(null);
    const activeFlags = overrideFlags ?? remixFlags;
    const res = generateAiGameCode({
      prompt: customPrompt ?? prompt,
      preferredTemplate: isRemix ? 'auto' : preferredTemplate,
      previousGame: isRemix ? currentGame : null,
      remixFlags: activeFlags,
    });
    setQuota(res.quota);

    if (!res.success || !res.game) {
      setError(res.error || 'Code konnte nicht erstellt werden.');
      return;
    }

    setCurrentGame(res.game);
    setEditableCode(res.game.htmlCode);
    setRemixFlags(res.game.remixFlags || {});
    setHistory(getCreativeAiHistory());
    setViewMode('preview');
  };

  const toggleLiveRemix = (flag: keyof AiRemixFlags) => {
    if (!currentGame) return;
    const nextFlags: AiRemixFlags = { ...remixFlags, [flag]: !remixFlags[flag] };
    setRemixFlags(nextFlags);
    handleGenerate(currentGame.prompt, true, nextFlags);
  };

  const handleCopyCode = () => {
    if (!editableCode) return;
    navigator.clipboard?.writeText(editableCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadHtml = () => {
    if (!editableCode) return;
    const blob = new Blob([editableCode], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(currentGame?.title || 'ki-spiel').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const usagePercent =
    quota.limit === null ? 100 : Math.min(100, Math.round((quota.used / quota.limit) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1f1638] via-[#12121e] to-[#0f1d2e] border border-indigo-400/25 p-6 sm:p-8 shadow-2xl">
        <div className="absolute -right-20 -top-20 w-72 h-72 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Startseite</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/35 text-indigo-200 text-[11px] font-black uppercase tracking-wider">
                <Bot className="w-3.5 h-3.5" />
                <span>Creative KI Studio</span>
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Spiele programmieren mit <span className="text-indigo-300">Creative KI</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Beschreibe deine Spiel-Idee – die Creative KI schreibt sofort fertigen, spielbaren HTML5-Code, den du live testen, anpassen, herunterladen und auf mich.io hochladen kannst.
            </p>
          </div>

          {/* Rank Quota Card */}
          <div className="lg:w-88 shrink-0 rounded-2xl bg-black/45 border border-white/12 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                Dein Code-Kontingent
              </span>
              <span
                className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                  quota.tier === 'vip'
                    ? 'bg-cyan-400/20 text-cyan-200 border-cyan-300/40'
                    : quota.tier === 'pro'
                    ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                    : 'bg-white/10 text-zinc-300 border-white/15'
                }`}
              >
                {quota.tierLabel}
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <div className="text-2xl font-black text-white flex items-center gap-1.5">
                {quota.limit === null ? (
                  <>
                    <InfinityIcon className="w-6 h-6 text-cyan-300" />
                    <span className="text-cyan-200">Unendlich</span>
                  </>
                ) : (
                  <>
                    <span>{quota.used.toLocaleString('de-DE')}</span>
                    <span className="text-sm font-bold text-zinc-400">
                      / {quota.limit.toLocaleString('de-DE')} Codes
                    </span>
                  </>
                )}
              </div>
              {quota.remaining !== null && (
                <span className="text-xs font-bold text-emerald-300">
                  {quota.remaining.toLocaleString('de-DE')} frei
                </span>
              )}
            </div>

            {quota.limit !== null && (
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  style={{ width: `${usagePercent}%` }}
                  className={`h-full transition-all ${
                    usagePercent >= 90
                      ? 'bg-red-500'
                      : quota.tier === 'pro'
                      ? 'bg-amber-400'
                      : 'bg-indigo-400'
                  }`}
                />
              </div>
            )}

            <div className="text-[11px] text-zinc-400 flex items-center justify-between gap-2 pt-0.5">
              <span>Free: 500 · PRO: 3.000 · VIP: ∞</span>
              {quota.tier !== 'vip' && (
                <Link
                  href="/premium"
                  className="inline-flex items-center gap-1 font-black text-amber-300 hover:text-amber-200"
                >
                  <Crown className="w-3 h-3" />
                  <span>Upgraden</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/15 border border-red-400/35 text-red-200 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Link
            href="/premium"
            className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-black text-xs font-black"
          >
            Rang upgraden →
          </Link>
        </div>
      )}

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Prompt & History */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl bg-[#12121e]/95 border border-white/10 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-indigo-300" />
                <span>Spiel-Idee eingeben</span>
              </h2>
              <span className="text-[11px] font-bold text-zinc-500">1 Klick = 1 Code</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => {
                    setPrompt(qp.prompt);
                    setPreferredTemplate(qp.template);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-indigo-500/20 border border-white/10 hover:border-indigo-400/40 text-[11px] font-bold text-zinc-200 transition-colors cursor-pointer"
                >
                  {qp.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">
                Engine / Spieltyp
              </label>
              <select
                value={preferredTemplate}
                onChange={(e) => setPreferredTemplate(e.target.value as any)}
                className="w-full bg-[#0b0b14] border border-white/12 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-indigo-400"
              >
                <option value="auto">✨ Automatisch aus Prompt erkennen</option>
                <option value="shooter">🚀 Space / Arcade Shooter</option>
                <option value="platformer">🏃 2D Jump &amp; Run Platformer</option>
                <option value="snake">🐍 Neon Snake Arena</option>
                <option value="clicker">⚡ Idle / Clicker Tycoon</option>
                <option value="breakout">🧱 Breakout / Brick-Breaker (NEU)</option>
                <option value="flappy">🐦 Flappy-Arcade (NEU)</option>
                <option value="racer">🏎️ Top-Down Neon-Racer (NEU)</option>
                <option value="memory">🧠 Memory-Match (NEU)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">
                Beschreibe dein Spiel
              </label>
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="z. B. Schnelles Neon Space Shooter Spiel in Cyan mit vielen Gegnern..."
                className="w-full bg-[#0b0b14] border border-white/12 rounded-2xl p-3.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-400"
              />
            </div>

            <button
              type="button"
              disabled={!quota.canGenerate}
              onClick={() => handleGenerate()}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-500 to-[#fa5c5c] hover:brightness-110 disabled:opacity-45 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" />
              <span>Spiel-Code mit Creative KI erstellen</span>
            </button>

            {currentGame && (
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="text-[11px] font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-300" />
                  <span>KI-Schnell-Remix (je 1 Code)</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Mach es schneller und actionreicher',
                    'Ändere Farbe auf Cyan Eis',
                    'Ändere Farbe auf Gold',
                    'Ändere Farbe auf Matrix Grün',
                  ].map((remix) => (
                    <button
                      key={remix}
                      type="button"
                      disabled={!quota.canGenerate}
                      onClick={() => {
                        setPrompt(remix);
                        handleGenerate(remix, true);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-zinc-300 cursor-pointer disabled:opacity-40"
                    >
                      + {remix}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* History */}
          {history.length > 0 && (
            <div className="rounded-3xl bg-[#12121e]/95 border border-white/10 p-5 space-y-3 shadow-xl">
              <div className="flex items-center gap-2 text-sm font-black text-white">
                <History className="w-4 h-4 text-zinc-400" />
                <span>Letzte KI-Projekte ({history.length})</span>
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCurrentGame(item);
                      setEditableCode(item.htmlCode);
                      setPrompt(item.prompt);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      currentGame?.id === item.id
                        ? 'bg-indigo-500/15 border-indigo-400/40'
                        : 'bg-black/30 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-black text-white truncate">{item.title}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5 uppercase">
                      {item.templateType} · Speed {item.speedMultiplier}x
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Live Game Preview & Code Editor */}
        <div className="lg:col-span-7 rounded-3xl bg-[#12121e]/95 border border-white/10 p-5 sm:p-6 space-y-4 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-1.5 bg-black/40 border border-white/10 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  viewMode === 'preview'
                    ? 'bg-indigo-500 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Live Spielen</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('code')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  viewMode === 'code'
                    ? 'bg-indigo-500 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>HTML5-Code</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!editableCode}
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-xs font-bold text-white cursor-pointer disabled:opacity-40"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Kopiert!' : 'Code kopieren'}</span>
              </button>

              <button
                type="button"
                disabled={!editableCode}
                onClick={handleDownloadHtml}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-xs font-bold text-emerald-200 cursor-pointer disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.html laden</span>
              </button>

              <Link
                href="/dashboard/upload"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#fa5c5c] hover:bg-[#e04848] text-xs font-black text-white"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Hochladen</span>
              </Link>
            </div>
          </div>

          {!editableCode ? (
            <div className="aspect-[16/10] rounded-2xl bg-[#090912] border border-dashed border-white/15 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <Bot className="w-12 h-12 text-indigo-400/70" />
              <div className="text-base font-black text-white">
                Bereit für dein erstes KI-Spiel
              </div>
              <p className="text-xs text-zinc-400 max-w-md">
                Wähle links eine Spiel-Idee aus oder beschreibe dein eigenes Spiel und klicke auf „Spiel-Code mit Creative KI erstellen“.
              </p>
            </div>
          ) : viewMode === 'preview' ? (
            <div className="rounded-2xl overflow-hidden border border-indigo-400/30 bg-[#070710]">
              <iframe
                key={editableCode}
                title={currentGame?.title || 'Creative KI Vorschau'}
                srcDoc={editableCode}
                sandbox="allow-scripts"
                className="w-full h-[460px] border-0 bg-[#070710]"
              />
            </div>
          ) : (
            <textarea
              value={editableCode}
              onChange={(e) => setEditableCode(e.target.value)}
              spellCheck={false}
              className="w-full h-[460px] bg-[#080810] border border-white/12 rounded-2xl p-4 font-mono text-xs text-emerald-300 leading-relaxed focus:outline-none focus:border-indigo-400"
            />
          )}

          {/* Live One-Click KI-Remix Buttons */}
          {currentGame && (
            <div className="rounded-2xl bg-[#0b0b15] border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Spiel live umbauen (1-Klick-Remix)</span>
                </span>
                <span className="text-[10px] font-bold text-zinc-400">
                  Kombiniere beliebig viele Upgrades!
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {([
                  { key: 'moreEnemies', label: '+ Mehr Gegner', activeClass: 'bg-red-500 text-white border-red-300' },
                  { key: 'doublePoints', label: '+ Doppel-Punkte', activeClass: 'bg-[#facc15] text-black border-amber-200' },
                  { key: 'nightMode', label: '+ Nachtmodus', activeClass: 'bg-indigo-500 text-white border-indigo-300' },
                  { key: 'particles', label: '+ Partikel-Explosionen', activeClass: 'bg-fuchsia-500 text-white border-fuchsia-300' },
                  { key: 'touchControls', label: '+ Touch-Steuerung (Handy)', activeClass: 'bg-emerald-500 text-black border-emerald-200' },
                ] as { key: keyof AiRemixFlags; label: string; activeClass: string }[]).map((btn) => {
                  const active = Boolean(remixFlags[btn.key]);
                  return (
                    <button
                      key={btn.key}
                      type="button"
                      disabled={!quota.canGenerate}
                      onClick={() => toggleLiveRemix(btn.key)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-black transition-all cursor-pointer disabled:opacity-40 ${
                        active
                          ? btn.activeClass
                          : 'bg-white/[0.05] hover:bg-white/12 text-zinc-200 border-white/15'
                      }`}
                    >
                      {active ? `✓ ${btn.label.replace(/^\+\s*/, '')}` : btn.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
