'use client';

import { getBankState, getBankVipTier } from '@/lib/bankStore';
import { isPremiumUser } from '@/lib/premiumStore';
import { isOfficialMichTeam } from '@/lib/officialAccounts';
import { playCoinSound, spendCoins } from '@/lib/coinsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';

export type SiteCategory = 'landing' | 'portfolio' | 'wiki' | 'clan' | 'tool' | 'other';

export interface SiteVersionEntry {
  version: string;
  updatedAt: string;
  note: string;
  sourceType: 'code' | 'zip';
  zipUrl?: string;
  html?: string;
  css?: string;
  js?: string;
}

export interface HostedSite {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: SiteCategory;
  ownerId: string;
  ownerUsername: string;
  sourceType: 'code' | 'zip';
  html: string;
  css: string;
  js: string;
  zipUrl: string;
  zipName: string;
  version: string;
  history: SiteVersionEntry[];
  requirePassword: boolean;
  password: string;
  maintenance: boolean;
  maintenanceMsg: string;
  hideBranding: boolean;
  views: number;
  likes: number;
  isOfficial: boolean;
  isPublished: boolean;
  accentColor: string;
  linkedGameSlug: string;
  createdAt: string;
  updatedAt: string;
}

export const SITE_CATEGORIES: { id: SiteCategory; label: string; icon: string }[] = [
  { id: 'landing', label: 'Spiel-Landingpage', icon: '🎮' },
  { id: 'portfolio', label: 'Portfolio / Bio', icon: '👤' },
  { id: 'wiki', label: 'Wiki / Guide', icon: '📖' },
  { id: 'clan', label: 'Clan / Team', icon: '🛡️' },
  { id: 'tool', label: 'Web-Tool', icon: '🧰' },
  { id: 'other', label: 'Sonstiges', icon: '🌐' },
];

export const SITE_EXTRA_SLOT_PRICE = 500;
export const SITE_HIDE_BRANDING_PRICE = 350;

const SETTINGS_KEY = 'mich_sites_v1';
const LOCAL_KEY = 'mich_sites_local_v1';
const EXTRA_SLOTS_KEY = 'mich_sites_extra_slots_v1';
const NO_BRANDING_KEY = 'mich_sites_no_branding_v1';
const LIKED_KEY = 'mich_sites_liked_v1';

export interface SiteTemplate {
  id: string;
  name: string;
  icon: string;
  category: SiteCategory;
  desc: string;
  accentColor: string;
  html: string;
  css: string;
  js: string;
}

