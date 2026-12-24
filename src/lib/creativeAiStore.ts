'use client';

import { getPremiumStatus } from '@/lib/premiumStore';

const AI_CODES_USED_KEY = 'mich_creative_ai_codes_used_v1';
const AI_HISTORY_KEY = 'mich_creative_ai_history_v1';

export type AiRankTier = 'free' | 'pro' | 'vip';

export interface AiQuotaInfo {
  tier: AiRankTier;
  tierLabel: string;
  used: number;
  limit: number | null; // null = unlimited (VIP)
  remaining: number | null;
  canGenerate: boolean;
}

export type AiGameTemplate =
  | 'shooter'
  | 'platformer'
  | 'snake'
  | 'clicker'
  | 'breakout'
  | 'flappy'
  | 'racer'
  | 'memory';

export interface AiRemixFlags {
  moreEnemies?: boolean;
  doublePoints?: boolean;
  nightMode?: boolean;
  particles?: boolean;
  touchControls?: boolean;
}

export interface GeneratedAiGame {
  id: string;
  title: string;
  prompt: string;
  templateType: AiGameTemplate;
  accentColor: string;
  speedMultiplier: number;
  remixFlags?: AiRemixFlags;
  htmlCode: string;
  createdAt: string;
}

export function getCreativeAiQuota(): AiQuotaInfo {
  const status = getPremiumStatus();
  let tier: AiRankTier = 'free';
  let tierLabel = 'Ohne Rang (Free)';
  let limit: number | null = 500;

  if (status.tier === 'studio-vip') {
    tier = 'vip';
    tierLabel = 'TEAM VIP (Unendlich)';
    limit = null;
  } else if (status.isPremium) {
    tier = 'pro';
    tierLabel = 'mich.io PRO';
    limit = 3000;
  }

  let used = 0;
  if (typeof window !== 'undefined') {
    try {
      used = Math.max(0, Number(localStorage.getItem(AI_CODES_USED_KEY) || 0));
    } catch {}
  }

  const remaining = limit === null ? null : Math.max(0, limit - used);
  const canGenerate = limit === null ? true : used < limit;

  return { tier, tierLabel, used, limit, remaining, canGenerate };
}

function incrementCreativeAiUsage(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const cur = Math.max(0, Number(localStorage.getItem(AI_CODES_USED_KEY) || 0));
    const next = cur + 1;
    localStorage.setItem(AI_CODES_USED_KEY, String(next));
    window.dispatchEvent(new CustomEvent('mich-ai-quota-updated'));
    return next;
  } catch {
    return 0;
  }
}

