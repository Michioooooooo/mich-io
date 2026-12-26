'use client';

import { useEffect, useState } from 'react';
import {
  PATCH_TYPE_META,
  PatchNote,
  fetchGamePatchNotes,
  markPatchNoteSeen,
} from '@/lib/patchNotesStore';
import { ChevronDown, ChevronUp, Megaphone } from 'lucide-react';

export default function GamePatchNotesTimeline({
  supabase,
  gameId,
}: {
  supabase: any;
  gameId: string;
}) {
  const [notes, setNotes] = useState<PatchNote[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const list = await fetchGamePatchNotes(supabase, gameId);
      if (!active) return;
      setNotes(list);
      if (list.length > 0) {
        setExpandedId((prev) => prev || list[0].id);
        markPatchNoteSeen(gameId, list[0].published_at);
      }
    };
    load();
    const onUpdated = () => load();
    window.addEventListener('mich-patch-notes-updated', onUpdated);
    return () => {
      active = false;
      window.removeEventListener('mich-patch-notes-updated', onUpdated);
    };
  }, [supabase, gameId]);

  if (notes.length === 0) return null;

  return (
    <div className="game-card-theme bg-[#16202d] border border-[#2a475e] rounded-2xl p-6 sm:p-8 shadow-xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2a475e]">
        <h2 className="text-xl font-bold flex items-center gap-2 text-white">
          <Megaphone className="w-5 h-5 text-[#66c0f4]" />
          <span>Patch-Notes &amp; Update-Timeline</span>
        </h2>
        <span className="text-[11px] font-bold px-2.5 py-1 bg-[#0f1722] border border-[#2a475e] text-[#a4d007]">
          Aktuell: {notes[0].version}
        </span>
      </div>

      <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-[#2a475e]">
        {notes.map((n, idx) => {
          const meta = PATCH_TYPE_META[n.type] || PATCH_TYPE_META.minor;
          const isExpanded = expandedId === n.id;
          return (
            <div key={n.id} className="relative">
              <span
                className="absolute -left-[20px] top-3 w-3.5 h-3.5 rounded-full border-2 border-[#16202d]"
                style={{ backgroundColor: meta.dotColor }}
              />
              <div className="bg-[#0f1722] border border-[#2a475e] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : n.id)}
                  className="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-white/[0.03] cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {idx === 0 && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 bg-[#a4d007] text-black uppercase animate-pulse">
                          NEU
                        </span>
                      )}
                      <span className={`text-[10px] font-black px-1.5 py-0.5 border ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#66c0f4]">
                        {n.version}
                      </span>
                      <span className="text-[11px] text-[#8f98a0]">
                        {new Date(n.published_at).toLocaleDateString('de-DE')}
                      </span>
                    </div>
                    <div className="text-sm sm:text-base font-bold text-white truncate">
                      {n.title}
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#8f98a0] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#8f98a0] shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 space-y-3 border-t border-[#2a475e]/60 pt-3">
                    {n.banner_url && (
                      <img
                        src={n.banner_url}
                        alt={n.title}
                        className="w-full h-40 object-cover border border-[#2a475e]"
                      />
                    )}
                    {n.summary && <p className="text-xs sm:text-sm text-[#c7d5e0]">{n.summary}</p>}
                    {n.changes.length > 0 && (
                      <ul className="space-y-1.5">
                        {n.changes.map((c, i) => (
                          <li
                            key={i}
                            className="text-xs text-[#c7d5e0] flex items-start gap-2"
                          >
                            <span className="text-[#a4d007] font-bold">•</span>
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
