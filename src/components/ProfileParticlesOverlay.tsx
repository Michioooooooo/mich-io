'use client';

export type ProfileEffectKind = 'stars' | 'matrix' | 'gold' | 'sakura' | 'xmas_gold' | 'doomsday_rift' | 'iron_man_arc' | 'mc_blocks' | 'silvester_fireworks' | 'zero_point' | 'mb_wave3_rift';

interface ParticleSpec {
  id: number;
  left: string;
  delay: string;
  duration: string;
  size: number;
  symbol: string;
  colorClass: string;
}

const EFFECT_PARTICLES: Record<ProfileEffectKind, ParticleSpec[]> = {
  stars: Array.from({ length: 14 }, (_, i) => ({
    id: i,
    left: `${(i * 7.3 + 4) % 94}%`,
    delay: `${(i * 0.45) % 4}s`,
    duration: `${3.2 + (i % 4) * 0.8}s`,
    size: 10 + (i % 3) * 4,
    symbol: i % 2 === 0 ? '✦' : '★',
    colorClass: 'text-sky-300/80 drop-shadow-[0_0_6px_rgba(125,211,252,0.8)]',
  })),
  matrix: Array.from({ length: 16 }, (_, i) => ({
    id: i,
    left: `${(i * 6.2 + 2) % 95}%`,
    delay: `${(i * 0.35) % 3.5}s`,
    duration: `${2.4 + (i % 4) * 0.6}s`,
    size: 11 + (i % 2) * 3,
    symbol: ['0', '1', 'λ', '⌘', '◈'][i % 5],
    colorClass: 'font-mono font-black text-emerald-400/75 drop-shadow-[0_0_6px_rgba(52,211,153,0.75)]',
  })),
  gold: Array.from({ length: 14 }, (_, i) => ({
    id: i,
    left: `${(i * 7.1 + 3) % 94}%`,
    delay: `${(i * 0.4) % 3.8}s`,
    duration: `${3 + (i % 3) * 0.9}s`,
    size: 10 + (i % 3) * 4,
    symbol: i % 3 === 0 ? '🪙' : '✨',
    colorClass: 'text-amber-300/85 drop-shadow-[0_0_8px_rgba(251,191,36,0.85)]',
  })),
  sakura: Array.from({ length: 14 }, (_, i) => ({
    id: i,
    left: `${(i * 7.4 + 3) % 94}%`,
    delay: `${(i * 0.5) % 4.2}s`,
    duration: `${3.6 + (i % 4) * 0.8}s`,
    size: 11 + (i % 3) * 3,
    symbol: i % 2 === 0 ? '🌸' : '✿',
    colorClass: 'text-pink-300/85 drop-shadow-[0_0_6px_rgba(244,114,182,0.75)]',
  })),
  xmas_gold: Array.from({ length: 18 }, (_, i) => ({
    id: i,
    left: `${(i * 5.7 + 2) % 96}%`,
    delay: `${(i * 0.35) % 4}s`,
    duration: `${2.8 + (i % 4) * 0.7}s`,
    size: 11 + (i % 3) * 4,
    symbol: ['❄️', '✨', '⭐', '🎄'][i % 4],
    colorClass:
      i % 2 === 0
        ? 'text-amber-300/95 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]'
        : 'text-sky-200/90 drop-shadow-[0_0_8px_rgba(186,230,253,0.85)]',
  })),
  doomsday_rift: Array.from({ length: 18 }, (_, i) => ({
    id: i,
    left: `${(i * 5.8 + 2) % 96}%`,
    delay: `${(i * 0.32) % 3.6}s`,
    duration: `${2.5 + (i % 4) * 0.65}s`,
    size: 11 + (i % 3) * 4,
    symbol: ['⚡', '◈', '✦', '◆'][i % 4],
    colorClass:
      i % 2 === 0
        ? 'text-emerald-400/95 drop-shadow-[0_0_12px_rgba(16,185,129,0.95)]'
        : 'text-amber-300/90 drop-shadow-[0_0_10px_rgba(250,204,21,0.9)]',
  })),
  iron_man_arc: Array.from({ length: 20 }, (_, i) => ({
    id: i,
    left: `${(i * 5.3 + 2) % 96}%`,
    delay: `${(i * 0.28) % 3.2}s`,
    duration: `${2.2 + (i % 4) * 0.6}s`,
    size: 11 + (i % 3) * 4,
    symbol: ['⬡', '✦', '⚡', '◈'][i % 4],
    colorClass:
      i % 3 === 0
        ? 'text-cyan-300/95 drop-shadow-[0_0_12px_rgba(34,211,238,0.95)]'
        : i % 3 === 1
        ? 'text-amber-400/95 drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]'
        : 'text-red-500/95 drop-shadow-[0_0_12px_rgba(239,68,68,0.95)]',
  })),
  mc_blocks: Array.from({ length: 18 }, (_, i) => ({
    id: i,
    left: `${(i * 5.6 + 2) % 96}%`,
    delay: `${(i * 0.3) % 3.5}s`,
    duration: `${2.6 + (i % 4) * 0.7}s`,
    size: 11 + (i % 3) * 4,
    symbol: ['■', '◆', '⛏', '✦'][i % 4],
    colorClass:
      i % 3 === 0
        ? 'text-[#55ff55]/95 drop-shadow-[0_0_10px_rgba(85,255,85,0.9)]'
        : i % 3 === 1
        ? 'text-[#beee11]/95 drop-shadow-[0_0_10px_rgba(190,238,17,0.9)]'
        : 'text-emerald-400/95 drop-shadow-[0_0_10px_rgba(16,185,129,0.9)]',
  })),
  silvester_fireworks: Array.from({ length: 22 }, (_, i) => ({
    id: i,
    left: `${(i * 4.9 + 2) % 96}%`,
    delay: `${(i * 0.25) % 3.2}s`,
    duration: `${2.2 + (i % 4) * 0.55}s`,
    size: 11 + (i % 3) * 4,
    symbol: ['🎆', '✨', '🎇', '✦'][i % 4],
    colorClass:
      i % 3 === 0
        ? 'text-amber-300/95 drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]'
        : i % 3 === 1
        ? 'text-fuchsia-400/95 drop-shadow-[0_0_12px_rgba(232,121,249,0.95)]'
        : 'text-cyan-300/95 drop-shadow-[0_0_12px_rgba(34,211,238,0.95)]',
  })),
  zero_point: Array.from({ length: 24 }, (_, i) => ({
    id: i,
    left: `${(i * 4.5 + 2) % 96}%`,
    delay: `${(i * 0.22) % 3.0}s`,
    duration: `${2.1 + (i % 4) * 0.5}s`,
    size: 12 + (i % 3) * 4,
    symbol: ['◉', '⟡', '◈', '✦'][i % 4],
    colorClass:
      i % 3 === 0
        ? 'text-white/95 drop-shadow-[0_0_14px_rgba(255,255,255,0.95)]'
        : i % 3 === 1
        ? 'text-cyan-300/95 drop-shadow-[0_0_14px_rgba(56,189,248,0.95)]'
        : 'text-purple-400/95 drop-shadow-[0_0_14px_rgba(192,132,252,0.95)]',
  })),
  mb_wave3_rift: Array.from({ length: 20 }, (_, i) => ({
    id: i,
    left: `${(i * 5.2 + 2) % 96}%`,
    delay: `${(i * 0.26) % 3.2}s`,
    duration: `${2.3 + (i % 4) * 0.55}s`,
    size: 11 + (i % 3) * 4,
    symbol: ['◆', '◈', '■', '✦'][i % 4],
    colorClass:
      i % 3 === 0
        ? 'text-violet-400/95 drop-shadow-[0_0_12px_rgba(167,139,250,0.95)]'
        : i % 3 === 1
        ? 'text-emerald-400/95 drop-shadow-[0_0_12px_rgba(52,211,153,0.95)]'
        : 'text-cyan-300/95 drop-shadow-[0_0_12px_rgba(34,211,238,0.95)]',
  })),
};

export default function ProfileParticlesOverlay({
  effectKind,
}: {
  effectKind?: ProfileEffectKind | null;
}) {
  if (!effectKind || !EFFECT_PARTICLES[effectKind]) return null;
  const particles = EFFECT_PARTICLES[effectKind];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
    >
      <style>{`
        @keyframes michFloatDown {
          0% { transform: translateY(-18px) rotate(0deg); opacity: 0; }
          15% { opacity: 0.9; }
          85% { opacity: 0.85; }
          100% { transform: translateY(260px) rotate(220deg); opacity: 0; }
        }
      `}</style>
      {particles.map((p) => (
        <span
          key={p.id}
          className={`absolute top-0 select-none ${p.colorClass}`}
          style={{
            left: p.left,
            fontSize: `${p.size}px`,
            animation: `michFloatDown ${p.duration} linear ${p.delay} infinite`,
          }}
        >
          {p.symbol}
        </span>
      ))}
    </div>
  );
}
