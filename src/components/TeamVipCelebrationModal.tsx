'use client';

import { useEffect, useRef } from 'react';
import { Sparkles, Rocket, Crown, Check, X } from 'lucide-react';

interface TeamVipCelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function playTeamVipFanfare() {
  if (typeof window === 'undefined') return;
  try {
    const rawSettings = localStorage.getItem('mich_user_settings_v1');
    if (rawSettings && JSON.parse(rawSettings)?.soundEffectsEnabled === false) {
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Epic ascending arpeggio + final shimmer chord
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5]; // C5 E5 G5 B5 C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sawtooth';
      const t = now + idx * 0.085;
      const dur = idx === notes.length - 1 ? 0.9 : 0.25;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  } catch {
    // Ignore autoplay restrictions
  }
}

export default function TeamVipCelebrationModal({
  isOpen,
  onClose,
}: TeamVipCelebrationModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    playTeamVipFanfare();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    const canvas = canvasRef.current;
    if (!canvas) {
      return () => window.removeEventListener('keydown', onKey);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return () => window.removeEventListener('keydown', onKey);
    }

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const colors = ['#22d3ee', '#38bdf8', '#fbbf24', '#a855f7', '#34d399', '#ffffff'];
    const particles = Array.from({ length: 140 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 11;
      return {
        x: width / 2,
        y: height / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: 4 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        alpha: 1,
      };
    });

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16; // gravity
        p.vx *= 0.99;
        p.rot += p.vRot;
        if (p.y > height + 30) {
          p.y = -20;
          p.x = Math.random() * width;
          p.vy = 2 + Math.random() * 4;
          p.vx = (Math.random() - 0.5) * 2;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
      rafId = requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-300"
    >
      {/* Fullscreen Confetti Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-0"
      />

      {/* Glowing Modal Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 max-w-xl w-full rounded-3xl bg-gradient-to-b from-[#0a233d] via-[#11152c] to-[#1a0f33] border-2 border-cyan-300/60 p-7 sm:p-10 text-center shadow-[0_0_120px_rgba(34,211,238,0.45)] overflow-hidden"
      >
        {/* Rotating Glow Backdrop */}
        <div
          aria-hidden="true"
          className="absolute -inset-24 bg-[conic-gradient(from_0deg,transparent,rgba(34,211,238,0.18),transparent,rgba(251,191,36,0.16),transparent)] animate-[spin_10s_linear_infinite] pointer-events-none"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Schließen"
          className="absolute top-4 right-4 z-20 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative z-10 space-y-5">
          {/* Animated Diamond Crest */}
          <div className="relative mx-auto w-24 h-24 rounded-3xl bg-gradient-to-br from-cyan-300 via-sky-400 to-indigo-500 p-[2px] shadow-[0_0_50px_rgba(56,189,248,0.7)] animate-bounce">
            <div className="w-full h-full rounded-[22px] bg-[#081326] flex items-center justify-center text-5xl">
              💎
            </div>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 text-black text-xs font-black uppercase tracking-widest shadow-lg">
              <Sparkles className="w-3.5 h-3.5" />
              <span>WILLKOMMEN IM TEAM VIP</span>
            </span>

            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-white to-amber-200">
              TEAM VIP AKTIVIERT!
            </h2>

            <p className="text-xs sm:text-sm text-cyan-100/85 max-w-md mx-auto leading-relaxed">
              Du bist jetzt offiziell Mitglied von <strong className="text-white">💎 Studio VIP / Ultra</strong>. Alle Power-Creator- &amp; VIP-Rechte sind ab sofort freigeschaltet!
            </p>
          </div>

          {/* Unlocked VIP Perks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left pt-1">
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/[0.06] border border-cyan-300/30">
              <Crown className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-xs font-bold text-white">Alle PRO-Vorteile &amp; ∞ Slots</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/[0.06] border border-cyan-300/30">
              <Rocket className="w-4 h-4 text-cyan-300 shrink-0" />
              <span className="text-xs font-bold text-white">1x Startseiten-Spotlight / Woche</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/[0.06] border border-cyan-300/30">
              <Sparkles className="w-4 h-4 text-purple-300 shrink-0" />
              <span className="text-xs font-bold text-white">Early Access zu Live-Events</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/[0.06] border border-cyan-300/30">
              <Check className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="text-xs font-bold text-white">Exklusiver 💎 TEAM VIP Status</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 hover:brightness-110 text-black font-black text-sm shadow-2xl shadow-cyan-400/30 cursor-pointer transition-transform active:scale-[0.98]"
          >
            💎 Ab ins TEAM VIP!
          </button>
        </div>
      </div>
    </div>
  );
}
