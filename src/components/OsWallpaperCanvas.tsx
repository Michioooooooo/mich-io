'use client';

import { useEffect, useRef } from 'react';

export type OsWallpaperId = 'cyber' | 'matrix' | 'fireworks' | 'nullpunkt' | 'aurora';

export const OS_WALLPAPERS: { id: OsWallpaperId; name: string; emoji: string; desc: string }[] = [
  { id: 'cyber', name: 'Cyber Neon Grid', emoji: '🌌', desc: 'Perspektiv-Grid & leuchtende Sterne' },
  { id: 'matrix', name: 'Matrix Code Rain', emoji: '🟩', desc: 'Echter grüner Hacker-Zeichenregen' },
  { id: 'fireworks', name: 'Silvester 2027 Sky', emoji: '🎆', desc: 'Live-Feuerwerk über deinem Desktop' },
  { id: 'nullpunkt', name: 'Nullpunkt Vortex', emoji: '◉', desc: 'Kosmische Violett-Cyan Energie-Ringe' },
  { id: 'aurora', name: 'Deep Ocean Aurora', emoji: '🌊', desc: 'Sanfte fließende Nordlichter' },
];

interface OsWallpaperCanvasProps {
  wallpaper: OsWallpaperId;
  accentColor: string;
}

export default function OsWallpaperCanvas({ wallpaper, accentColor }: OsWallpaperCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    // State per wallpaper mode
    const stars = Array.from({ length: 110 }, () => ({
      x: Math.random() * 2000,
      y: Math.random() * 1200,
      r: 0.7 + Math.random() * 2,
      s: 0.15 + Math.random() * 0.6,
      p: Math.random() * Math.PI * 2,
    }));

    const cols = Math.ceil(w / 18);
    const drops = Array.from({ length: Math.max(80, cols) }, () => Math.random() * -60);
    const matrixChars = '01MICHIOXYZ◈✦λ⌘$#@789';

    const fwParticles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      color: string;
      r: number;
    }[] = [];
    const fwColors = ['#fde047', '#e879f9', '#38bdf8', '#4ade80', '#fb7185', '#ffffff'];

    let frame = 0;

    const render = (ts: number) => {
      frame++;

      if (wallpaper === 'matrix') {
        ctx.fillStyle = 'rgba(3, 9, 6, 0.16)';
        ctx.fillRect(0, 0, w, h);
        ctx.font = 'bold 14px ui-monospace, monospace';
        const colCount = Math.ceil(w / 18);
        for (let i = 0; i < colCount; i++) {
          const d = drops[i] ?? 0;
          const ch = matrixChars[Math.floor(Math.random() * matrixChars.length)];
          ctx.fillStyle = Math.random() > 0.92 ? '#dcfce7' : '#22c55e';
          ctx.fillText(ch, i * 18, d * 18);
          if (d * 18 > h && Math.random() > 0.975) {
            drops[i] = 0;
          } else {
            drops[i] = d + 0.65;
          }
        }
      } else if (wallpaper === 'fireworks') {
        ctx.fillStyle = 'rgba(7, 5, 18, 0.2)';
        ctx.fillRect(0, 0, w, h);
        if (frame % 38 === 0) {
          const cx = w * (0.15 + Math.random() * 0.7);
          const cy = h * (0.12 + Math.random() * 0.45);
          const color = fwColors[Math.floor(Math.random() * fwColors.length)];
          for (let i = 0; i < 34; i++) {
            const a = (i / 34) * Math.PI * 2 + Math.random() * 0.15;
            const sp = 1.4 + Math.random() * 3.8;
            fwParticles.push({
              x: cx,
              y: cy,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              life: 1,
              color: i % 4 === 0 ? '#fff' : color,
              r: 1.8 + Math.random() * 2,
            });
          }
        }
        for (let i = fwParticles.length - 1; i >= 0; i--) {
          const p = fwParticles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.045;
          p.life -= 0.014;
          if (p.life <= 0) {
            fwParticles.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (wallpaper === 'nullpunkt') {
        const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
        bg.addColorStop(0, '#2e1065');
        bg.addColorStop(0.45, '#0c1538');
        bg.addColorStop(1, '#04060f');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        const t = ts * 0.001;
        for (let r = 0; r < 6; r++) {
          const rad = ((t * 55 + r * 95) % 560) + 30;
          const alpha = Math.max(0, 1 - rad / 590) * 0.4;
          ctx.strokeStyle = r % 2 === 0 ? `rgba(103,232,249,${alpha})` : `rgba(192,132,252,${alpha})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, rad, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Glowing Zero Point Core
        const core = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, 95);
        core.addColorStop(0, 'rgba(255,255,255,0.65)');
        core.addColorStop(0.35, 'rgba(56,189,248,0.35)');
        core.addColorStop(1, 'transparent');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 95, 0, Math.PI * 2);
        ctx.fill();
      } else if (wallpaper === 'aurora') {
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#040c18');
        bg.addColorStop(1, '#071a2b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        const t = ts * 0.0006;
        for (let band = 0; band < 3; band++) {
          ctx.beginPath();
          ctx.moveTo(0, h * 0.5);
          for (let x = 0; x <= w; x += 28) {
            const y =
              h * (0.28 + band * 0.14) +
              Math.sin(x * 0.004 + t * (1.2 + band * 0.4) + band) * 55 +
              Math.cos(x * 0.008 - t) * 24;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(w, h);
          ctx.lineTo(0, h);
          ctx.closePath();
          const ag = ctx.createLinearGradient(0, h * 0.15, 0, h * 0.85);
          if (band === 0) {
            ag.addColorStop(0, 'rgba(52,211,153,0.18)');
            ag.addColorStop(1, 'rgba(52,211,153,0)');
          } else if (band === 1) {
            ag.addColorStop(0, 'rgba(56,189,248,0.16)');
            ag.addColorStop(1, 'rgba(56,189,248,0)');
          } else {
            ag.addColorStop(0, 'rgba(168,85,247,0.12)');
            ag.addColorStop(1, 'rgba(168,85,247,0)');
          }
          ctx.fillStyle = ag;
          ctx.fill();
        }
      } else {
        // Default: Cyber Neon Grid
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#050914');
        bg.addColorStop(0.55, '#0b1529');
        bg.addColorStop(1, '#120c24');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Stars
        for (const s of stars) {
          const sx = s.x % w;
          const sy = (s.y % (h * 0.65));
          const a = 0.3 + 0.65 * Math.sin(ts * 0.002 + s.p);
          ctx.globalAlpha = a;
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Perspective Neon Grid on bottom half
        const horizon = h * 0.62;
        ctx.strokeStyle = `${accentColor}44`;
        ctx.lineWidth = 1;
        const speedOffset = ((ts * 0.04) % 40) / 40;
        for (let i = 0; i < 14; i++) {
          const t = (i + speedOffset) / 14;
          const y = horizon + Math.pow(t, 2.2) * (h - horizon);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        for (let i = -10; i <= 10; i++) {
          ctx.beginPath();
          ctx.moveTo(w / 2 + i * 36, horizon);
          ctx.lineTo(w / 2 + i * 240, h);
          ctx.stroke();
        }

        // Horizon Glow
        const hg = ctx.createRadialGradient(w / 2, horizon, 10, w / 2, horizon, w * 0.45);
        hg.addColorStop(0, `${accentColor}38`);
        hg.addColorStop(1, 'transparent');
        ctx.fillStyle = hg;
        ctx.fillRect(0, horizon - 180, w, 360);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [wallpaper, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 w-full h-full z-0"
    />
  );
}