export const SITE_TEMPLATES: SiteTemplate[] = [
  {
    id: 'tpl-landing',
    name: 'Spiel-Landingpage',
    icon: '🎮',
    category: 'landing',
    desc: 'Hero-Banner, Features & großer Play-Button für dein Game.',
    accentColor: '#38bdf8',
    html: `<header class="hero">
  <span class="badge">NEW RELEASE · v1.0</span>
  <h1>Mein Epic Game</h1>
  <p>Stürze dich in ein brandneues Indie-Abenteuer — direkt im Browser spielbar auf mich.io!</p>
  <button id="playBtn" class="cta">▶ Jetzt spielen</button>
</header>
<section class="features">
  <div class="card"><h3>⚡ 60 FPS Action</h3><p>Flüssige Steuerung direkt im Browser.</p></div>
  <div class="card"><h3>🏆 Trophäen</h3><p>Schalte exklusive Badges & XP frei.</p></div>
  <div class="card"><h3>🛠️ Updates</h3><p>Regelmäßig neue Level & Events.</p></div>
</section>
<footer class="foot">Erstellt mit mich.io Sites</footer>`,
    css: `*{box-sizing:border-box;margin:0;padding:0;font-family:system-ui,sans-serif}
body{background:radial-gradient(circle at 50% 0%,#163252,#070d18 65%);color:#e2e8f0;min-height:100vh;padding:32px 16px}
.hero{max-width:760px;margin:40px auto;text-align:center}
.badge{display:inline-block;padding:5px 12px;border:1px solid #38bdf8;color:#38bdf8;font-size:11px;font-weight:800;letter-spacing:.12em;border-radius:99px}
h1{font-size:clamp(2.2rem,6vw,4rem);font-weight:900;margin:18px 0 12px;color:#fff}
p{color:#94a3b8;line-height:1.6}
.cta{margin-top:24px;padding:14px 32px;background:#38bdf8;color:#06101c;border:none;border-radius:12px;font-size:15px;font-weight:900;cursor:pointer}
.cta:hover{filter:brightness(1.1)}
.features{max-width:860px;margin:48px auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.card{background:rgba(15,23,42,.8);border:1px solid rgba(56,189,248,.28);padding:20px;border-radius:16px}
.card h3{color:#fff;margin-bottom:6px;font-size:16px}
.foot{text-align:center;color:#64748b;font-size:12px;margin-top:48px}`,
    js: `document.getElementById('playBtn')?.addEventListener('click', () => {
  alert('Viel Spaß beim Spielen! Verlinke hier dein mich.io Game.');
});`,
  },
  {
    id: 'tpl-portfolio',
    name: 'Link-in-Bio / Portfolio',
    icon: '👤',
    category: 'portfolio',
    desc: 'Persönliche Creator-Seite mit Avatar, Bio & Social-Links.',
    accentColor: '#a855f7',
    html: `<main class="bio">
  <div class="avatar">😎</div>
  <h1>@DeinName</h1>
  <p class="sub">Indie-Entwickler · Creator · Gamer auf mich.io</p>
  <div class="links">
    <a href="#" class="btn">🎮 Meine Spiele</a>
    <a href="#" class="btn">💬 Discord Server</a>
    <a href="#" class="btn">🎥 YouTube / TikTok</a>
    <a href="#" class="btn">🏆 Turniere</a>
  </div>
</main>`,
    css: `*{box-sizing:border-box;margin:0;padding:0;font-family:system-ui,sans-serif}
body{background:linear-gradient(160deg,#1e0b36,#090d1a);color:#f8fafc;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}
.bio{width:100%;max-width:420px;background:rgba(15,23,42,.85);border:1px solid rgba(168,85,247,.45);border-radius:24px;padding:32px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.avatar{width:84px;height:84px;border-radius:50%;background:linear-gradient(135deg,#a855f7,#38bdf8);display:flex;align-items:center;justify-content:center;font-size:40px;margin:0 auto 14px}
h1{font-size:26px;font-weight:900}
.sub{font-size:13px;color:#94a3b8;margin:6px 0 22px}
.links{display:flex;flex-direction:column;gap:10px}
.btn{display:block;padding:13px;background:#1e293b;border:1px solid rgba(168,85,247,.4);border-radius:12px;color:#fff;text-decoration:none;font-weight:800;font-size:14px}
.btn:hover{background:#7c3aed;border-color:#fff}`,
    js: ``,
  },
  {
    id: 'tpl-wiki',
    name: 'Wiki / Guide-Seite',
    icon: '📖',
    category: 'wiki',
    desc: 'Übersichtliches Guide-Portal mit anklickbaren Kategorien.',
    accentColor: '#22c55e',
    html: `<div class="wrap">
  <header><h1>📖 Spiel-Wiki & Guide</h1><p>Tipps, Items & Tricks für alle Spieler</p></header>
  <nav class="tabs">
    <button class="tab active" data-t="start">Start</button>
    <button class="tab" data-t="items">Items</button>
    <button class="tab" data-t="tips">Tipps</button>
  </nav>
  <article id="content" class="box"></article>
</div>`,
    css: `*{box-sizing:border-box;margin:0;padding:0;font-family:system-ui,sans-serif}
body{background:#07120e;color:#e2e8f0;min-height:100vh;padding:28px 16px}
.wrap{max-width:740px;margin:0 auto}
header h1{font-size:28px;color:#4ade80}
header p{color:#94a3b8;margin:6px 0 20px;font-size:14px}
.tabs{display:flex;gap:8px;margin-bottom:14px}
.tab{padding:9px 18px;border-radius:10px;background:#0f211a;border:1px solid #1e4d3a;color:#cbd5e1;font-weight:800;cursor:pointer}
.tab.active{background:#22c55e;color:#04140b;border-color:#4ade80}
.box{background:#0d1c16;border:1px solid #1e4d3a;border-radius:16px;padding:22px;line-height:1.7}`,
    js: `const PAGES={
  start:'<h2>🚀 Einstieg</h2><p>Willkommen im Wiki! Klicke oben auf Items oder Tipps, um mehr zu erfahren.</p>',
  items:'<h2>⚔️ Wichtige Items</h2><ul><li><strong>Start-Werkzeug</strong> — Gratis zum Start</li><li><strong>Gold-Upgrade</strong> — +50% Ertrag</li><li><strong>VIP-Relikt</strong> — Sehr selten</li></ul>',
  tips:'<h2>💡 Profi-Tipps</h2><p>Speichere regelmäßig, teste neue Strategien und tritt Community-Turnieren bei!</p>'
};
const box=document.getElementById('content');
const show=k=>{box.innerHTML=PAGES[k]||''};
show('start');
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');
  show(b.dataset.t);
});`,
  },
  {
    id: 'tpl-clan',
    name: 'Clan- / Team-Homepage',
    icon: '🛡️',
    category: 'clan',
    desc: 'Stelle dein Team, Turnier-Erfolge & Mitglieder vor.',
    accentColor: '#fbbf24',
    html: `<div class="wrap">
  <div class="badge">OFFIZIELLES TEAM</div>
  <h1>🛡️ Team Alpha</h1>
  <p class="lead">Wir spielen zusammen Turniere, bauen Mods & feiern Events auf mich.io!</p>
  <section class="grid">
    <div class="member">👑 <strong>Leader</strong><span>Strategie & Org</span></div>
    <div class="member">⚔️ <strong>Pro-Spieler</strong><span>Highscore-Jäger</span></div>
    <div class="member">🎨 <strong>Builder</strong><span>Maps & Design</span></div>
  </section>
  <div class="join">Schreib uns im Discord, um beizutreten!</div>
</div>`,
    css: `*{box-sizing:border-box;margin:0;padding:0;font-family:system-ui,sans-serif}
body{background:radial-gradient(circle at 50% 0%,#3a2806,#0b0906 70%);color:#f8fafc;min-height:100vh;padding:36px 16px}
.wrap{max-width:720px;margin:0 auto;text-align:center}
.badge{display:inline-block;padding:4px 12px;background:#fbbf24;color:#000;font-size:10px;font-weight:900;letter-spacing:.12em}
h1{font-size:40px;margin:14px 0 8px}
.lead{color:#cbd5e1;font-size:15px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:32px 0}
.member{background:rgba(20,16,8,.85);border:1px solid rgba(251,191,36,.45);padding:18px;border-radius:14px;display:flex;flex-direction:column;gap:4px}
.member span{font-size:12px;color:#fbbf24}
.join{display:inline-block;padding:12px 22px;border:1px dashed #fbbf24;border-radius:12px;color:#fde68a;font-weight:700}`,
    js: ``,
  },
];

