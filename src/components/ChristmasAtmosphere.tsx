'use client';

import { useState, useEffect } from 'react';
import { Snowflake } from 'lucide-react';

const FLAKES = Array.from({ length: 38 }, (_, i) => ({
  id: i,
  left: `${(i * 2.65) % 100}%`,
  duration: `${6 + (i % 8) * 1.7}s`,
  delay: `${(i % 7) * -1.9}s`,
  size: `${10 + (i % 5) * 4}px`,
  symbol: i % 3 === 0 ? '❄' : i % 3 === 1 ? '❅' : '✦',
}));

const BULB_COLORS = [
  'bg-red-500 shadow-[0_0_12px_#ef4444]',
  'bg-amber-400 shadow-[0_0_12px_#fbbf24]',
  'bg-emerald-400 shadow-[0_0_12px_#34d399]',
  'bg-sky-300 shadow-[0_0_12px_#7dd3fc]',
];

const BULBS = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  colorClass: BULB_COLORS[i % BULB_COLORS.length],
  delay: `${(i % 4) * 0.45}s`,
}));

export default function ChristmasAtmosphere() {
  const [iceMode, setIceMode] = useState(true);

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const saved = localStorage.getItem('mich_snow_enabled_v1');
        setIceMode(saved !== 'false');
      } catch {}
    };
    syncFromStorage();
    window.addEventListener('mich-settings-updated', syncFromStorage);
    return () => window.removeEventListener('mich-settings-updated', syncFromStorage);
  }, []);

  useEffect(() => {
    if (iceMode) {
      document.body.classList.add('xmas-ice-mode');
    } else {
      document.body.classList.remove('xmas-ice-mode');
    }
  }, [iceMode]);

  const toggleIceMode = () => {
    const next = !iceMode;
    setIceMode(next);
    try {
      localStorage.setItem('mich_snow_enabled_v1', String(next));
    } catch {}
  };

  return (
    <>
      {iceMode && (
        <>
          {/* Blinking Christmas Fairy Lights across top */}
          <div
            aria-hidden="true"
            className="fixed top-0 left-0 right-0 z-[60] pointer-events-none flex items-center justify-between px-4 sm:px-8"
          >
            {BULBS.map((b) => (
              <span
                key={b.id}
                style={{ animationDelay: b.delay }}
                className={`xmas-bulb w-2 h-2.5 rounded-b-full ${b.colorClass}`}
              />
            ))}
          </div>

          {/* Heavy Falling Snow */}
          <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-40">
            {FLAKES.map((f) => (
              <span
                key={f.id}
                className="snowflake"
                style={{
                  left: f.left,
                  animationDuration: f.duration,
                  animationDelay: f.delay,
                  fontSize: f.size,
                }}
              >
                {f.symbol}
              </span>
            ))}
          </div>
        </>
      )}

      <button
        type="button"
        onClick={toggleIceMode}
        title={iceMode ? 'Weihnachts- & Eis-Effekte ausschalten' : 'Weihnachts- & Eis-Effekte einschalten'}
        className="fixed bottom-4 left-4 z-50 px-3.5 py-2 rounded-full bg-[#0a1628]/90 backdrop-blur-md border border-sky-300/40 text-[11px] font-extrabold text-sky-200 hover:bg-sky-500/25 flex items-center gap-1.5 shadow-xl cursor-pointer transition-all"
      >
        <Snowflake
          className={`w-3.5 h-3.5 ${iceMode ? 'text-sky-300 animate-spin' : 'text-zinc-500'}`}
          style={{ animationDuration: '8s' }}
        />
        <span>{iceMode ? '❄️ Eis & Xmas: AN' : '❄️ Eis & Xmas: AUS'}</span>
      </button>
    </>
  );
}
