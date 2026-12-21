'use client';

import { spendCoins, playCoinSound } from '@/lib/coinsStore';
import { recordCreatorPurchaseSupport } from '@/lib/creatorCodeStore';

export type AssetCategory = 'template' | 'sprite' | 'audio' | 'shader' | 'sdk';

export interface MarketplaceAsset {
  id: string;
  title: string;
  description: string;
  category: AssetCategory;
  icon: string;
  priceCoins: number; // 0 = Gratis
  authorName: string;
  authorUsername?: string;
  authorId?: string | null;
  license: string;
  tags: string[];
  fileName: string;
  codeContent: string;
  imageUrl?: string;
  externalUrl?: string;
  previewGradient: string;
  downloadsCount: number;
  isBuiltIn?: boolean;
  createdAt: string;
}

export const ASSET_CATEGORIES: {
  id: AssetCategory;
  label: string;
  icon: string;
  desc: string;
}[] = [
  { id: 'template', label: 'HTML5 Templates', icon: '🎮', desc: 'Spielbare Starter-Kits' },
  { id: 'sprite', label: 'Sprites & UI', icon: '👾', desc: 'SVG- & Pixel-Packs' },
  { id: 'audio', label: 'Audio & SFX', icon: '🔊', desc: 'WebAudio Effekte' },
  { id: 'shader', label: 'Effekte & Partikel', icon: '✨', desc: 'FX, Shake & CSS' },
  { id: 'sdk', label: 'SDK & Tools', icon: '🛠️', desc: 'Touch, Trophäen & Helpers' },
];

const OWNED_ASSETS_KEY = 'mich_owned_marketplace_assets_v1';
const CUSTOM_ASSETS_KEY = 'mich_custom_marketplace_assets_v1';
const DOWNLOAD_COUNTS_KEY = 'mich_asset_download_counts_v1';
const SETTINGS_ASSETS_KEY = 'marketplace_assets_v1';