export function slugifySiteName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function getSiteEntitlements(username?: string | null) {
  const isOfficial = isOfficialMichTeam(username);
  const isPro = isPremiumUser();
  const vip = getBankVipTier(getBankState().vaultBalance).current;
  const hasVipBonusSlot = ['silver', 'gold', 'platinum', 'black'].includes(vip.id);
  const hasVipNoBranding = ['platinum', 'black'].includes(vip.id);

  let extraSlots = 0;
  let boughtNoBranding = false;
  if (typeof window !== 'undefined') {
    try {
      extraSlots = Math.max(0, parseInt(localStorage.getItem(EXTRA_SLOTS_KEY) || '0', 10) || 0);
      boughtNoBranding = localStorage.getItem(NO_BRANDING_KEY) === '1';
    } catch {}
  }

  const maxSlots = isOfficial ? 999 : 1 + (hasVipBonusSlot ? 1 : 0) + extraSlots;
  const canHideBranding = isOfficial || isPro || hasVipNoBranding || boughtNoBranding;
  const maxUploadMb = isOfficial || isPro || vip.id === 'black' ? 100 : vip.id === 'gold' || vip.id === 'platinum' ? 50 : 25;

  return {
    maxSlots,
    extraSlots,
    vipTierName: vip.name,
    hasVipBonusSlot,
    canHideBranding,
    maxUploadMb,
    isOfficial,
    isPro,
  };
}

