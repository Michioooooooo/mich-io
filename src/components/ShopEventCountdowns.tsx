'use client';

import { useEffect, useState } from 'react';
import {
  DOOMSDAY_PROMO_END_ISO,
  IRON_MAN_PROMO_END_ISO,
} from '@/lib/creatorCodeStore';

function formatRemaining(targetIso: string, nowMs: number) {
  const diff = new Date(targetIso).getTime() - nowMs;
  if (diff <= 0) return { expired: true, text: '00:00:00' };
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const hms = `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return {
    expired: false,
    text: days > 0 ? `${days}T ${hms}` : hms,
  };
}

export default function ShopEventCountdowns() {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const doom =
    nowMs === null ? null : formatRemaining(DOOMSDAY_PROMO_END_ISO, nowMs);
  const iron =
    nowMs === null ? null : formatRemaining(IRON_MAN_PROMO_END_ISO, nowMs);

  const showDoom = doom !== null && !doom.expired;
  const showIron = iron === null || !iron.expired;
  if (!showDoom && !showIron) return null;

  return (
    <div className={`grid grid-cols-1 gap-3 ${showDoom && showIron ? 'md:grid-cols-2' : ''}`}>
      {/* DOOMSDAY COUNTDOWN */}
      {showDoom && (
        <div className="bg-gradient-to-r from-[#061f14] via-[#122026] to-[#16202d] border border-emerald-400/70 px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-emerald-500 text-black">
                DOOM
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 truncate">
                Doomsday-Items verschwinden in
              </span>
            </div>
            <div className="text-[10px] text-[#8f98a0] mt-0.5">
              27.12.2026 · 15:00 Uhr (Gekaufte Items bleiben erhalten!)
            </div>
          </div>
          <div className="font-mono text-base sm:text-xl font-black text-emerald-300 shrink-0 tabular-nums">
            {doom.text}
          </div>
        </div>
      )}

      {/* IRON MAN COUNTDOWN */}
      {showIron && (
        <div className="bg-gradient-to-r from-[#2b0909] via-[#1f161b] to-[#16202d] border border-red-500/75 px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-gradient-to-r from-red-600 to-amber-400 text-black">
                IRON
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 truncate">
                600 % Boost &amp; IRON-Drop enden in
              </span>
            </div>
            <div className="text-[10px] text-[#8f98a0] mt-0.5">
              31.12.2026 · 23:59 Uhr (Creator-Code Anteil: 600 %)
            </div>
          </div>
          <div className="font-mono text-base sm:text-xl font-black text-cyan-300 shrink-0 tabular-nums">
            {iron === null ? '--:--:--' : iron.text}
          </div>
        </div>
      )}
    </div>
  );
}