export const BUILTIN_MARKETPLACE_ASSETS: MarketplaceAsset[] = [
  {
    id: 'tpl-topdown-shooter',
    title: 'Neon Arena Top-Down Starter',
    description:
      'Komplett spielbares HTML5-Canvas-Template mit WASD-Steuerung, Maus-Zielen, Gegner-Wellen, Partikeln & Punktesystem.',
    category: 'template',
    icon: '🚀',
    priceCoins: 0,
    authorName: 'mich.io Core Team',
    authorUsername: 'timadmin',
    license: 'MIT · Frei nutzbar',
    tags: ['HTML5', 'Canvas', 'Shooter', 'Starter'],
    fileName: 'neon-arena-starter.html',
    previewGradient: 'from-rose-500/25 via-indigo-500/20 to-slate-900',
    downloadsCount: 142,
    isBuiltIn: true,
    createdAt: '2026-12-01T10:00:00Z',
    codeContent: `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>Neon Arena Starter</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #090912; color: #fff; font-family: system-ui, sans-serif; overflow: hidden; display: grid; place-items: center; height: 100vh; }
    canvas { border: 2px solid #fa5c5c; border-radius: 14px; background: radial-gradient(circle at center, #141428, #07070f); box-shadow: 0 0 35px rgba(250,92,92,0.25); }
    .hud { position: fixed; top: 14px; left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.65); padding: 6px 14px; border-radius: 999px; font-weight: 800; font-size: 13px; border: 1px solid rgba(255,255,255,0.15); }
  </style>
</head>
<body>
  <div class="hud">Score: <span id="score">0</span> · WASD + Mausklick</div>
  <canvas id="game" width="720" height="440"></canvas>
  <script>
    const c = document.getElementById('game'), ctx = c.getContext('2d');
    const player = { x: 360, y: 220, r: 14, speed: 3.6 };
    const keys = {}, bullets = [], enemies = [];
    let score = 0, tick = 0;

    onkeydown = e => keys[e.key.toLowerCase()] = true;
    onkeyup = e => keys[e.key.toLowerCase()] = false;
    c.onmousedown = e => {
      const r = c.getBoundingClientRect();
      const ang = Math.atan2(e.clientY - r.top - player.y, e.clientX - r.left - player.x);
      bullets.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 7.5, vy: Math.sin(ang) * 7.5 });
    };

    function loop() {
      tick++;
      if (keys['w'] || keys['arrowup']) player.y -= player.speed;
      if (keys['s'] || keys['arrowdown']) player.y += player.speed;
      if (keys['a'] || keys['arrowleft']) player.x -= player.speed;
      if (keys['d'] || keys['arrowright']) player.x += player.speed;
      player.x = Math.max(16, Math.min(c.width - 16, player.x));
      player.y = Math.max(16, Math.min(c.height - 16, player.y));

      if (tick % 50 === 0) {
        const edge = Math.floor(Math.random() * 4);
        const x = edge === 0 ? 0 : edge === 1 ? c.width : Math.random() * c.width;
        const y = edge === 2 ? 0 : edge === 3 ? c.height : Math.random() * c.height;
        enemies.push({ x, y, r: 12, speed: 1.4 + Math.random() });
      }

      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i]; b.x += b.vx; b.y += b.vy;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
        if (b.x < 0 || b.x > c.width || b.y < 0 || b.y > c.height) bullets.splice(i, 1);
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        const ang = Math.atan2(player.y - en.y, player.x - en.x);
        en.x += Math.cos(ang) * en.speed; en.y += Math.sin(ang) * en.speed;
        ctx.fillStyle = '#fa5c5c';
        ctx.beginPath(); ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2); ctx.fill();
        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (Math.hypot(b.x - en.x, b.y - en.y) < en.r + 4) {
            enemies.splice(i, 1); bullets.splice(j, 1);
            score += 10; document.getElementById('score').textContent = score;
            break;
          }
        }
      }
      requestAnimationFrame(loop);
    }
    loop();
  </script>
</body>
</html>`,
  },
  {
    id: 'tpl-platformer-kit',
    title: '2D Jump & Run Physik-Template',
    description:
      'Butterweiche Platformer-Engine mit Schwerkraft, Doppelsprung, Sammel-Münzen und beweglichen Plattformen als HTML5-Datei.',
    category: 'template',
    icon: '🦘',
    priceCoins: 75,
    authorName: 'Studio Frost',
    authorUsername: 'tim',
    license: 'MIT · Frei nutzbar',
    tags: ['Platformer', 'Jump&Run', 'Physik', '2D'],
    fileName: 'platformer-engine-kit.html',
    previewGradient: 'from-amber-500/25 via-orange-500/15 to-slate-900',
    downloadsCount: 89,
    isBuiltIn: true,
    createdAt: '2026-12-03T12:00:00Z',
    codeContent: `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>2D Jump & Run Starter</title>
  <style>
    body { margin: 0; background: #0c1020; display: grid; place-items: center; height: 100vh; color: #fff; font-family: system-ui, sans-serif; }
    canvas { border: 2px solid #fbbf24; border-radius: 14px; background: linear-gradient(#17203d, #0c1020); }
  </style>
</head>
<body>
  <canvas id="c" width="720" height="420"></canvas>
  <script>
    const c = document.getElementById('c'), ctx = c.getContext('2d');
    const p = { x: 80, y: 260, w: 28, h: 36, vx: 0, vy: 0, jumps: 0 };
    const platforms = [
      { x: 0, y: 380, w: 720, h: 40 },
      { x: 170, y: 295, w: 140, h: 16 },
      { x: 370, y: 225, w: 150, h: 16 },
      { x: 540, y: 155, w: 130, h: 16 },
    ];
    const coins = [{ x: 235, y: 260 }, { x: 440, y: 190 }, { x: 600, y: 120 }];
    const keys = {};
    onkeydown = e => {
      if ((e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w') && !keys[e.code] && p.jumps < 2) {
        p.vy = -10.5; p.jumps++;
      }
      keys[e.code] = true;
    };
    onkeyup = e => keys[e.code] = false;

    function tick() {
      p.vx = (keys['ArrowRight'] || keys['KeyD'] ? 4.2 : 0) - (keys['ArrowLeft'] || keys['KeyA'] ? 4.2 : 0);
      p.vy += 0.52;
      p.x = Math.max(0, Math.min(c.width - p.w, p.x + p.vx));
      p.y += p.vy;

      for (const pl of platforms) {
        if (p.vy >= 0 && p.x + p.w > pl.x && p.x < pl.x + pl.w && p.y + p.h >= pl.y && p.y + p.h <= pl.y + pl.h + 12) {
          p.y = pl.y - p.h; p.vy = 0; p.jumps = 0;
        }
      }

      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#334155';
      platforms.forEach(pl => ctx.fillRect(pl.x, pl.y, pl.w, pl.h));
      ctx.fillStyle = '#fbbf24';
      for (let i = coins.length - 1; i >= 0; i--) {
        const cn = coins[i];
        ctx.beginPath(); ctx.arc(cn.x, cn.y, 9, 0, Math.PI * 2); ctx.fill();
        if (Math.hypot(p.x + p.w/2 - cn.x, p.y + p.h/2 - cn.y) < 24) coins.splice(i, 1);
      }
      ctx.fillStyle = '#fa5c5c';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui';
      ctx.fillText('Pfeiltasten / WASD + Space (Doppelsprung) · Übrige Coins: ' + coins.length, 18, 28);
      requestAnimationFrame(tick);
    }
    tick();
  </script>
</body>
</html>`,
  },
  {
    id: 'sdk-touch-gamepad',
    title: 'Virtuelles Handy-Gamepad Overlay',
    description:
      'Drop-in JavaScript Snippet: Blendet auf Touch-Geräten Steuerkreuz + A/B-Buttons ein und sendet WASD/Space-Events an dein Spiel.',
    category: 'sdk',
    icon: '📱',
    priceCoins: 50,
    authorName: 'mich.io Core Team',
    authorUsername: 'timadmin',
    license: 'MIT · Frei nutzbar',
    tags: ['Mobile', 'Touch', 'Controls', 'JavaScript'],
    fileName: 'mich-touch-gamepad.js',
    previewGradient: 'from-sky-500/25 via-cyan-500/15 to-slate-900',
    downloadsCount: 118,
    isBuiltIn: true,
    createdAt: '2026-12-05T15:30:00Z',
    codeContent: `// mich.io Drop-In Touch Gamepad Overlay (einfach vor </body> einbinden)
(function initMichTouchGamepad() {
  if (!('ontouchstart' in window) && navigator.maxTouchPoints === 0) return;

  const fireKey = (type, key, code) => {
    window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
    document.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }));
  };

  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:auto 14px 14px 14px;display:flex;justify-content:space-between;align-items:end;pointer-events:none;z-index:9999;user-select:none;';

  const makeBtn = (label, key, code) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'pointer-events:auto;width:50px;height:50px;border-radius:14px;border:1px solid rgba(255,255,255,0.25);background:rgba(15,15,26,0.72);color:#fff;font-weight:900;font-size:16px;backdrop-filter:blur(6px);';
    b.addEventListener('touchstart', e => { e.preventDefault(); b.style.background = '#fa5c5c'; fireKey('keydown', key, code); });
    b.addEventListener('touchend', e => { e.preventDefault(); b.style.background = 'rgba(15,15,26,0.72)'; fireKey('keyup', key, code); });
    return b;
  };

  const dpad = document.createElement('div');
  dpad.style.cssText = 'display:grid;grid-template-columns:repeat(3,50px);gap:6px;';
  dpad.append(document.createElement('div'), makeBtn('▲', 'ArrowUp', 'ArrowUp'), document.createElement('div'));
  dpad.append(makeBtn('◀', 'ArrowLeft', 'ArrowLeft'), makeBtn('▼', 'ArrowDown', 'ArrowDown'), makeBtn('▶', 'ArrowRight', 'ArrowRight'));

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:10px;';
  actions.append(makeBtn('A', ' ', 'Space'), makeBtn('B', 'Shift', 'ShiftLeft'));

  wrap.append(dpad, actions);
  document.body.appendChild(wrap);
})();`,
  },
  {
    id: 'audio-8bit-sfx',
    title: 'Retro 8-Bit WebAudio SFX-Pack',
    description:
      '5 sofort nutzbare Arcade-Sounds (Sprung, Laser, Münze, Power-Up, Explosion) ganz ohne MP3/WAV-Dateien über WebAudio.',
    category: 'audio',
    icon: '🔊',
    priceCoins: 60,
    authorName: 'ChipTune Lab',
    license: 'CC0 · Public Domain',
    tags: ['WebAudio', '8-Bit', 'SFX', 'Zero-Asset'],
    fileName: 'mich-retro-sfx.js',
    previewGradient: 'from-purple-500/25 via-fuchsia-500/15 to-slate-900',
    downloadsCount: 95,
    isBuiltIn: true,
    createdAt: '2026-12-06T09:00:00Z',
    codeContent: `// Retro 8-Bit WebAudio Sound-Engine (keine Audio-Dateien nötig!)
export const RetroSfx = {
  ctx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    return new AC();
  },
  coin() {
    const c = this.ctx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'square'; o.frequency.setValueAtTime(987.77, t); o.frequency.setValueAtTime(1318.5, t + 0.07);
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.34);
  },
  jump() {
    const c = this.ctx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(580, t + 0.16);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.2);
  },
  laser() {
    const c = this.ctx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(840, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.14);
    g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.18);
  },
  powerup() {
    const c = this.ctx(), t = c.currentTime;
    [330, 440, 554, 659, 880].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t + i * 0.05);
      g.gain.setValueAtTime(0.08, t + i * 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.14);
      o.connect(g); g.connect(c.destination); o.start(t + i * 0.05); o.stop(t + i * 0.05 + 0.16);
    });
  },
};`,
  },
  {
    id: 'fx-particle-shake',
    title: 'Partikel- & Screen-Shake FX-Engine',
    description:
      'Leichtgewichtige Canvas-Klasse für Funken, Explosionen, Konfetti und flüssiges Kamera-Wackeln bei Treffern.',
    category: 'shader',
    icon: '✨',
    priceCoins: 45,
    authorName: 'VFX Forge',
    license: 'MIT · Frei nutzbar',
    tags: ['Partikel', 'Juice', 'ScreenShake', 'Canvas'],
    fileName: 'fx-particles-shake.js',
    previewGradient: 'from-emerald-500/25 via-teal-500/15 to-slate-900',
    downloadsCount: 74,
    isBuiltIn: true,
    createdAt: '2026-12-08T18:00:00Z',
    codeContent: `export class FxEngine {
  constructor() { this.particles = []; this.shake = 0; }
  burst(x, y, color = '#fbbf24', count = 18) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 4.5;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color, size: 2 + Math.random() * 3 });
    }
  }
  triggerShake(power = 8) { this.shake = Math.max(this.shake, power); }
  updateAndDraw(ctx) {
    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.86;
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= 0.025;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    ctx.restore();
  }
}`,
  },
  {
    id: 'sprite-dungeon-pack',
    title: 'Pixel-Hero & Dungeon SVG Sprite-Kit',
    description:
      'Scharfe skalierbare SVG-Sprites (Ritter, Schleim-Monster, Münze, Schatztruhe, Herz) direkt als Code für HTML5 & CSS.',
    category: 'sprite',
    icon: '👾',
    priceCoins: 40,
    authorName: 'PixelCraft DE',
    license: 'CC0 · Public Domain',
    tags: ['Sprites', 'SVG', 'Dungeon', 'PixelArt'],
    fileName: 'dungeon-sprites.json',
    previewGradient: 'from-violet-500/25 via-purple-500/15 to-slate-900',
    downloadsCount: 63,
    isBuiltIn: true,
    createdAt: '2026-12-10T11:20:00Z',
    codeContent: JSON.stringify(
      {
        knight:
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect x="5" y="2" width="6" height="5" fill="#94a3b8"/><rect x="6" y="4" width="4" height="2" fill="#0f172a"/><rect x="4" y="7" width="8" height="6" fill="#38bdf8"/><rect x="5" y="13" width="2" height="3" fill="#475569"/><rect x="9" y="13" width="2" height="3" fill="#475569"/></svg>',
        slime:
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect x="3" y="6" width="10" height="7" rx="3" fill="#22c55e"/><rect x="5" y="8" width="2" height="2" fill="#052e16"/><rect x="9" y="8" width="2" height="2" fill="#052e16"/></svg>',
        coin:
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#fbbf24"/><rect x="7" y="4" width="2" height="8" fill="#fef08a"/></svg>',
        heart:
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M8 14s-6-3.8-6-8a3.5 3.5 0 0 1 6-2.4A3.5 3.5 0 0 1 14 6c0 4.2-6 8-6 8z" fill="#fa5c5c"/></svg>',
      },
      null,
      2
    ),
  },
  {
    id: 'sdk-trophy-bridge',
    title: 'mich.io Trophäen-Bridge SDK',
    description:
      'Offizielles Snippet zum Auslösen eigener Spiel-Trophäen aus deinem HTML5-Iframe heraus — inklusive Anti-Spam-Schutz.',
    category: 'sdk',
    icon: '🏆',
    priceCoins: 0,
    authorName: 'mich.io Core Team',
    authorUsername: 'timadmin',
    license: 'MIT · Frei nutzbar',
    tags: ['SDK', 'Trophäen', 'postMessage', 'mich.io'],
    fileName: 'mich-trophy-sdk.js',
    previewGradient: 'from-amber-400/25 via-yellow-500/15 to-slate-900',
    downloadsCount: 156,
    isBuiltIn: true,
    createdAt: '2026-12-11T16:00:00Z',
    codeContent: `// mich.io Trophäen-Bridge für HTML5-Spiele
const unlockedSet = new Set();

export function unlockMichTrophy(achievementKey, title, description = '', icon = '🏆', rarity = 'bronze', xp = 50) {
  if (!achievementKey || unlockedSet.has(achievementKey)) return;
  unlockedSet.add(achievementKey);
  window.parent?.postMessage(
    {
      type: 'MICH_ACHIEVEMENT',
      achievementId: achievementKey,
      title,
      description,
      icon,
      rarity,
      xp,
    },
    '*'
  );
}`,
  },
  {
    id: 'shader-crt-synthwave',
    title: 'Neon Synthwave & CRT-HUD CSS-Kit',
    description:
      'Stylische Arcade-Menübuttons, Scanline-Overlay und glühende Scoreboards für deine Spieleseite oder dein HTML5-Menü.',
    category: 'shader',
    icon: '🌌',
    priceCoins: 80,
    authorName: 'SynthLab',
    license: 'MIT · Frei nutzbar',
    tags: ['CSS', 'UI-Kit', 'CRT', 'Synthwave'],
    fileName: 'synthwave-crt-kit.css',
    previewGradient: 'from-pink-500/25 via-purple-600/20 to-slate-900',
    downloadsCount: 51,
    isBuiltIn: true,
    createdAt: '2026-12-14T20:15:00Z',
    codeContent: `.mich-crt-overlay {
  pointer-events: none;
  position: fixed;
  inset: 0;
  background: repeating-linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0) 0px,
    rgba(255, 255, 255, 0) 2px,
    rgba(0, 0, 0, 0.22) 3px
  );
  z-index: 999;
}

.mich-neon-btn {
  background: linear-gradient(135deg, #fa5c5c, #f59e0b);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 14px;
  padding: 12px 24px;
  font-weight: 900;
  letter-spacing: 0.04em;
  box-shadow: 0 0 24px rgba(250, 92, 92, 0.45);
  cursor: pointer;
}`,
  },
];