export function buyExtraSiteSlot(): { ok: boolean; error?: string } {
  const res = spendCoins(SITE_EXTRA_SLOT_PRICE);
  if (!res.success) {
    return {
      ok: false,
      error: `Nicht genug MichCoins! Du brauchst ${SITE_EXTRA_SLOT_PRICE} 🪙 (Kontostand: ${res.balance} 🪙).`,
    };
  }
  if (typeof window !== 'undefined') {
    try {
      const cur = Math.max(0, parseInt(localStorage.getItem(EXTRA_SLOTS_KEY) || '0', 10) || 0);
      localStorage.setItem(EXTRA_SLOTS_KEY, String(cur + 1));
    } catch {}
  }
  playCoinSound();
  syncStateToSupabaseAccount().catch(() => {});
  return { ok: true };
}

export function buyNoBrandingPerk(): { ok: boolean; error?: string } {
  const res = spendCoins(SITE_HIDE_BRANDING_PRICE);
  if (!res.success) {
    return {
      ok: false,
      error: `Nicht genug MichCoins! Du brauchst ${SITE_HIDE_BRANDING_PRICE} 🪙 (Kontostand: ${res.balance} 🪙).`,
    };
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(NO_BRANDING_KEY, '1');
    } catch {}
  }
  playCoinSound();
  syncStateToSupabaseAccount().catch(() => {});
  return { ok: true };
}

export function runSiteSafetyCheck(html: string, js: string): { safe: boolean; warnings: string[] } {
  const combined = `${html}\n${js}`;
  const warnings: string[] = [];
  if (/type\s*=\s*["']password["']/i.test(combined) && /action\s*=\s*["']https?:\/\//i.test(combined)) {
    warnings.push('Verdächtiges externes Passwort-Formular erkannt (Phishing-Schutz).');
  }
  if (/window\.top\.location|parent\.location\s*=/i.test(combined)) {
    warnings.push('Weiterleitungen des Hauptfensters (window.top.location) sind blockiert.');
  }
  return { safe: warnings.length === 0, warnings };
}

function getLocalSites(): HostedSite[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function setLocalSites(sites: HostedSite[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(sites));
  } catch {}
}

export async function fetchAllSites(supabase: any): Promise<HostedSite[]> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();
    if (!error && Array.isArray(data?.value)) {
      const list = data.value as HostedSite[];
      setLocalSites(list);
      return list;
    }
  } catch {}
  return getLocalSites();
}

export async function saveAllSites(supabase: any, sites: HostedSite[]): Promise<boolean> {
  setLocalSites(sites);
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: SETTINGS_KEY,
        value: sites.slice(0, 120),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export function getLikedSiteIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LIKED_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function toggleLocalSiteLike(siteId: string): boolean {
  const liked = getLikedSiteIds();
  const has = liked.includes(siteId);
  const next = has ? liked.filter((id) => id !== siteId) : [...liked, siteId];
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LIKED_KEY, JSON.stringify(next));
    } catch {}
  }
  return !has;
}
