'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  getWinterEventState,
  startWinterEventLive,
  freezePlatformAfterEvent,
  thawPlatformFromEvent,
  resetWinterEventCountdown,
  claimWinterEventReward,
  WinterEventState,
} from '@/lib/winterEventStore';
import {
  Sparkles,
  Snowflake,
  Play,
  Volume2,
  VolumeX,
  Gift,
  Sun,
  RotateCcw,
  ArrowLeft,
  ShoppingBag,
  Clock,
  Zap,
} from 'lucide-react';

const EVENT_DURATION_SEC = 40;

export default function WinterFractureEventPage() {
  const [eventState, setEventState] = useState<WinterEventState>(() => getWinterEventState());
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [energyHits, setEnergyHits] = useState(0);
  const [muted, setMuted] = useState(false);
  const [rewardMsg, setRewardMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const burstsRef = useRef<{ x: number; y: number; r: number; life: number; color: string }[]>([]);

  const playSynth = (freq: number, dur = 0.18, type: OscillatorType = 'triangle', gainVal = 0.08) => {
    if (muted) return;
    try {
      if (!audioCtxRef.current) {
        const Ctx = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  };

  useEffect(() => {
    const sync = () => setEventState(getWinterEventState());
    sync();
    window.addEventListener('mich-winter-event-updated', sync);
    return () => window.removeEventListener('mich-winter-event-updated', sync);
  }, []);

  // Countdown tick
  useEffect(() => {
    if (eventState.phase !== 'countdown') return;
    const tick = () => {
      const diff = new Date(eventState.targetTimeIso).getTime() - Date.now();
      if (diff <= 0) {
        const next = startWinterEventLive();
        setEventState(next);
        setLiveSeconds(0);
        return;
      }
      setCountdown({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        mins: Math.floor((diff % 3600000) / 60000),
        secs: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [eventState.phase, eventState.targetTimeIso]);

  // Live Show Progression (40s 3-phase spectacle)
  useEffect(() => {
    if (eventState.phase !== 'live') {
      setLiveSeconds(0);
      return;
    }
    setEnergyHits(0);
    playSynth(110, 0.5, 'sawtooth', 0.08);
    const id = setInterval(() => {
      setLiveSeconds((prev) => {
        const next = prev + 1;
        if (next === 14) playSynth(220, 0.45, 'sawtooth', 0.09);
        if (next === 28) playSynth(440, 0.6, 'triangle', 0.11);
        if (next >= EVENT_DURATION_SEC) {
          clearInterval(id);
          playSynth(880, 0.8, 'sine', 0.12);
          const frozen = freezePlatformAfterEvent();
          setEventState(frozen);
          return EVENT_DURATION_SEC;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [eventState.phase]);

  // Interactive Canvas Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const stars = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2,
      p: Math.random() * Math.PI * 2,
    }));
    const snow = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.5 + Math.random() * 3,
      vx: -25 - Math.random() * 30,
      vy: 45 + Math.random() * 80,
    }));

    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      const phase = eventState.phase;
      const isLive = phase === 'live';
      const isFrozen = phase === 'frozen';
      const liveStage = liveSeconds < 14 ? 1 : liveSeconds < 28 ? 2 : 3;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Sky Gradient
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      if (isFrozen) {
        grad.addColorStop(0, '#041428');
        grad.addColorStop(1, '#0b2540');
      } else if (isLive && liveStage >= 2) {
        grad.addColorStop(0, '#1e0b36');
        grad.addColorStop(1, '#08203e');
      } else {
        grad.addColorStop(0, '#090b1a');
        grad.addColorStop(1, '#13162b');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Screen shake during live stage 2-3
      ctx.save();
      if (isLive && liveStage >= 2) {
        const shake = liveStage === 3 ? 6 : 2.5;
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // Stars
      for (const s of stars) {
        const alpha = 0.35 + 0.5 * Math.sin(t * 2 + s.p);
        ctx.fillStyle = `rgba(224, 242, 254, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      // Central Zero-Point / Winter Fracture Orb
      const baseR = isLive ? (liveStage === 3 ? 115 + Math.sin(t * 14) * 14 : 74 + Math.sin(t * 6) * 8) : 64 + Math.sin(t * 2.5) * 5;
      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, baseR * 2.6);
      if (isFrozen) {
        glow.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
        glow.addColorStop(0.4, 'rgba(56, 189, 248, 0.45)');
        glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
      } else if (isLive) {
        glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
        glow.addColorStop(0.35, 'rgba(168, 85, 247, 0.7)');
        glow.addColorStop(0.7, 'rgba(56, 189, 248, 0.35)');
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      } else {
        glow.addColorStop(0, 'rgba(224, 242, 254, 0.9)');
        glow.addColorStop(0.45, 'rgba(99, 102, 241, 0.4)');
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      }

      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Rotating Rift Rings
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (0.6 + i * 0.4) * (i % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = isFrozen
          ? 'rgba(125, 211, 252, 0.65)'
          : isLive
          ? 'rgba(244, 114, 182, 0.7)'
          : 'rgba(129, 140, 248, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, baseR * (1.25 + i * 0.25), baseR * (0.55 + i * 0.15), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Core Sphere
      ctx.fillStyle = isFrozen ? '#bae6fd' : '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Interactive Shards in Live Stage 2
      if (isLive && liveStage === 2) {
        for (let i = 0; i < 6; i++) {
          const ang = t * 1.4 + (i * Math.PI * 2) / 6;
          const sx = cx + Math.cos(ang) * 180;
          const sy = cy + Math.sin(ang) * 115;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(sx, sy, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // Blizzard / Snowstorm in Stage 3 & Frozen
      if (isFrozen || (isLive && liveStage === 3)) {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
        for (const f of snow) {
          f.x += f.vx * dt * (isLive ? 2.8 : 1.3);
          f.y += f.vy * dt * (isLive ? 2.5 : 1.1);
          if (f.x < -10) f.x = canvas.width + 10;
          if (f.y > canvas.height + 10) f.y = -10;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Supernova Flash at end of Stage 3
      if (isLive && liveSeconds >= 36) {
        const flashAlpha = Math.min(0.92, (liveSeconds - 35) * 0.22);
        ctx.fillStyle = `rgba(224, 242, 254, ${flashAlpha})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Click Bursts
      for (let i = burstsRef.current.length - 1; i >= 0; i--) {
        const b = burstsRef.current[i];
        b.r += 220 * dt;
        b.life -= dt * 1.8;
        if (b.life <= 0) {
          burstsRef.current.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = b.life;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [eventState.phase, liveSeconds]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    burstsRef.current.push({ x, y, r: 8, life: 1, color: '#7dd3fc' });
    playSynth(540 + (energyHits % 5) * 70, 0.1, 'sine', 0.07);
    if (eventState.phase === 'live') {
      setEnergyHits((h) => h + 1);
    }
  };

  const liveBannerText =
    liveSeconds < 14
      ? '⚡ PHASE 1: DIE RIFT-KUGEL ÜBERLÄDT SICH!'
      : liveSeconds < 28
      ? '🧊 PHASE 2: KLICKE AUF DIE ENERGIE-KUGELN & DEN KERN!'
      : '💥 PHASE 3: DIE EIS-SUPERNOVA BRICHT AUS!';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3.5 py-2 rounded-xl"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Zurück zur Startseite</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? 'Ton aus' : 'Ton an'}</span>
          </button>

          <Link
            href="/shop"
            className="px-3.5 py-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-xs font-bold text-sky-200 inline-flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span><span className="line-through opacity-75">Shop</span> prüfen</span>
          </Link>
        </div>
      </div>

      {/* Main Live Event Stage */}
      <div className="relative rounded-3xl overflow-hidden border border-sky-400/35 bg-[#070b18] shadow-2xl">
        <canvas
          ref={canvasRef}
          width={1280}
          height={640}
          onClick={handleCanvasClick}
          className="w-full aspect-[16/8] block cursor-crosshair"
        />

        {/* Overlay HUD */}
        <div className="absolute inset-x-0 top-0 p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pointer-events-none">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-sky-300/35 text-sky-200 text-[11px] font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Fortnite-Style Live-Event</span>
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-white mt-2 drop-shadow-lg">
              🌌 THE WINTER FRACTURE
            </h1>
          </div>

          {eventState.phase === 'live' && (
            <div className="bg-black/70 backdrop-blur-md border border-amber-400/40 rounded-2xl px-4 py-2.5 text-right">
              <div className="text-[11px] font-black uppercase text-amber-300">
                ⚡ LIVE IN ECHTZEIT · {EVENT_DURATION_SEC - liveSeconds}s
              </div>
              <div className="text-xs font-bold text-white">
                Energie-Klicks: {energyHits}
              </div>
            </div>
          )}
        </div>

        {/* Center/Bottom Stage Callouts */}
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          {eventState.phase === 'countdown' && (
            <>
              <div className="space-y-2">
                <div className="text-xs font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  <span>Event-Start in</span>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  {[
                    { label: 'Tage', val: countdown.days },
                    { label: 'Std', val: countdown.hours },
                    { label: 'Min', val: countdown.mins },
                    { label: 'Sek', val: countdown.secs },
                  ].map((b) => (
                    <div
                      key={b.label}
                      className="bg-black/70 border border-indigo-400/35 rounded-xl px-3.5 py-2 text-center min-w-[58px]"
                    >
                      <div className="text-xl sm:text-2xl font-black text-white font-mono">
                        {String(b.val).padStart(2, '0')}
                      </div>
                      <div className="text-[9px] uppercase font-bold text-indigo-300">
                        {b.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = startWinterEventLive();
                  setEventState(next);
                }}
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black font-black text-sm inline-flex items-center gap-2 shadow-xl cursor-pointer"
              >
                <Play className="w-4 h-4 fill-black" />
                <span>Live-Event jetzt starten!</span>
              </button>
            </>
          )}

          {eventState.phase === 'live' && (
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm sm:text-lg font-black text-sky-200 animate-pulse">
                {liveBannerText}
              </div>
              <div className="w-full sm:w-64 h-2.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-400 via-sky-300 to-white transition-all duration-500"
                  style={{ width: `${(liveSeconds / EVENT_DURATION_SEC) * 100}%` }}
                />
              </div>
            </div>
          )}

          {eventState.phase === 'frozen' && (
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-black text-sky-300 uppercase">
                  <Snowflake className="w-4 h-4" />
                  <span>DIE EISZEIT HAT BEGONNEN</span>
                </div>
                <p className="text-xs sm:text-sm text-sky-100">
                  Die komplette Website ist jetzt eingefroren und der <strong className="line-through opacity-80">Shop</strong> <strong>ist geschlossen (GRUND: EINGEFROHEN)</strong>! Coins sind solange pausiert – zur Wiedereröffnung gibt es Gedulds-Coins!
                </p>
              </div>

              {!eventState.rewardClaimed ? (
                <button
                  type="button"
                  onClick={() => {
                    const res = claimWinterEventReward();
                    if (res.claimedNow) {
                      setRewardMsg(`🎉 Live-Event-Belohnung erhalten: +${res.coins} 🪙 MichCoins!`);
                      setEventState(getWinterEventState());
                    }
                  }}
                  className="px-5 py-3 rounded-2xl bg-gradient-to-r from-sky-400 to-cyan-300 text-black font-black text-xs inline-flex items-center gap-2 shadow-xl cursor-pointer shrink-0"
                >
                  <Gift className="w-4 h-4" />
                  <span>+500 🪙 Event-Belohnung abholen</span>
                </button>
              ) : (
                <span className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs font-black shrink-0">
                  ✓ Event-Belohnung abgeholt
                </span>
              )}
            </div>
          )}

          {eventState.phase === 'thawed' && (
            <div className="w-full flex items-center justify-between gap-3">
              <div className="text-sm font-bold text-zinc-200">
                ☀️ Das Eis ist aufgetaut! Der Shop ist wieder normal geöffnet.
              </div>
              <button
                type="button"
                onClick={() => setEventState(startWinterEventLive())}
                className="px-5 py-2.5 rounded-xl bg-amber-400 text-black font-black text-xs cursor-pointer"
              >
                ↻ Event nochmal starten
              </button>
            </div>
          )}
        </div>
      </div>

      {rewardMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-sm font-bold">
          {rewardMsg}
        </div>
      )}

      {/* Event Regie / Admin Controls */}
      <div className="rounded-3xl bg-[#141422]/90 border border-white/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="text-xs font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            <span>Event-Regie &amp; Steuerung</span>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Aktueller Status: <strong className="text-white uppercase">{eventState.phase}</strong> — teste das Event jederzeit oder taue mich.io wieder auf.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEventState(startWinterEventLive())}
            className="px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Live-Show starten</span>
          </button>

          <button
            type="button"
            onClick={() => setEventState(freezePlatformAfterEvent())}
            className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Snowflake className="w-3.5 h-3.5" />
            <span>Sofort einfrieren</span>
          </button>

          <button
            type="button"
            onClick={() => setEventState(thawPlatformFromEvent())}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Auftauen (Shop öffnen)</span>
          </button>

          <button
            type="button"
            onClick={() => setEventState(resetWinterEventCountdown(60))}
            className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Countdown (+1 Std)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
