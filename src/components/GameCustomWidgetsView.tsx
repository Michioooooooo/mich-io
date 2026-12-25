'use client';

import { GameCustomWidget } from '@/lib/gamePageLayoutStore';
import { ExternalLink, Keyboard, FileText, Users, Link2 } from 'lucide-react';

export default function GameCustomWidgetsView({
  widgets,
  accentColor,
}: {
  widgets: GameCustomWidget[];
  accentColor?: string;
}) {
  if (!widgets || widgets.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {widgets.map((w) => {
        const Icon =
          w.type === 'controls'
            ? Keyboard
            : w.type === 'patchnotes'
            ? FileText
            : w.type === 'credits'
            ? Users
            : Link2;

        return (
          <div
            key={w.id}
            className="game-card-theme bg-[#16202d] border border-[#2a475e] rounded-xl p-5 space-y-3 shadow-lg"
          >
            <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2 pb-2 border-b border-[#2a475e]">
              <Icon className="w-4 h-4" style={{ color: accentColor || '#66c0f4' }} />
              <span>{w.title}</span>
            </h3>

            {w.type === 'cta_links' ? (
              <div className="space-y-2">
                {w.items.map((it, idx) => (
                  <a
                    key={idx}
                    href={it.url || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#0f1722] hover:bg-[#2a475e] border border-[#2a475e] hover:border-[#66c0f4] text-xs font-bold text-white transition-colors"
                  >
                    <span className="truncate">{it.label}</span>
                    <span className="inline-flex items-center gap-1 text-[#66c0f4] shrink-0">
                      <span>{it.value || 'Öffnen'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {w.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 bg-[#0f1722] border border-[#2a475e]/70 px-3 py-2 text-xs"
                  >
                    <span
                      className={
                        w.type === 'controls'
                          ? 'font-mono font-black text-[#beee11] bg-[#4c6b22]/50 px-2 py-0.5 border border-[#a4d007]/40 shrink-0'
                          : 'font-bold text-[#66c0f4] shrink-0'
                      }
                    >
                      {it.label}
                    </span>
                    <span className="text-[#c7d5e0] text-right">{it.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
