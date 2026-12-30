'use client';

import { Gamepad2, Heart, Sparkles } from 'lucide-react';

const MEMORIES = [
  {
    icon: '🎮',
    title: 'Indie-Spiele & Webgames',
    desc: 'Von MineBlock & VoxelCrypt bis MichBank Tycoon 2D und Silvester Sky-Show 2027.',
  },
  {
    icon: '🏦',
    title: 'MichCoins-Bank & Shop',
    desc: 'VIP-Bankkarten, Zinsen, Glücksrad, Spind-Cosmetics & der Season Pass.',
  },
  {
    icon: '✨',
    title: 'Events & Kooperationen',
    desc: 'Winterfest, Doomsday, Iron Man, Minecraft DE, MineBlock & gemeinsame Turniere.',
  },
  {
    icon: '🖥️',
    title: 'Studio, Sites, TV & OS',
    desc: 'Dev Studio 3.0, eigenes Webhosting, Trailer-Kanal & mich.io OS im Browser.',
  },
];

export default function ShutdownFarewellScreen() {
  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto bg-[radial-gradient(circle_at_50%_0%,#16263d_0%,#0b1220_48%,#05070d_100%)] text-[#dbe4ed]">
      <div className="min-h-screen flex items-center justify-center px-4 py-12 sm:py-16">
        <div className="w-full max-w-3xl space-y-8 text-center">
          {/* Brand & Offline Badge */}
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#2a475e] to-[#111b2a] border border-[#66c0f4]/50 flex items-center justify-center shadow-[0_0_40px_rgba(102,192,244,0.22)]">
              <Gamepad2 className="w-8 h-8 text-[#66c0f4]" />
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.05] border border-white/15 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#94a3b8]">
              <span className="w-2 h-2 rounded-full bg-rose-400" />
              <span>mich.io · Abgeschaltet · 31. Dezember 2026</span>
            </div>
          </div>

          {/* Main Farewell Message */}
          <div className="space-y-4">
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              Danke für eine unvergessliche Zeit auf{' '}
              <span className="text-[#66c0f4]">mich.io</span>.
            </h1>
            <p className="text-sm sm:text-base text-[#cbd5e1] max-w-2xl mx-auto leading-relaxed">
              Heute schließen wir die Türen von <strong className="text-white">mich.io</strong>.
              Was als kleine Idee für eine eigene Indie-Game-Plattform begann, wurde dank euch zu
              einer riesigen Welt voller eigener Spiele, Events, Ideen und Kreativität.
            </p>
            <p className="text-xs sm:text-sm text-[#94a3b8] max-w-xl mx-auto leading-relaxed">
              Ein riesiges Dankeschön an jeden einzelnen Spieler, Entwickler, Tester und Freund,
              der mitgespielt, Spiele hochgeladen, Feedback gegeben und diese Plattform lebendig
              gemacht hat.
            </p>
          </div>

          {/* Highlights / Memories */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left pt-2">
            {MEMORIES.map((m) => (
              <div
                key={m.title}
                className="rounded-2xl bg-[#0e1726]/85 border border-white/10 p-4 space-y-1.5 shadow-lg"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl">{m.icon}</span>
                  <h2 className="text-sm font-black text-white">{m.title}</h2>
                </div>
                <p className="text-xs text-[#94a3b8] leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>

          {/* Closing Card */}
          <div className="rounded-2xl bg-gradient-to-r from-[#0f1f33] via-[#131b2c] to-[#1d142c] border border-[#66c0f4]/35 p-6 space-y-2.5 shadow-2xl">
            <div className="inline-flex items-center justify-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auf Wiedersehen &amp; Guten Rutsch ins Jahr 2027</span>
            </div>
            <p className="text-xs sm:text-sm text-[#dbe4ed]">
              Bleibt kreativ, baut weiter coole Projekte — und vielleicht sieht man sich eines Tages wieder.
            </p>
            <div className="pt-2 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#66c0f4]">
              <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
              <span>Euer mich.io Team (@Michiooffizial)</span>
            </div>
          </div>

          <div className="text-[11px] font-mono text-[#64748b] pt-2">
            © 2026 mich.io — Danke fürs Dabeisein.
          </div>
        </div>
      </div>
    </div>
  );
}
