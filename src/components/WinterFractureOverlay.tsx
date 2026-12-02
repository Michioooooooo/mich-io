'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getWinterEventState, WinterEventState } from '@/lib/winterEventStore';
import { Snowflake, Sparkles, ArrowRight } from 'lucide-react';

export default function WinterFractureOverlay() {
  const pathname = usePathname();
  const [state, setState] = useState<WinterEventState | null>(null);
  const [countdownText, setCountdownText] = useState('');

  useEffect(() => {
    const sync = () => {
      const s = getWinterEventState();
      setState(s);
      if (s.phase === 'frozen') {
        document.body.classList.add('winter-frozen-mode');
      } else {
        document.body.classList.remove('winter-frozen-mode');
      }
    };
    sync();
    window.addEventListener('mich-winter-event-updated', sync);
    return () => {
      window.removeEventListener('mich-winter-event-updated', sync);
      document.body.classList.remove('winter-frozen-mode');
    };
  }, []);

  useEffect(() => {
    if (!state || state.phase !== 'countdown') return;
    const tick = () => {
      const diff = Math.max(0, new Date(state.targetTimeIso).getTime() - Date.now());
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdownText(
        `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [state]);

  if (!state) return null;

  const isOnEventPage = pathname?.includes('/event');

  return (
    <>
      {/* Fullscreen Icy Frost Border + 50% Melted Icicles */}
      {state.phase === 'frozen' && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 pointer-events-none"
          style={{
            boxShadow:
              'inset 0 0 50px rgba(56, 189, 248, 0.18), inset 0 0 14px rgba(186, 230, 253, 0.18)',
          }}
        >
          <div
            className="absolute top-16 left-0 right-0 h-3 opacity-60"
            style={{
              backgroundRepeat: 'repeat-x',
              backgroundSize: '120px 12px',
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='12' viewBox='0 0 120 12'%3E%3Cpath d='M0 0 H120 V1.5 L112 9 L104 2 L95 11 L86 1.5 L77 8 L68 1.5 L59 10 L50 2 L41 8 L32 1.5 L23 11.5 L14 2 L6 8 L0 1.5 Z' fill='rgba(186,230,253,0.62)'/%3E%3C/svg%3E\")",
            }}
          />
          <div className="absolute top-20 left-3 text-xl opacity-45 animate-pulse">💧</div>
          <div className="absolute top-24 right-4 text-xl opacity-45 animate-pulse">🧊</div>
          <div className="absolute bottom-14 left-4 text-xl opacity-40 animate-pulse">❄️</div>
          <div className="absolute bottom-14 right-4 text-xl opacity-40 animate-pulse">💧</div>
        </div>
      )}

      {/* Top Event / Frozen Banner */}
      {!isOnEventPage && state.phase === 'frozen' && (
        <div className="bg-gradient-to-r from-sky-950/85 via-cyan-900/70 to-sky-950/85 border-b border-sky-300/25 px-4 py-2 text-center text-xs font-bold text-sky-100 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <Snowflake className="w-3.5 h-3.5 text-sky-300 animate-spin" />
            <span>
              <strong>TAUWETTER (50 % GESCHMOLZEN):</strong> Das Eis schmilzt langsam! <span className="line-through opacity-75">Shop</span> noch geschlossen · Coins pausiert.
            </span>
          </span>
          <Link
            href="/event"
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-400 text-black font-black text-[11px] hover:bg-sky-300"
          >
            <span>Zum Event</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      )}

      {!isOnEventPage && (state.phase === 'countdown' || state.phase === 'live') && (
        <div className="bg-gradient-to-r from-indigo-950/90 via-purple-900/80 to-sky-950/90 border-b border-indigo-400/35 px-4 py-2 text-center text-xs font-bold text-indigo-100 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>
              <strong>LIVE EVENT: THE WINTER FRACTURE</strong>
              {state.phase === 'live' ? ' — JETZT LIVE!' : ` · Start in ${countdownText}`}
            </span>
          </span>
          <Link
            href="/event"
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-black font-black text-[11px] hover:bg-amber-300"
          >
            <span>Live-Lobby betreten</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      )}
    </>
  );
}
