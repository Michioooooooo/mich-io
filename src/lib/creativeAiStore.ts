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

export interface GeneratedAiGame {
  id: string;
  title: string;
  prompt: string;
  templateType: 'shooter' | 'platformer' | 'snake' | 'clicker';
  accentColor: string;
  speedMultiplier: number;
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
  preferred?: 'auto' | 'shooter' | 'platformer' | 'snake' | 'clicker'
): 'shooter' | 'platformer' | 'snake' | 'clicker' {
  if (preferred && preferred !== 'auto') return preferred;
  const p = prompt.toLowerCase();
  if (p.includes('snake') || p.includes('schlange') || p.includes('arena')) return 'snake';
  if (p.includes('click') || p.includes('tycoon') || p.includes('idle') || p.includes('klick') || p.includes('miner'))
    return 'clicker';
  if (p.includes('jump') || p.includes('run') || p.includes('platform') || p.includes('spring') || p.includes('parkour'))
    return 'platformer';
  return 'shooter';
}

function buildHtmlGameCode(opts: {
  title: string;
  templateType: 'shooter' | 'platformer' | 'snake' | 'clicker';
  accentColor: string;
  speedMultiplier: number;
}): string {
  const { title, templateType, accentColor, speedMultiplier } = opts;
  const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;');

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

export function generateAiGameCode(params: {
  prompt: string;
  preferredTemplate?: 'auto' | 'shooter' | 'platformer' | 'snake' | 'clicker';
  previousGame?: GeneratedAiGame | null;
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
  const templateType = params.previousGame && params.preferredTemplate === 'auto' &&
    !pLower.includes('shooter') && !pLower.includes('snake') && !pLower.includes('click') && !pLower.includes('jump') && !pLower.includes('platform')
    ? params.previousGame.templateType
    : detectTemplateFromPrompt(prompt, params.preferredTemplate);

  const accentColor = detectColorFromPrompt(
    prompt,
    params.previousGame?.accentColor || '#fa5c5c'
  );

  let speedMultiplier = params.previousGame?.speedMultiplier || 1;
  if (pLower.includes('schneller') || pLower.includes('fast') || pLower.includes('turbo') || pLower.includes('schwer')) {
    speedMultiplier = Math.min(2.2, Number((speedMultiplier + 0.3).toFixed(2)));
  } else if (pLower.includes('langsamer') || pLower.includes('leicht') || pLower.includes('easy')) {
    speedMultiplier = Math.max(0.65, Number((speedMultiplier - 0.25).toFixed(2)));
  }

  const cleanTitle =
    prompt.length > 42 ? `${prompt.slice(0, 39).trim()}...` : prompt;

  const htmlCode = buildHtmlGameCode({
    title: cleanTitle,
    templateType,
    accentColor,
    speedMultiplier,
  });

  incrementCreativeAiUsage();

  const generated: GeneratedAiGame = {
    id: `ai-${Date.now()}`,
    title: cleanTitle,
    prompt,
    templateType,
    accentColor,
    speedMultiplier,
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