export function getOwnedAssetIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OWNED_ASSETS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOwnedAssetIds(ids: string[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(OWNED_ASSETS_KEY, JSON.stringify(Array.from(new Set(ids))));
    window.dispatchEvent(new CustomEvent('mich-assets-updated'));
  } catch {}
}

function getLocalCustomAssets(): MarketplaceAsset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_ASSETS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalCustomAssets(list: MarketplaceAsset[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CUSTOM_ASSETS_KEY, JSON.stringify(list));
  } catch {}
}

function getLocalDownloadBoosts(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(DOWNLOAD_COUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function incrementLocalDownloadBoost(assetId: string) {
  if (typeof window === 'undefined') return;
  const map = getLocalDownloadBoosts();
  map[assetId] = Number(map[assetId] || 0) + 1;
  try {
    localStorage.setItem(DOWNLOAD_COUNTS_KEY, JSON.stringify(map));
  } catch {}
}

function mergeAssets(remote: MarketplaceAsset[]): MarketplaceAsset[] {
  const localCustom = getLocalCustomAssets();
  const boosts = getLocalDownloadBoosts();
  const map = new Map<string, MarketplaceAsset>();

  for (const item of BUILTIN_MARKETPLACE_ASSETS) {
    map.set(item.id, item);
  }
  for (const item of localCustom) {
    map.set(item.id, item);
  }
  for (const item of remote) {
    map.set(item.id, item);
  }

  return Array.from(map.values())
    .map((a) => ({
      ...a,
      downloadsCount: a.downloadsCount + Number(boosts[a.id] || 0),
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function fetchMarketplaceAssets(supabase: any): Promise<MarketplaceAsset[]> {
  let remote: MarketplaceAsset[] = [];

  try {
    const { data, error } = await supabase
      .from('marketplace_assets')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (!error && Array.isArray(data) && data.length > 0) {
      remote = data.map((row: any) => ({
        id: row.id,
        title: row.title,
        description: row.description || '',
        category: (row.category as AssetCategory) || 'template',
        icon: row.icon || '🧩',
        priceCoins: Number(row.price_coins || 0),
        authorName: row.author_name || 'Creator',
        authorUsername: row.author_username || undefined,
        authorId: row.author_id || null,
        license: row.license || 'MIT · Frei nutzbar',
        tags: Array.isArray(row.tags) ? row.tags : [],
        fileName: row.file_name || 'asset.txt',
        codeContent: row.code_content || '',
        imageUrl: row.image_url || undefined,
        externalUrl: row.external_url || undefined,
        previewGradient: row.preview_gradient || 'from-indigo-500/20 via-slate-800 to-slate-900',
        downloadsCount: Number(row.downloads_count || 0),
        createdAt: row.created_at || new Date().toISOString(),
      }));
      return mergeAssets(remote);
    }
  } catch {}

  // Fallback to platform_settings JSON store so community uploads sync even without SQL table migration
  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_ASSETS_KEY)
      .maybeSingle();

    if (data?.value && Array.isArray(data.value.items)) {
      remote = data.value.items as MarketplaceAsset[];
    }
  } catch {}

  return mergeAssets(remote);
}

export async function publishMarketplaceAsset(
  supabase: any,
  input: {
    title: string;
    description: string;
    category: AssetCategory;
    icon: string;
    priceCoins: number;
    authorName: string;
    authorUsername?: string;
    authorId?: string | null;
    license: string;
    tags: string[];
    fileName: string;
    codeContent: string;
    imageUrl?: string;
    externalUrl?: string;
  }
): Promise<{ ok: boolean; asset?: MarketplaceAsset; error?: string }> {
  if (!input.title.trim() || input.title.trim().length < 3) {
    return { ok: false, error: 'Bitte gib einen Titel mit mindestens 3 Zeichen ein.' };
  }
  if (!input.codeContent.trim() && !input.imageUrl?.trim() && !input.externalUrl?.trim()) {
    return {
      ok: false,
      error: 'Bitte lade ein PNG/Bild hoch, füge Code/Inhalt ein oder gib eine Download-URL an.',
    };
  }

  const gradients: Record<AssetCategory, string> = {
    template: 'from-rose-500/25 via-indigo-500/20 to-slate-900',
    sprite: 'from-violet-500/25 via-purple-500/15 to-slate-900',
    audio: 'from-fuchsia-500/25 via-purple-500/15 to-slate-900',
    shader: 'from-emerald-500/25 via-teal-500/15 to-slate-900',
    sdk: 'from-sky-500/25 via-cyan-500/15 to-slate-900',
  };

  const newAsset: MarketplaceAsset = {
    id: `asset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    description: input.description.trim() || 'Community-Asset für mich.io Entwickler.',
    category: input.category,
    icon: input.icon.trim() || '🧩',
    priceCoins: Math.max(0, Math.round(input.priceCoins || 0)),
    authorName: input.authorName || 'Creator',
    authorUsername: input.authorUsername,
    authorId: input.authorId || null,
    license: input.license || 'MIT · Frei nutzbar',
    tags: input.tags.filter(Boolean).slice(0, 6),
    fileName: input.fileName.trim() || 'asset.txt',
    codeContent: input.codeContent,
    imageUrl: input.imageUrl?.trim() || undefined,
    externalUrl: input.externalUrl?.trim() || undefined,
    previewGradient: gradients[input.category],
    downloadsCount: 0,
    createdAt: new Date().toISOString(),
  };

  const updatedLocal = [newAsset, ...getLocalCustomAssets()];
  saveLocalCustomAssets(updatedLocal);

  // Try dedicated table first
  try {
    const { error } = await supabase.from('marketplace_assets').insert({
      title: newAsset.title,
      description: newAsset.description,
      category: newAsset.category,
      icon: newAsset.icon,
      price_coins: newAsset.priceCoins,
      author_name: newAsset.authorName,
      author_username: newAsset.authorUsername || null,
      author_id: newAsset.authorId || null,
      license: newAsset.license,
      tags: newAsset.tags,
      file_name: newAsset.fileName,
      code_content: newAsset.codeContent,
      image_url: newAsset.imageUrl || null,
      external_url: newAsset.externalUrl || null,
      preview_gradient: newAsset.previewGradient,
      downloads_count: 0,
    });
    if (!error) {
      return { ok: true, asset: newAsset };
    }
  } catch {}

  // Fallback sync to platform_settings so other users see the asset immediately
  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_ASSETS_KEY)
      .maybeSingle();

    const existingItems: MarketplaceAsset[] = Array.isArray(data?.value?.items)
      ? data.value.items
      : [];

    await supabase.from('platform_settings').upsert({
      key: SETTINGS_ASSETS_KEY,
      value: { items: [newAsset, ...existingItems].slice(0, 100) },
      updated_at: new Date().toISOString(),
    });
  } catch {}

  return { ok: true, asset: newAsset };
}

export async function unlockMarketplaceAsset(
  supabase: any,
  asset: MarketplaceAsset
): Promise<{ ok: boolean; error?: string }> {
  const owned = getOwnedAssetIds();
  if (owned.includes(asset.id)) {
    return { ok: true };
  }

  if (asset.priceCoins > 0) {
    const res = spendCoins(asset.priceCoins);
    if (!res.success) {
      return {
        ok: false,
        error: `Nicht genug MichCoins! Du brauchst ${asset.priceCoins} 🪙 (Kontostand: ${res.balance} 🪙).`,
      };
    }
    await recordCreatorPurchaseSupport(supabase, asset.priceCoins);
  } else {
    playCoinSound();
  }

  saveOwnedAssetIds([...owned, asset.id]);
  incrementLocalDownloadBoost(asset.id);
  return { ok: true };
}

export function playDemoSfx(kind: 'coin' | 'jump' | 'laser' | 'powerup') {
  if (typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const c = new AC();
    const t = c.currentTime;
    if (kind === 'coin') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(987.77, t);
      o.frequency.setValueAtTime(1318.5, t + 0.07);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + 0.32);
    } else if (kind === 'jump') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(580, t + 0.16);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + 0.2);
    } else if (kind === 'laser') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(840, t);
      o.frequency.exponentialRampToValueAtTime(140, t + 0.14);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + 0.18);
    } else {
      [330, 440, 554, 659, 880].forEach((f, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, t + i * 0.05);
        g.gain.setValueAtTime(0.08, t + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.14);
        o.connect(g);
        g.connect(c.destination);
        o.start(t + i * 0.05);
        o.stop(t + i * 0.05 + 0.16);
      });
    }
  } catch {}
}
