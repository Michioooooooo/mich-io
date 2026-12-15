'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Info,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Clock,
  Activity,
  UploadCloud,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import {
  AUTO_CHECK_INTERVAL_SECONDS,
  PLATFORM_RULES,
  RULE_CATEGORY_LABELS,
  acceptPlatformRules,
  getLastAutoModReport,
  hasAcceptedPlatformRules,
  type AutoModScanSummary,
  type RuleCategory,
  type RuleSeverity,
} from '@/lib/rulesEngine';

const SEVERITY_META: Record<
  RuleSeverity,
  { label: string; badgeClass: string; icon: typeof ShieldAlert }
> = {
  critical: {
    label: 'Kritisch / Sperre',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-500/35',
    icon: ShieldAlert,
  },
  warning: {
    label: 'Verwarnung',
    badgeClass: 'bg-amber-400/20 text-amber-300 border-amber-400/35',
    icon: AlertTriangle,
  },
  info: {
    label: 'Qualitätshinweis',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/35',
    icon: Info,
  },
};

export default function RulesPage() {
  const [selectedCategory, setSelectedCategory] = useState<'all' | RuleCategory>('all');
  const [accepted, setAccepted] = useState(false);
  const [report, setReport] = useState<AutoModScanSummary | null>(null);
  const [countdown, setCountdown] = useState(AUTO_CHECK_INTERVAL_SECONDS);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    setAccepted(hasAcceptedPlatformRules());
    const initial = getLastAutoModReport();
    if (initial) setReport(initial);

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<AutoModScanSummary>).detail;
      setReport(detail || getLastAutoModReport());
      setCountdown(AUTO_CHECK_INTERVAL_SECONDS);
      setScanning(false);
    };

    const onAccepted = () => setAccepted(hasAcceptedPlatformRules());

    window.addEventListener('mich-auto-check-updated', onUpdated);
    window.addEventListener('mich-rules-accepted', onAccepted);

    const timer = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? AUTO_CHECK_INTERVAL_SECONDS : prev - 1));
    }, 1000);

    return () => {
      window.removeEventListener('mich-auto-check-updated', onUpdated);
      window.removeEventListener('mich-rules-accepted', onAccepted);
      clearInterval(timer);
    };
  }, []);

  const handleManualScan = () => {
    setScanning(true);
    window.dispatchEvent(new CustomEvent('mich-auto-check-trigger'));
    setTimeout(() => setScanning(false), 2500);
  };

  const handleAccept = () => {
    acceptPlatformRules();
    setAccepted(true);
  };

  const filteredRules =
    selectedCategory === 'all'
      ? PLATFORM_RULES
      : PLATFORM_RULES.filter((r) => r.category === selectedCategory);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-8">
      {/* Top Back Link */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Zurück zu mich.io</span>
        </Link>
      </div>

      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-[#191429] via-[#12121f] to-[#0e1726] border border-white/12 p-6 sm:p-10 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-black uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Offizielles mich.io Regelwerk &amp; 30s-Schutz</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Klare Regeln für faire Spiele &amp; eine sichere Community
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Jedes veröffentlichte Spiel, jedes Profil und jede Bewertung auf mich.io unterliegt diesem Regelwerk.
              Zusätzlich läuft alle <strong className="text-white">30 Sekunden</strong> eine automatische Sicherheits- und Qualitätskontrolle.
            </p>
          </div>

          <div className="flex flex-col gap-3 shrink-0">
            {accepted ? (
              <div className="px-5 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs font-black flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>Regelwerk von dir akzeptiert</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAccept}
                className="px-6 py-3.5 rounded-2xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white text-xs sm:text-sm font-black shadow-lg shadow-[#fa5c5c]/25 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Regelwerk jetzt akzeptieren</span>
              </button>
            )}
            <Link
              href="/dashboard/upload"
              className="px-5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5 text-sky-400" />
              <span>Zum Entwickler-Studio</span>
            </Link>
          </div>
        </div>

        {/* Live 30s Auto-Check Telemetry Strip */}
        <div className="rounded-2xl bg-black/40 border border-white/10 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
              <Activity className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-zinc-400">Auto-Kontrolle</div>
              <div className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                <span>Aktiv · Alle {AUTO_CHECK_INTERVAL_SECONDS}s</span>
              </div>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold text-zinc-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Nächster Check in</span>
            </div>
            <div className="text-base font-black text-white">{countdown}s</div>
          </div>

          <div>
            <div className="text-[11px] font-bold text-zinc-400">Geprüfte Objekte</div>
            <div className="text-xs font-black text-zinc-100">
              {report
                ? `${report.gamesChecked} Spiele · ${report.profilesChecked} Profile · ${report.reviewsChecked} Reviews`
                : 'Wird initialisiert...'}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold text-zinc-400">Letzter Scan</div>
            <div className="text-xs font-black text-zinc-100">
              {report
                ? `${new Date(report.scannedAt).toLocaleTimeString('de-DE')} (${report.durationMs} ms)`
                : '—'}
            </div>
          </div>

          <div className="flex sm:justify-end">
            <button
              type="button"
              onClick={handleManualScan}
              disabled={scanning}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
              <span>{scanning ? 'Prüfe...' : 'Jetzt prüfen'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#fa5c5c] text-white shadow-md shadow-[#fa5c5c]/20'
              : 'bg-[#141422] border border-white/10 text-zinc-300 hover:text-white'
          }`}
        >
          Alle Regeln ({PLATFORM_RULES.length})
        </button>
        {(Object.keys(RULE_CATEGORY_LABELS) as RuleCategory[]).map((cat) => {
          const count = PLATFORM_RULES.filter((r) => r.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#fa5c5c] text-white shadow-md shadow-[#fa5c5c]/20'
                  : 'bg-[#141422] border border-white/10 text-zinc-300 hover:text-white'
              }`}
            >
              {RULE_CATEGORY_LABELS[cat]} ({count})
            </button>
          );
        })}
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredRules.map((rule) => {
          const sev = SEVERITY_META[rule.severity];
          const SevIcon = sev.icon;
          return (
            <article
              key={rule.id}
              className="rounded-3xl bg-[#131320] border border-white/10 p-6 space-y-4 shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-black px-2.5 py-1 rounded-lg bg-white/10 text-zinc-200 border border-white/10">
                    {rule.code}
                  </span>
                  <span className="text-[11px] font-bold text-zinc-400">
                    {RULE_CATEGORY_LABELS[rule.category]}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {rule.autoChecked && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      <Sparkles className="w-3 h-3" />
                      <span>30s Auto-Check</span>
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-full border ${sev.badgeClass}`}
                  >
                    <SevIcon className="w-3 h-3" />
                    <span>{sev.label}</span>
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-lg font-black text-white">{rule.title}</h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{rule.summary}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-3 space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Erlaubt</span>
                  </div>
                  <p className="text-[11px] text-zinc-200 leading-relaxed">{rule.allowedExample}</p>
                </div>
                <div className="rounded-2xl bg-red-500/10 border border-red-500/25 p-3 space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-red-300 flex items-center gap-1">
                    <XCircle className="w-3 h-3" />
                    <span>Verboten</span>
                  </div>
                  <p className="text-[11px] text-zinc-200 leading-relaxed">{rule.forbiddenExample}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
