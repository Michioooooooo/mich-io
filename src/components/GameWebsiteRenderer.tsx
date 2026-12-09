'use client';

import type { GameWebsiteConfig, WebsiteBlock } from '@/lib/gameWebsiteStore';
import {
  Activity,
  CheckCircle2,
  Clock,
  HelpCircle,
  Map,
  Newspaper,
  Sparkles,
  Wrench,
} from 'lucide-react';

interface GameWebsiteRendererProps {
  config: GameWebsiteConfig;
  fallbackAccentColor?: string;
}

export default function GameWebsiteRenderer({
  config,
  fallbackAccentColor = '#fa5c5c',
}: GameWebsiteRendererProps) {
  if (!config?.enabled) return null;

  const visibleBlocks = (config.blocks || []).filter((b) => b.visible);
  if (visibleBlocks.length === 0) return null;

  const accent = config.accentColor || fallbackAccentColor;

  const themeSurface =
    config.themeStyle === 'cyber'
      ? 'bg-gradient-to-br from-[#0b182e]/95 via-[#101324]/95 to-[#180d29]/95 border-cyan-400/25'
      : config.themeStyle === 'retro'
      ? 'bg-gradient-to-br from-[#1b150c]/95 via-[#14121d]/95 to-[#1b1116]/95 border-amber-400/25'
      : config.themeStyle === 'cozy'
      ? 'bg-gradient-to-br from-[#0e211b]/95 via-[#121622]/95 to-[#1b1322]/95 border-emerald-400/25'
      : 'bg-[#12121e]/95 border-white/10';

  const renderBlock = (block: WebsiteBlock) => {
    switch (block.type) {
      case 'hero': {
        const d = block.data;
        return (
          <section
            key={block.id}
            className={`relative overflow-hidden rounded-3xl border p-6 sm:p-9 shadow-2xl ${themeSurface}`}
          >
            <div
              className="absolute -right-16 -top-16 w-64 h-64 rounded-full blur-3xl opacity-20 pointer-events-none"
              style={{ backgroundColor: accent }}
            />
            <div className="relative z-10 space-y-3 max-w-3xl">
              {d.badge && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border"
                  style={{
                    backgroundColor: `${accent}22`,
                    borderColor: `${accent}55`,
                    color: '#fff',
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" style={{ color: accent }} />
                  <span>{d.badge}</span>
                </span>
              )}
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                {d.headline}
              </h2>
              {d.subheadline && (
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {d.subheadline}
                </p>
              )}
              {d.ctaLabel && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    style={{ backgroundColor: accent }}
                    className="px-5 py-2.5 rounded-xl text-white font-black text-xs shadow-lg hover:brightness-110 transition-all cursor-pointer"
                  >
                    {d.ctaLabel} ↑
                  </button>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'status': {
        const d = block.data;
        const badgeClass =
          d.overallStatus === 'online'
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
            : d.overallStatus === 'maintenance'
            ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
            : 'bg-sky-500/20 text-sky-300 border-sky-400/35';
        const statusLabel =
          d.overallStatus === 'online'
            ? '● Alle Systeme Online'
            : d.overallStatus === 'maintenance'
            ? '🔧 Wartung aktiv'
            : '🧪 Beta / Testphase';

        return (
          <section
            key={block.id}
            className={`rounded-3xl border p-6 sm:p-7 space-y-5 shadow-xl ${themeSurface}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Activity className="w-5 h-5" style={{ color: accent }} />
                <h3 className="text-lg font-black text-white">Live-Status &amp; Build-Monitor</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-white/10 text-zinc-200">
                  {d.version}
                </span>
                <span className={`text-xs font-black px-3 py-1 rounded-full border ${badgeClass}`}>
                  {statusLabel}
                </span>
              </div>
            </div>

            {d.nextUpdateLabel && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
                  <span>{d.nextUpdateLabel}</span>
                  <span>{Math.max(0, Math.min(100, d.nextUpdatePercent))}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.max(0, Math.min(100, d.nextUpdatePercent))}%`,
                      backgroundColor: accent,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(d.items || []).map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-black/35 border border-white/10 p-3.5 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-bold text-zinc-300">{item.label}</span>
                  <span
                    className={`text-xs font-black ${
                      item.ok ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'features': {
        const d = block.data;
        return (
          <section
            key={block.id}
            className={`rounded-3xl border p-6 sm:p-7 space-y-4 shadow-xl ${themeSurface}`}
          >
            <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5" style={{ color: accent }} />
              <span>{d.heading}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(d.cards || []).map((card, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-black/35 border border-white/10 p-5 space-y-2"
                >
                  <div className="text-2xl">{card.icon}</div>
                  <div className="text-sm font-black text-white">{card.title}</div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{card.description}</p>
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'roadmap': {
        const d = block.data;
        return (
          <section
            key={block.id}
            className={`rounded-3xl border p-6 sm:p-7 space-y-4 shadow-xl ${themeSurface}`}
          >
            <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Map className="w-5 h-5" style={{ color: accent }} />
              <span>{d.heading}</span>
            </h3>
            <div className="space-y-2.5">
              {(d.items || []).map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-black/35 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-start gap-3">
                    {item.status === 'done' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : item.status === 'in_progress' ? (
                      <Wrench className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-sm font-black text-white">{item.title}</div>
                      {item.note && <div className="text-xs text-zinc-400">{item.note}</div>}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border self-start sm:self-center ${
                      item.status === 'done'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                        : item.status === 'in_progress'
                        ? 'bg-amber-400/15 text-amber-300 border-amber-400/30'
                        : 'bg-sky-500/15 text-sky-300 border-sky-400/30'
                    }`}
                  >
                    {item.status === 'done'
                      ? 'Fertig'
                      : item.status === 'in_progress'
                      ? 'In Arbeit'
                      : 'Geplant'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'blog': {
        const d = block.data;
        return (
          <section
            key={block.id}
            className={`rounded-3xl border p-6 sm:p-7 space-y-4 shadow-xl ${themeSurface}`}
          >
            <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Newspaper className="w-5 h-5" style={{ color: accent }} />
              <span>{d.heading}</span>
            </h3>
            <div className="space-y-3">
              {(d.posts || []).map((post, idx) => (
                <article
                  key={idx}
                  className="rounded-2xl bg-black/35 border border-white/10 p-5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border"
                      style={{
                        backgroundColor: `${accent}20`,
                        borderColor: `${accent}45`,
                        color: '#fff',
                      }}
                    >
                      {post.tag || 'BLOG'}
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-500">{post.date}</span>
                  </div>
                  <h4 className="text-base font-black text-white">{post.title}</h4>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                    {post.body}
                  </p>
                </article>
              ))}
            </div>
          </section>
        );
      }

      case 'faq': {
        const d = block.data;
        return (
          <section
            key={block.id}
            className={`rounded-3xl border p-6 sm:p-7 space-y-4 shadow-xl ${themeSurface}`}
          >
            <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5" style={{ color: accent }} />
              <span>{d.heading}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(d.items || []).map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-1.5"
                >
                  <div className="text-xs font-black text-white">{item.question}</div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{item.answer}</p>
                </div>
              ))}
            </div>
          </section>
        );
      }
    }
  };

  return <div className="space-y-5">{visibleBlocks.map(renderBlock)}</div>;
}