export function getCreativeAiHistory(): GeneratedAiGame[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(AI_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCreativeAiHistory(item: GeneratedAiGame) {
  if (typeof window === 'undefined') return;
  try {
    const existing = getCreativeAiHistory();
    const next = [item, ...existing.filter((x) => x.id !== item.id)].slice(0, 12);
    localStorage.setItem(AI_HISTORY_KEY, JSON.stringify(next));
  } catch {}
}

function detectColorFromPrompt(prompt: string, fallback = '#fa5c5c'): string {
  const p = prompt.toLowerCase();
  if (p.includes('cyan') || p.includes('eis') || p.includes('ice') || p.includes('blau') || p.includes('blue'))
    return '#38bdf8';
  if (p.includes('grün') || p.includes('green') || p.includes('matrix') || p.includes('gift'))
    return '#34d399';
  if (p.includes('lila') || p.includes('purple') || p.includes('violett') || p.includes('cyber'))
    return '#c084fc';
  if (p.includes('gold') || p.includes('gelb') || p.includes('yellow') || p.includes('sonne'))
    return '#fbbf24';
  if (p.includes('pink') || p.includes('magenta') || p.includes('rosa'))
    return '#f472b6';
  return fallback;
}

function detectTemplateFromPrompt(
  prompt: string,
  preferred?: 'auto' | AiGameTemplate
): AiGameTemplate {
  if (preferred && preferred !== 'auto') return preferred;
  const p = prompt.toLowerCase();
  if (p.includes('breakout') || p.includes('brick') || p.includes('block') || p.includes('ball')) return 'breakout';
  if (p.includes('flappy') || p.includes('bird') || p.includes('vogel') || p.includes('flieg')) return 'flappy';
  if (p.includes('race') || p.includes('auto') || p.includes('car') || p.includes('drift') || p.includes('renn')) return 'racer';
  if (p.includes('memory') || p.includes('quiz') || p.includes('karten') || p.includes('paare')) return 'memory';
  if (p.includes('snake') || p.includes('schlange') || p.includes('arena')) return 'snake';
  if (p.includes('click') || p.includes('tycoon') || p.includes('idle') || p.includes('klick') || p.includes('miner'))
    return 'clicker';
  if (p.includes('jump') || p.includes('run') || p.includes('platform') || p.includes('spring') || p.includes('parkour'))
    return 'platformer';
  return 'shooter';
}

function buildHtmlGameCode(opts: {
  title: string;
  templateType: AiGameTemplate;
  accentColor: string;
  speedMultiplier: number;
}): string {
  const { title, templateType, accentColor, speedMultiplier } = opts;
  const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;');

  if (templateType === 'breakout') {
    return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>${safeTitle}</title>
<style>
  body{margin:0;background:#080812;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}
  .hud{display:flex;gap:20px;margin-bottom:10px;font-weight:800;font-size:14px}
  canvas{background:#0e0e1e;border:2px solid ${accentColor};border-radius:14px;box-shadow:0 0 30px ${accentColor}33}
</style>
</head>
<body>
  <div class="hud"><span>🧱 ${safeTitle}</span><span id="sc">Score: 0</span><span>Maus / Pfeiltasten · Leertaste = Neustart</span></div>
  <canvas id="c" width="560" height="400"></canvas>
<script>
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  let px=230,pw=100,bx=280,by=260,vx=3.5*${speedMultiplier},vy=-3.8*${speedMultiplier},score=0,over=false,win=false,bricks=[];
  function initBricks(){bricks=[];const colors=['${accentColor}','#facc15','#38bdf8','#f472b6','#34d399'];for(let r=0;r<5;r++)for(let col=0;col<8;col++)bricks.push({x:col*66+18,y:r*24+34,w:58,h:16,alive:true,col:colors[r]});}
  function reset(){px=230;bx=280;by=260;vx=3.5*${speedMultiplier};vy=-3.8*${speedMultiplier};score=0;over=false;win=false;initBricks();}
  initBricks();
  c.addEventListener('mousemove',e=>{const r=c.getBoundingClientRect();px=Math.max(0,Math.min(c.width-pw,e.clientX-r.left-pw/2));});
  window.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='a')px=Math.max(0,px-34);
    if(e.key==='ArrowRight'||e.key==='d')px=Math.min(c.width-pw,px+34);
    if((over||win)&&e.code==='Space')reset();
  });
  function loop(){
    ctx.fillStyle='#0e0e1e';ctx.fillRect(0,0,c.width,c.height);
    if(!over&&!win){
      bx+=vx;by+=vy;
      if(bx<8||bx>c.width-8)vx*=-1;
      if(by<8)vy*=-1;
      if(by>c.height-28&&by<c.height-14&&bx>px&&bx<px+pw){vy=-Math.abs(vy);vx+=((bx-(px+pw/2))/pw)*3;}
      if(by>c.height+10)over=true;
      bricks.forEach(b=>{
        if(!b.alive)return;
        if(bx>b.x-6&&bx<b.x+b.w+6&&by>b.y-6&&by<b.y+b.h+6){b.alive=false;vy*=-1;score+=15;document.getElementById('sc').textContent='Score: '+score;}
      });
      if(bricks.every(b=>!b.alive))win=true;
    }
    bricks.forEach(b=>{if(b.alive){ctx.fillStyle=b.col;ctx.fillRect(b.x,b.y,b.w,b.h);}});
    ctx.fillStyle='${accentColor}';ctx.fillRect(px,c.height-24,pw,12);
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(bx,by,8,0,Math.PI*2);ctx.fill();
    if(over||win){ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText((win?'GEWONNEN!':'GAME OVER')+' · Leertaste = Neustart',c.width/2,c.height/2);}
    requestAnimationFrame(loop);
  }
  loop();
</script>
</body>
</html>`;
  }

  if (templateType === 'flappy') {
    return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>${safeTitle}</title>
<style>
  body{margin:0;background:#070712;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}
  .hud{display:flex;gap:20px;margin-bottom:10px;font-weight:800;font-size:14px}
  canvas{background:linear-gradient(#121830,#090915);border:2px solid ${accentColor};border-radius:14px}
</style>
</head>
<body>
  <div class="hud"><span>🐦 ${safeTitle}</span><span id="sc">Score: 0</span><span>Klick / Leertaste / W = Fliegen</span></div>
  <canvas id="c" width="480" height="400"></canvas>
<script>
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  let y=180,vy=0,pipes=[],tick=0,score=0,over=false;
  function flap(){if(over){y=180;vy=0;pipes=[];score=0;over=false;return;}vy=-6.8;}
  window.addEventListener('keydown',e=>{if(e.code==='Space'||e.key==='ArrowUp'||e.key==='w')flap();});
  c.addEventListener('mousedown',flap);
  function loop(){
    ctx.fillStyle='#0d1226';ctx.fillRect(0,0,c.width,c.height);
    if(!over){
      tick++;vy+=0.34;y+=vy;
      if(tick%Math.max(55,Math.round(95/${speedMultiplier}))===0){const gap=120,top=50+Math.random()*(c.height-gap-100);pipes.push({x:c.width,top,gap,passed:false});}
      pipes.forEach(p=>{
        p.x-=3.2*${speedMultiplier};
        if(!p.passed&&p.x+50<100){p.passed=true;score+=10;document.getElementById('sc').textContent='Score: '+score;}
        if(100+14>p.x&&100-14<p.x+52&&(y-14<p.top||y+14>p.top+p.gap))over=true;
      });
      pipes=pipes.filter(p=>p.x>-60);
      if(y<10||y>c.height-10)over=true;
    }
    ctx.fillStyle='#22c55e';
    pipes.forEach(p=>{ctx.fillRect(p.x,0,52,p.top);ctx.fillRect(p.x,p.top+p.gap,52,c.height-(p.top+p.gap));});
    ctx.fillStyle='${accentColor}';ctx.beginPath();ctx.arc(100,y,14,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(106,y-4,4,0,Math.PI*2);ctx.fill();
    if(over){ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.font='bold 22px sans-serif';ctx.textAlign='center';ctx.fillText('GAME OVER · Klick / Space = Neustart',c.width/2,c.height/2);}
    requestAnimationFrame(loop);
  }
  loop();
</script>
</body>
</html>`;
  }

  if (templateType === 'racer') {
    return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>${safeTitle}</title>
<style>
  body{margin:0;background:#080810;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}
  .hud{display:flex;gap:20px;margin-bottom:10px;font-weight:800;font-size:14px}
  canvas{background:#111827;border:2px solid ${accentColor};border-radius:14px;box-shadow:0 0 30px ${accentColor}33}
</style>
</head>
<body>
  <div class="hud"><span>🏎️ ${safeTitle}</span><span id="sc">Score: 0</span><span>A/D oder ←/→ zum Lenken</span></div>
  <canvas id="c" width="420" height="420"></canvas>
<script>
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  let px=190,obs=[],tick=0,score=0,over=false,keys={};
  window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(over&&e.code==='Space'){obs=[];score=0;over=false;px=190;}});
  window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  function loop(){
    ctx.fillStyle='#111827';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='#1f2937';ctx.fillRect(60,0,300,c.height);
    ctx.strokeStyle='#facc15';ctx.setLineDash([18,18]);ctx.lineDashOffset=-(tick*6*${speedMultiplier})%36;ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(160,0);ctx.lineTo(160,c.height);ctx.moveTo(260,0);ctx.lineTo(260,c.height);ctx.stroke();ctx.setLineDash([]);
    if(!over){
      tick++;
      if(keys['arrowleft']||keys['a'])px=Math.max(70,px-5.5);
      if(keys['arrowright']||keys['d'])px=Math.min(310,px+5.5);
      if(tick%Math.max(22,Math.round(45/${speedMultiplier}))===0){const lane=[85,185,285][Math.floor(Math.random()*3)];obs.push({x:lane,y:-60,w:42,h:62,c:['#f43f5e','#38bdf8','#facc15'][Math.floor(Math.random()*3)]});}
      obs.forEach(o=>{o.y+=5.2*${speedMultiplier};if(px<o.x+o.w&&px+40>o.x&&330<o.y+o.h&&390>o.y)over=true;});
      obs=obs.filter(o=>o.y<c.height+70);
      if(tick%5===0){score+=2;document.getElementById('sc').textContent='Score: '+score;}
    }
    obs.forEach(o=>{ctx.fillStyle=o.c;ctx.fillRect(o.x,o.y,o.w,o.h);});
    ctx.fillStyle='${accentColor}';ctx.fillRect(px,330,40,60);
    ctx.fillStyle='#e0f2fe';ctx.fillRect(px+6,340,28,14);
    if(over){ctx.fillStyle='rgba(0,0,0,.68)';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.font='bold 22px sans-serif';ctx.textAlign='center';ctx.fillText('CRASH! Leertaste = Neustart',c.width/2,c.height/2);}
    requestAnimationFrame(loop);
  }
  loop();
</script>
</body>
</html>`;
  }

  if (templateType === 'memory') {
    return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>${safeTitle}</title>
<style>
  body{margin:0;background:#090914;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;padding:16px}
  .hud{display:flex;gap:18px;margin-bottom:14px;font-weight:800;font-size:14px}
  .grid{display:grid;grid-template-columns:repeat(4,78px);gap:10px}
  .card{width:78px;height:78px;border-radius:14px;border:2px solid ${accentColor};background:#151528;font-size:30px;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;transition:transform .15s}
  .card.open,.card.done{background:${accentColor}22;border-color:#fff;transform:scale(1.04)}
  button{margin-top:16px;padding:10px 18px;border:none;border-radius:10px;background:${accentColor};color:#090914;font-weight:900;cursor:pointer}
</style>
</head>
<body>
  <div class="hud"><span>🧠 ${safeTitle}</span><span id="sc">Züge: 0</span><span id="pa">Paare: 0/8</span></div>
  <div class="grid" id="grid"></div>
  <button onclick="start()">Neu mischen</button>
<script>
  const emojis=['🚀','🎮','💎','🔥','⚡','👑','👾','🌟'];
  let deck=[],open=[],matched=0,moves=0,lock=false;
  function start(){
    deck=[...emojis,...emojis].sort(()=>Math.random()-.5);
    open=[];matched=0;moves=0;lock=false;
    document.getElementById('sc').textContent='Züge: 0';
    document.getElementById('pa').textContent='Paare: 0/8';
    const g=document.getElementById('grid');g.innerHTML='';
    deck.forEach((em,i)=>{
      const d=document.createElement('div');d.className='card';d.textContent='?';
      d.onclick=()=>{
        if(lock||d.classList.contains('open')||d.classList.contains('done'))return;
        d.classList.add('open');d.textContent=em;open.push({d,em});
        if(open.length===2){
          moves++;document.getElementById('sc').textContent='Züge: '+moves;
          if(open[0].em===open[1].em){
            open.forEach(x=>{x.d.classList.add('done');});open=[];matched++;
            document.getElementById('pa').textContent='Paare: '+matched+'/8';
          }else{
            lock=true;
            setTimeout(()=>{open.forEach(x=>{x.d.classList.remove('open');x.d.textContent='?';});open=[];lock=false;},650);
          }
        }
      };
      g.appendChild(d);
    });
  }
  start();
</script>
</body>
</html>`;
  }

  if (templateType === 'clicker') {
    return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeTitle}</title>
<style>
  *{box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif}
  body{margin:0;min-height:100vh;background:radial-gradient(circle at top,#17172a,#090912);color:#fff;display:flex;align-items:center;justify-content:center;padding:20px}
  .card{width:100%;max-width:560px;background:rgba(20,20,34,.92);border:1px solid rgba(255,255,255,.12);border-radius:24px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,.5)}
  h1{margin:0 0 6px;font-size:24px;text-align:center}
  .sub{text-align:center;color:#94a3b8;font-size:13px;margin-bottom:20px}
  .score{text-align:center;font-size:44px;font-weight:900;color:${accentColor};margin:12px 0}
  .cps{text-align:center;font-size:13px;color:#cbd5e1;margin-bottom:20px}
  .tap{width:100%;padding:22px;border:none;border-radius:18px;background:${accentColor};color:#090912;font-size:18px;font-weight:900;cursor:pointer;transition:transform .08s}
  .tap:active{transform:scale(.96)}
  .shop{display:grid;gap:10px;margin-top:20px}
  .up{display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:12px 14px;color:#fff;cursor:pointer}
  .up:disabled{opacity:.45;cursor:not-allowed}
</style>
</head>
<body>
  <div class="card">
    <h1>⚡ ${safeTitle}</h1>
    <div class="sub">Erstellt mit mich.io Creative KI</div>
    <div class="score" id="score">0</div>
    <div class="cps" id="cps">0 Punkte / Sekunde</div>
    <button class="tap" id="tapBtn">+1 ENERGIE SAMMELN</button>
    <div class="shop" id="shop"></div>
  </div>
<script>
  let pts=0, perClick=1, perSec=0;
  const upgrades=[
    {name:'Turbo-Klick (+2/Klick)',cost:15,type:'click',val:2,lvl:0},
    {name:'Mini-Drohne (+3/Sek)',cost:40,type:'sec',val:3,lvl:0},
    {name:'Hyper-Reaktor (+18/Sek)',cost:180,type:'sec',val:18,lvl:0},
    {name:'Quanten-Kern (+60/Sek)',cost:750,type:'sec',val:60,lvl:0}
  ];
  const scoreEl=document.getElementById('score');
  const cpsEl=document.getElementById('cps');
  const shopEl=document.getElementById('shop');
  const tapBtn=document.getElementById('tapBtn');
  function render(){
    scoreEl.textContent=Math.floor(pts).toLocaleString('de-DE');
    cpsEl.textContent=perSec+' Punkte / Sekunde · +'+perClick+' pro Klick';
    tapBtn.textContent='+'+perClick+' ENERGIE SAMMELN';
    shopEl.innerHTML='';
    upgrades.forEach((u,i)=>{
      const b=document.createElement('button');
      b.className='up';
      b.disabled=pts<u.cost;
      b.innerHTML='<span><b>'+u.name+'</b> (Lv.'+u.lvl+')</span><span>'+u.cost+' ⚡</span>';
      b.onclick=()=>{
        if(pts<u.cost)return;
        pts-=u.cost; u.lvl++; u.cost=Math.round(u.cost*1.55);
        if(u.type==='click')perClick+=u.val; else perSec+=u.val;
        render();
      };
      shopEl.appendChild(b);
    });
  }
  tapBtn.onclick=()=>{pts+=perClick; render();};
  setInterval(()=>{pts+=perSec/10*${speedMultiplier}; render();},100);
  render();
</script>
</body>
</html>`;
  }

  if (templateType === 'snake') {
    return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>${safeTitle}</title>
<style>
  body{margin:0;background:#080810;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}
  .hud{display:flex;gap:20px;margin-bottom:10px;font-weight:800;font-size:14px}
  canvas{background:#0f1020;border:2px solid ${accentColor};border-radius:14px;box-shadow:0 0 30px ${accentColor}33}
</style>
</head>
<body>
  <div class="hud"><span>🐍 ${safeTitle}</span><span id="sc">Score: 0</span><span>Steuerung: Pfeiltasten / WASD</span></div>
  <canvas id="c" width="480" height="400"></canvas>
<script>
  const c=document.getElementById('c'),ctx=c.getContext('2d'),sz=20;
  let snake=[{x:8,y:8}],dir={x:1,y:0},food={x:15,y:10},score=0,over=false;
  function spawn(){food={x:Math.floor(Math.random()*(c.width/sz)),y:Math.floor(Math.random()*(c.height/sz))};}
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if((k==='arrowup'||k==='w')&&dir.y===0)dir={x:0,y:-1};
    if((k==='arrowdown'||k==='s')&&dir.y===0)dir={x:0,y:1};
    if((k==='arrowleft'||k==='a')&&dir.x===0)dir={x:-1,y:0};
    if((k==='arrowright'||k==='d')&&dir.x===0)dir={x:1,y:0};
    if(over&&k===' '){snake=[{x:8,y:8}];dir={x:1,y:0};score=0;over=false;spawn();}
  });
  setInterval(()=>{
    ctx.fillStyle='#0f1020'; ctx.fillRect(0,0,c.width,c.height);
    if(!over){
      const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
      if(head.x<0||head.y<0||head.x>=c.width/sz||head.y>=c.height/sz||snake.some(s=>s.x===head.x&&s.y===head.y)){over=true;}
      else{
        snake.unshift(head);
        if(head.x===food.x&&head.y===food.y){score+=10;document.getElementById('sc').textContent='Score: '+score;spawn();}
        else snake.pop();
      }
    }
    ctx.fillStyle='#fbbf24'; ctx.fillRect(food.x*sz+2,food.y*sz+2,sz-4,sz-4);
    snake.forEach((s,i)=>{ctx.fillStyle=i===0?'${accentColor}':'#ffffffcc';ctx.fillRect(s.x*sz+1,s.y*sz+1,sz-2,sz-2);});
    if(over){ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText('GAME OVER · Leertaste = Neustart',c.width/2,c.height/2);}
  }, Math.max(45, Math.round(110/${speedMultiplier})));
</script>
</body>
</html>`;
  }

  if (templateType === 'platformer') {
    return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>${safeTitle}</title>
<style>
  body{margin:0;background:#080810;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}
  .hud{display:flex;gap:18px;margin-bottom:10px;font-weight:800;font-size:14px}
  canvas{background:linear-gradient(#0f172a,#090912);border:2px solid ${accentColor};border-radius:14px}
</style>
</head>
<body>
  <div class="hud"><span>🏃 ${safeTitle}</span><span id="sc">Score: 0</span><span>Springen: Leertaste / W / ↑</span></div>
  <canvas id="c" width="640" height="360"></canvas>
<script>
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  let py=260,vy=0,grounded=true,score=0,over=false,obs=[],coins=[],tick=0;
  function jump(){if(over){py=260;vy=0;obs=[];coins=[];score=0;over=false;return;} if(grounded){vy=-13;grounded=false;}}
  window.addEventListener('keydown',e=>{if(e.code==='Space'||e.key==='ArrowUp'||e.key==='w')jump();});
  c.addEventListener('mousedown',jump);
  function loop(){
    ctx.clearRect(0,0,c.width,c.height);
    ctx.fillStyle='#1e293b'; ctx.fillRect(0,300,c.width,60);
    if(!over){
      tick++;
      vy+=0.65; py+=vy;
      if(py>=260){py=260;vy=0;grounded=true;}
      if(tick%Math.max(40,Math.round(85/${speedMultiplier}))===0) obs.push({x:c.width,w:24,h:34+Math.random()*22});
      if(tick%70===0) coins.push({x:c.width,y:180+Math.random()*70});
      obs.forEach(o=>{o.x-=5*${speedMultiplier}; if(80<o.x+o.w&&112>o.x&&py+40>300-o.h)over=true;});
      obs=obs.filter(o=>o.x>-40);
      coins=coins.filter(cn=>{
        cn.x-=5*${speedMultiplier};
        if(Math.hypot(96-cn.x,py+20-cn.y)<24){score+=25;return false;}
        return cn.x>-20;
      });
      if(tick%6===0)score++;
      document.getElementById('sc').textContent='Score: '+score;
    }
    ctx.fillStyle='${accentColor}'; ctx.fillRect(80,py,32,40);
    ctx.fillStyle='#ef4444'; obs.forEach(o=>ctx.fillRect(o.x,300-o.h,o.w,o.h));
    ctx.fillStyle='#fbbf24'; coins.forEach(cn=>{ctx.beginPath();ctx.arc(cn.x,cn.y,9,0,Math.PI*2);ctx.fill();});
    if(over){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText('GAME OVER · Leertaste / Klick = Neustart',c.width/2,c.height/2);}
    requestAnimationFrame(loop);
  }
  loop();
</script>
</body>
</html>`;
  }

  // Default: Neon Space / Arcade Shooter
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>${safeTitle}</title>
<style>
  body{margin:0;background:#070710;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}
  .hud{display:flex;gap:18px;margin-bottom:10px;font-weight:800;font-size:14px}
  canvas{background:radial-gradient(circle at center,#12142b,#070710);border:2px solid ${accentColor};border-radius:14px;box-shadow:0 0 30px ${accentColor}33}
</style>
</head>
<body>
  <div class="hud"><span>🚀 ${safeTitle}</span><span id="sc">Score: 0</span><span>Bewegen: WASD/Pfeile · Schießen: Leertaste</span></div>
  <canvas id="c" width="640" height="400"></canvas>
<script>
  const c=document.getElementById('c'),ctx=c.getContext('2d');
  let px=320,py=345,keys={},bullets=[],enemies=[],particles=[],score=0,over=false,tick=0,cd=0;
  window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(over&&e.code==='Space'){enemies=[];bullets=[];particles=[];score=0;over=false;}});
  window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  function loop(){
    ctx.fillStyle='rgba(7,7,16,0.35)'; ctx.fillRect(0,0,c.width,c.height);
    if(!over){
      tick++; if(cd>0)cd--;
      if(keys['arrowleft']||keys['a'])px=Math.max(20,px-5.5);
      if(keys['arrowright']||keys['d'])px=Math.min(c.width-20,px+5.5);
      if(keys[' ']&&cd===0){bullets.push({x:px,y:py-16});cd=10;}
      if(tick%Math.max(18,Math.round(36/${speedMultiplier}))===0)enemies.push({x:24+Math.random()*(c.width-48),y:-20,r:14+Math.random()*8,sp:(2+Math.random()*2)*${speedMultiplier}});
      bullets.forEach(b=>b.y-=9); bullets=bullets.filter(b=>b.y>-20);
      enemies.forEach(e=>{
        e.y+=e.sp;
        if(Math.hypot(e.x-px,e.y-py)<e.r+14)over=true;
        bullets.forEach((b,bi)=>{
          if(Math.hypot(e.x-b.x,e.y-b.y)<e.r+5){
            e.dead=true; bullets.splice(bi,1); score+=10;
            for(let i=0;i<8;i++)particles.push({x:e.x,y:e.y,vx:(Math.random()-.5)*6,vy:(Math.random()-.5)*6,l:20});
          }
        });
      });
      enemies=enemies.filter(e=>!e.dead&&e.y<c.height+30);
      document.getElementById('sc').textContent='Score: '+score;
    }
    ctx.fillStyle='${accentColor}'; ctx.beginPath(); ctx.moveTo(px,py-16); ctx.lineTo(px-15,py+14); ctx.lineTo(px+15,py+14); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#fbbf24'; bullets.forEach(b=>ctx.fillRect(b.x-2,b.y-8,4,12));
    ctx.fillStyle='#f43f5e'; enemies.forEach(e=>{ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.fill();});
    ctx.fillStyle='#ffffff'; particles.forEach((p,i)=>{p.x+=p.vx;p.y+=p.vy;p.l--;ctx.fillRect(p.x,p.y,3,3);if(p.l<=0)particles.splice(i,1);});
    if(over){ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText('GAME OVER · Leertaste = Neustart',c.width/2,c.height/2);}
    requestAnimationFrame(loop);
  }
  loop();
</script>
</body>
</html>`;
}

export function applyRemixFlagsToHtml(html: string, flags: AiRemixFlags): string {
  let out = html;
  const injections: string[] = [];

  if (flags.doublePoints) {
    out = out.replace(/score\+=(\d+)/g, (_, n) => `score+=${Number(n) * 2}`);
    out = out.replace(/score\+\+;/g, 'score+=2;');
    injections.push(`<div style="position:fixed;top:10px;right:10px;z-index:9999;background:#facc15;color:#000;font:900 11px system-ui;padding:4px 9px;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.4)">✨ 2x PUNKTE</div>`);
  }

  if (flags.nightMode) {
    injections.push(`<style>body{background:#020208 !important;filter:contrast(1.08) brightness(0.92);}canvas{box-shadow:0 0 42px rgba(99,102,241,0.45) !important;}</style>`);
  }

  if (flags.particles) {
    injections.push(`<script>(function(){var cv=document.createElement('canvas');cv.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:9998';document.body.appendChild(cv);var ctx=cv.getContext('2d'),ps=[];function rs(){cv.width=innerWidth;cv.height=innerHeight;}rs();addEventListener('resize',rs);function burst(x,y){for(var i=0;i<16;i++)ps.push({x:x,y:y,vx:(Math.random()-.5)*8,vy:(Math.random()-.5)*8,l:28,c:['#facc15','#fa5c5c','#38bdf8','#34d399'][i%4]});}addEventListener('mousedown',function(e){burst(e.clientX,e.clientY);});addEventListener('keydown',function(e){if(e.code==='Space')burst(innerWidth/2,innerHeight/2);});(function f(){ctx.clearRect(0,0,cv.width,cv.height);ps=ps.filter(function(p){p.x+=p.vx;p.y+=p.vy;p.l--;ctx.fillStyle=p.c;ctx.globalAlpha=p.l/28;ctx.fillRect(p.x,p.y,4,4);return p.l>0;});ctx.globalAlpha=1;requestAnimationFrame(f);})();})();</script>`);
  }

  if (flags.touchControls) {
    injections.push(`<div style="position:fixed;bottom:14px;left:14px;right:14px;z-index:9999;display:flex;justify-content:space-between;align-items:center;pointer-events:none">
      <div style="display:flex;gap:8px;pointer-events:auto">
        <button ontouchstart="dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}))" ontouchend="dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowLeft'}))" onmousedown="dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}))" onmouseup="dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowLeft'}))" style="width:48px;height:48px;border-radius:12px;border:2px solid #fff;background:rgba(0,0,0,.65);color:#fff;font-size:20px;font-weight:900">◀</button>
        <button ontouchstart="dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp'}))" ontouchend="dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowUp'}))" onmousedown="dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp'}))" onmouseup="dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowUp'}))" style="width:48px;height:48px;border-radius:12px;border:2px solid #fff;background:rgba(0,0,0,.65);color:#fff;font-size:20px;font-weight:900">▲</button>
        <button ontouchstart="dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))" ontouchend="dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight'}))" onmousedown="dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))" onmouseup="dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight'}))" style="width:48px;height:48px;border-radius:12px;border:2px solid #fff;background:rgba(0,0,0,.65);color:#fff;font-size:20px;font-weight:900">▶</button>
      </div>
      <button ontouchstart="dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space'}))" ontouchend="dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space'}))" onmousedown="dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space'}))" onmouseup="dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space'}))" style="pointer-events:auto;padding:12px 20px;border-radius:12px;border:2px solid #000;background:#facc15;color:#000;font:900 13px system-ui">ACTION</button>
    </div>`);
  }

  if (injections.length > 0 && out.includes('</body>')) {
    out = out.replace('</body>', `${injections.join('\n')}\n</body>`);
  }
  return out;
}

export function generateAiGameCode(params: {
  prompt: string;
  preferredTemplate?: 'auto' | AiGameTemplate;
  previousGame?: GeneratedAiGame | null;
  remixFlags?: AiRemixFlags;
}): { success: boolean; game?: GeneratedAiGame; error?: string; quota: AiQuotaInfo } {
  const quotaBefore = getCreativeAiQuota();
  if (!quotaBefore.canGenerate) {
    return {
      success: false,
      quota: quotaBefore,
      error: `Dein Code-Limit (${quotaBefore.limit?.toLocaleString('de-DE')} Codes für ${quotaBefore.tierLabel}) ist erreicht! Hol dir PRO (3.000 Codes) oder TEAM VIP (Unendlich).`,
    };
  }

  const prompt = params.prompt.trim() || 'Neon Space Shooter mit Laser und Explosionen';
  const pLower = prompt.toLowerCase();
  const hasExplicitGenre =
    pLower.includes('shooter') || pLower.includes('snake') || pLower.includes('click') ||
    pLower.includes('jump') || pLower.includes('platform') || pLower.includes('breakout') ||
    pLower.includes('flappy') || pLower.includes('race') || pLower.includes('racer') ||
    pLower.includes('auto') || pLower.includes('memory');
  const templateType =
    params.previousGame && params.preferredTemplate === 'auto' && !hasExplicitGenre
      ? params.previousGame.templateType
      : detectTemplateFromPrompt(prompt, params.preferredTemplate);

  const accentColor = detectColorFromPrompt(
    prompt,
    params.previousGame?.accentColor || '#fa5c5c'
  );

  const remixFlags: AiRemixFlags = {
    ...(params.previousGame?.remixFlags || {}),
    ...(params.remixFlags || {}),
  };

  let speedMultiplier = params.previousGame?.speedMultiplier || 1;
  if (remixFlags.moreEnemies) {
    speedMultiplier = Math.max(speedMultiplier, 1.45);
  }
  if (pLower.includes('schneller') || pLower.includes('fast') || pLower.includes('turbo') || pLower.includes('schwer')) {
    speedMultiplier = Math.min(2.2, Number((speedMultiplier + 0.3).toFixed(2)));
  } else if (pLower.includes('langsamer') || pLower.includes('leicht') || pLower.includes('easy')) {
    speedMultiplier = Math.max(0.65, Number((speedMultiplier - 0.25).toFixed(2)));
  }

  const cleanTitle =
    prompt.length > 42 ? `${prompt.slice(0, 39).trim()}...` : prompt;

  const baseHtml = buildHtmlGameCode({
    title: cleanTitle,
    templateType,
    accentColor,
    speedMultiplier,
  });
  const htmlCode = applyRemixFlagsToHtml(baseHtml, remixFlags);

  incrementCreativeAiUsage();

  const generated: GeneratedAiGame = {
    id: `ai-${Date.now()}`,
    title: cleanTitle,
    prompt,
    templateType,
    accentColor,
    speedMultiplier,
    remixFlags,
    htmlCode,
    createdAt: new Date().toISOString(),
  };

  saveCreativeAiHistory(generated);

  return {
    success: true,
    game: generated,
    quota: getCreativeAiQuota(),
  };
}
