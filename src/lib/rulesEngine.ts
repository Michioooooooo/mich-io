'use client';

import type { Game, Profile } from '@/types/database';
import { getLocalGameReports, type GameReport } from '@/lib/reportsStore';
import type { GameReview } from '@/lib/reviewsStore';

export type RuleSeverity = 'critical' | 'warning' | 'info';
export type RuleCategory =
  | 'security'
  | 'content'
  | 'copyright'
  | 'community'
  | 'technical';

export interface PlatformRule {
  id: string;
  code: string;
  category: RuleCategory;
  severity: RuleSeverity;
  title: string;
  summary: string;
  allowedExample: string;
  forbiddenExample: string;
  autoChecked: boolean;
}

export const AUTO_CHECK_INTERVAL_SECONDS = 30;
export const AUTO_CHECK_INTERVAL_MS = AUTO_CHECK_INTERVAL_SECONDS * 1000;

export const RULE_CATEGORY_LABELS: Record<RuleCategory, string> = {
  security: 'Sicherheit & Schutz',
  content: 'Inhalte & Ehrlichkeit',
  copyright: 'Urheberrecht',
  community: 'Community & Profile',
  technical: 'Technik & Verfügbarkeit',
};

export const PLATFORM_RULES: PlatformRule[] = [
  {
    id: 'sec-malware',
    code: 'SEC-01',
    category: 'security',
    severity: 'critical',
    title: 'Keine Malware, Phishing oder Schadcode',
    summary:
      'Spiele, Downloads und HTML5-Web-Builds dürfen keine Viren, Trojaner, Krypto-Miner, versteckte Redirects oder Cookie-Diebstahl-Skripte enthalten.',
    allowedExample: 'Signierte/saubere ZIPs, verifizierte HTML5-Spiele, HTTPS-Downloads.',
    forbiddenExample: 'javascript:-Links, eval()/Cookie-Zugriff im Web-Build, verdächtige .bat/.vbs-Dropper.',
    autoChecked: true,
  },
  {
    id: 'sec-links',
    code: 'SEC-02',
    category: 'security',
    severity: 'warning',
    title: 'Nur vertrauenswürdige HTTPS-Links (keine Link-Shortener)',
    summary:
      'Externe Build-Links, Cover-URLs und Profil-Websites müssen direkt zum Ziel führen. Verschleierte Kurz-URLs (bit.ly, tinyurl etc.) oder unsicheres http:// werden markiert.',
    allowedExample: 'https://github.com/user/game/releases oder Supabase-Storage-URL.',
    forbiddenExample: 'bit.ly/xyz, data:text/html-Redirects oder unverschlüsselte http://-Downloads.',
    autoChecked: true,
  },
  {
    id: 'cnt-quality',
    code: 'CNT-01',
    category: 'content',
    severity: 'warning',
    title: 'Keine Spam-Einträge oder leere Platzhalter-Spiele',
    summary:
      'Veröffentlichte Spiele brauchen einen echten Titel (mind. 3 Zeichen), eine sinnvolle Beschreibung und mindestens einen spielbaren Web-Build oder Download.',
    allowedExample: 'Aussagekräftiger Titel, Beschreibung zur Steuerung/Story und funktionierender Build.',
    forbiddenExample: 'Titel wie „test123“ / „asdf“, leere Beschreibungen oder Spiele komplett ohne Build.',
    autoChecked: true,
  },
  {
    id: 'cnt-pricing',
    code: 'CNT-02',
    category: 'content',
    severity: 'warning',
    title: 'Ehrliche Preise & keine Irreführung',
    summary:
      'Bezahlte Spiele müssen einen gültigen Preis (> 0 €) besitzen. Kostenlose Demos dürfen nicht als Vollversion beworben werden.',
    allowedExample: 'Klare Kennzeichnung von Demo vs. Vollversion sowie korrekter Preis.',
    forbiddenExample: '„Paid“-Spiel mit 0 € Preis, Fake-Rabatte oder irreführende Kaufversprechen.',
    autoChecked: true,
  },
  {
    id: 'cnt-respect',
    code: 'CNT-03',
    category: 'content',
    severity: 'critical',
    title: 'Keine Hassrede, Beleidigungen oder jugendgefährdende Inhalte',
    summary:
      'Rassismus, Gewaltverherrlichung, schwere Beleidigungen oder unmarkierte NSFW-Inhalte sind in Titeln, Beschreibungen, Reviews und Profilen verboten.',
    allowedExample: 'Respektvolles Feedback, konstruktive Kritik und klar getaggte Fantasy-Action.',
    forbiddenExample: 'Beleidigungen, Drohungen, NSFW-Spam oder diskriminierende Begriffe.',
    autoChecked: true,
  },
  {
    id: 'cpy-original',
    code: 'CPY-01',
    category: 'copyright',
    severity: 'critical',
    title: 'Nur eigene oder lizenzierte Spiele & Assets',
    summary:
      'Lade nur Spiele hoch, die du selbst entwickelt hast oder für die du eine gültige Lizenz besitzt. Kopien anderer Creator ohne Erlaubnis werden gesperrt.',
    allowedExample: 'Eigene Indie-Projekte, AI-Studio-Kreationen oder CC0/lizenzierte Assets.',
    forbiddenExample: '1:1-Kopien fremder Spiele, geklaute Covers oder umbenannte Re-Uploads.',
    autoChecked: false,
  },
  {
    id: 'com-reviews',
    code: 'COM-01',
    category: 'community',
    severity: 'warning',
    title: 'Kein Review-Spam & keine Eigenwerbung in Kommentaren',
    summary:
      'Bewertungen, Devlogs und Profile dürfen nicht für Werbe-Spam, Phishing-Links oder wiederholte Copy-Paste-Nachrichten missbraucht werden.',
    allowedExample: 'Hilfreiche Bug-Hinweise, ehrliche Bewertungen und echte Creator-Links im Profil.',
    forbiddenExample: '„Gratis Coins hier: scam-link.xyz“ oder 10x derselbe Werbekommentar.',
    autoChecked: true,
  },
  {
    id: 'sys-reports',
    code: 'SYS-01',
    category: 'technical',
    severity: 'critical',
    title: 'Automatische Eskalation bei Meldungen & Defekten',
    summary:
      'Alle 30 Sekunden prüft das System Spiele, Dateien, Reviews und Profile automatisch. Ab 3 offenen Meldungen wird ein Spiel markiert, ab 5 Meldungen kritisch eskaliert.',
    allowedExample: 'Aktive Wartung durch den Creator und schnelle Behebung gemeldeter Fehler.',
    forbiddenExample: 'Ignorierte Malware-/Betrugsmeldungen oder dauerhaft kaputte Downloads.',
    autoChecked: true,
  },
];

const RULES_ACCEPTED_KEY = 'mich_platform_rules_accepted_v1';
const AUTO_MOD_REPORT_KEY = 'mich_auto_mod_report_v1';
const AUTO_MOD_HISTORY_KEY = 'mich_auto_mod_history_v1';
const AUTO_MOD_CONFIG_KEY = 'mich_auto_mod_config_v1';
const AUTO_MOD_IGNORED_KEY = 'mich_auto_mod_ignored_v1';

const BLOCKED_TERMS = [
  'free robux',
  'free vbucks',
  'gratis coins hack',
  'crypto drainer',
  'wallet drainer',
  'password stealer',
  'keylogger',
  'trojaner',
  'hurensohn',
  'arschloch',
  'wichser',
  'nazi',
  'fick dich',
  'kys ',
];

const PLACEHOLDER_TITLES = ['test', 'test123', 'asdf', 'qwerty', 'aaa', '1234', 'untitled'];

const SHORTENER_DOMAINS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'shorturl.at',
];

const DANGEROUS_HTML_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /document\.cookie/i, reason: 'Zugriff auf document.cookie erkannt' },
  { pattern: /window\.top\.location\s*=/i, reason: 'Unerlaubter Top-Frame-Redirect erkannt' },
  { pattern: /coinhive|cryptonight|webminer/i, reason: 'Verdächtiger Browser-Miner-Code erkannt' },
  { pattern: /<script[^>]+src\s*=\s*["']http:\/\//i, reason: 'Unsicheres HTTP-Skript im HTML-Build' },
];

export type ModTargetType = 'game' | 'review' | 'profile' | 'html_build';

export interface RuleViolation {
  id: string;
  targetType: ModTargetType;
  targetId: string;
  targetTitle: string;
  targetSlug?: string;
  ruleCode: string;
  severity: RuleSeverity;
  message: string;
  detectedAt: string;
}

export interface AutoModScanSummary {
  scannedAt: string;
  durationMs: number;
  gamesChecked: number;
  profilesChecked: number;
  reviewsChecked: number;
  reportsChecked: number;
  violations: RuleViolation[];
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  autoActionsTaken: string[];
}

export interface AutoModHistoryEntry {
  scannedAt: string;
  gamesChecked: number;
  violationsCount: number;
  criticalCount: number;
  autoActionsCount: number;
}

export interface AutoModConfig {
  enabled: boolean;
  intervalSeconds: number;
  autoEnforceCritical: boolean;
}

const DEFAULT_CONFIG: AutoModConfig = {
  enabled: true,
  intervalSeconds: AUTO_CHECK_INTERVAL_SECONDS,
  autoEnforceCritical: false,
};

function findBlockedTerm(text: string): string | null {
  const normalized = ` ${text.toLowerCase()} `;
  for (const term of BLOCKED_TERMS) {
    if (normalized.includes(term.trim())) {
      return term.trim();
    }
  }
  return null;
}

function inspectUrl(url: string | null | undefined, label: string): {
  severity: RuleSeverity;
  ruleCode: string;
  message: string;
} | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();

  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:text/html')) {
    return {
      severity: 'critical',
      ruleCode: 'SEC-01',
      message: `${label} enthält ein potenziell gefährliches URL-Schema.`,
    };
  }

  for (const domain of SHORTENER_DOMAINS) {
    if (lower.includes(`://${domain}/`) || lower.includes(`://www.${domain}/`)) {
      return {
        severity: 'warning',
        ruleCode: 'SEC-02',
        message: `${label} nutzt einen verschleierten URL-Shortener (${domain}).`,
      };
    }
  }

  if (lower.startsWith('http://') && !lower.startsWith('http://localhost')) {
    return {
      severity: 'warning',
      ruleCode: 'SEC-02',
      message: `${label} verwendet unverschlüsseltes http:// statt https://.`,
    };
  }

  return null;
}

export function evaluateHtmlGameSafety(
  htmlCode: string,
  gameTitle = 'HTML5-Build',
  gameId = 'html_preview'
): RuleViolation[] {
  const now = new Date().toISOString();
  const findings: RuleViolation[] = [];
  if (!htmlCode) return findings;

  for (const check of DANGEROUS_HTML_PATTERNS) {
    if (check.pattern.test(htmlCode)) {
      findings.push({
        id: `html:${gameId}:${check.reason}`,
        targetType: 'html_build',
        targetId: gameId,
        targetTitle: gameTitle,
        ruleCode: 'SEC-01',
        severity: 'critical',
        message: check.reason,
        detectedAt: now,
      });
    }
  }

  return findings;
}

export function evaluateGameAgainstRules(
  game: Partial<Game> & { id?: string; title?: string; slug?: string },
  reports: GameReport[] = []
): RuleViolation[] {
  const now = new Date().toISOString();
  const id = game.id || game.slug || 'draft';
  const title = (game.title || 'Unbenanntes Spiel').trim();
  const slug = game.slug || '';
  const violations: RuleViolation[] = [];

  const push = (ruleCode: string, severity: RuleSeverity, message: string) => {
    violations.push({
      id: `game:${id}:${ruleCode}:${message.slice(0, 28)}`,
      targetType: 'game',
      targetId: id,
      targetTitle: title,
      targetSlug: slug,
      ruleCode,
      severity,
      message,
      detectedAt: now,
    });
  };

  // CNT-01: Titel & Beschreibung
  if (title.length < 3) {
    push('CNT-01', 'warning', 'Spieltitel ist kürzer als 3 Zeichen.');
  } else if (PLACEHOLDER_TITLES.includes(title.toLowerCase())) {
    push('CNT-01', 'warning', `Titel "${title}" sieht nach einem Test-/Platzhalter-Eintrag aus.`);
  }

  const combinedText = `${title} ${game.tagline || ''} ${game.description || ''} ${(game.tags || []).join(' ')}`;
  const blocked = findBlockedTerm(combinedText);
  if (blocked) {
    push('CNT-03', 'critical', `Unzulässiger oder beleidigender Begriff erkannt ("${blocked}").`);
  }

  if (game.is_published && (!game.description || game.description.trim().length < 12)) {
    push('CNT-01', 'info', 'Veröffentlichtes Spiel hat kaum oder gar keine Beschreibung (< 12 Zeichen).');
  }

  // CNT-02: Preis-Logik
  if (game.pricing_type === 'paid' && (!game.min_price || Number(game.min_price) <= 0)) {
    push('CNT-02', 'warning', 'Bezahltes Spiel (Paid) hat einen Preis von 0,00 €.');
  }

  // SEC-01 / SEC-02: URLs & Dateien
  const coverIssue = inspectUrl(game.cover_url, 'Cover-URL');
  if (coverIssue) push(coverIssue.ruleCode, coverIssue.severity, coverIssue.message);

  if (Array.isArray(game.files)) {
    if (game.is_published && game.files.length === 0) {
      push('CNT-01', 'warning', 'Veröffentlichtes Spiel besitzt keine Build-Datei oder Spiel-URL.');
    }
    for (const f of game.files) {
      const fileIssue = inspectUrl(f.file_url, `Datei "${f.display_name || f.platform}"`);
      if (fileIssue) push(fileIssue.ruleCode, fileIssue.severity, fileIssue.message);
    }
  }

  // SYS-01: Community-Reports
  const openReports = reports.filter(
    (r) => (r.game_id === id || (slug && r.game_slug === slug)) && r.status !== 'reviewed'
  );
  if (openReports.length >= 5) {
    push(
      'SYS-01',
      'critical',
      `${openReports.length} offene Community-Meldungen — automatische Sicherheitsprüfung erforderlich.`
    );
  } else if (openReports.length >= 3) {
    push('SYS-01', 'warning', `${openReports.length} offene Meldungen von Spielern eingegangen.`);
  }

  return violations;
}

export function evaluateReviewAgainstRules(review: GameReview): RuleViolation[] {
  const now = new Date().toISOString();
  const violations: RuleViolation[] = [];
  const text = `${review.author_name || ''} ${review.content || ''}`;

  const blocked = findBlockedTerm(text);
  if (blocked) {
    violations.push({
      id: `review:${review.id}:CNT-03`,
      targetType: 'review',
      targetId: review.id,
      targetTitle: `Review von ${review.author_name}`,
      ruleCode: 'CNT-03',
      severity: 'critical',
      message: `Review enthält unzulässigen Begriff ("${blocked}").`,
      detectedAt: now,
    });
  }

  const urlMatch = text.match(/https?:\/\/\S+/i);
  if (urlMatch) {
    const urlCheck = inspectUrl(urlMatch[0], 'Link im Kommentar');
    violations.push({
      id: `review:${review.id}:COM-01`,
      targetType: 'review',
      targetId: review.id,
      targetTitle: `Review von ${review.author_name}`,
      ruleCode: urlCheck?.ruleCode || 'COM-01',
      severity: urlCheck?.severity || 'warning',
      message: urlCheck?.message || `Externer Link im Review erkannt (${urlMatch[0].slice(0, 40)}).`,
      detectedAt: now,
    });
  }

  return violations;
}

export function evaluateProfileAgainstRules(profile: Partial<Profile> & { id: string }): RuleViolation[] {
  const now = new Date().toISOString();
  const violations: RuleViolation[] = [];
  const name = profile.username || profile.display_name || profile.id;
  const text = `${profile.username || ''} ${profile.display_name || ''} ${profile.bio || ''}`;

  const blocked = findBlockedTerm(text);
  if (blocked) {
    violations.push({
      id: `profile:${profile.id}:CNT-03`,
      targetType: 'profile',
      targetId: profile.id,
      targetTitle: `@${name}`,
      ruleCode: 'CNT-03',
      severity: 'critical',
      message: `Profil enthält unzulässigen Begriff ("${blocked}").`,
      detectedAt: now,
    });
  }

  const urls: [string | null | undefined, string][] = [
    [profile.website, 'Website'],
    [profile.twitter_url, 'Twitter/X-Link'],
    [profile.github_url, 'GitHub-Link'],
    [profile.discord_url, 'Discord-Link'],
  ];
  for (const [val, label] of urls) {
    const issue = inspectUrl(val, label);
    if (issue) {
      violations.push({
        id: `profile:${profile.id}:${issue.ruleCode}:${label}`,
        targetType: 'profile',
        targetId: profile.id,
        targetTitle: `@${name}`,
        ruleCode: issue.ruleCode,
        severity: issue.severity,
        message: issue.message,
        detectedAt: now,
      });
    }
  }

  return violations;
}

export function getAutoModConfig(): AutoModConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(AUTO_MOD_CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      enabled: parsed.enabled !== false,
      intervalSeconds: AUTO_CHECK_INTERVAL_SECONDS,
      autoEnforceCritical: Boolean(parsed.autoEnforceCritical),
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveAutoModConfig(patch: Partial<AutoModConfig>): AutoModConfig {
  const next = { ...getAutoModConfig(), ...patch, intervalSeconds: AUTO_CHECK_INTERVAL_SECONDS };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(AUTO_MOD_CONFIG_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('mich-auto-check-config-updated', { detail: next }));
    } catch {}
  }
  return next;
}

export async function fetchAutoModConfigFromSupabase(supabase: any): Promise<AutoModConfig> {
  const local = getAutoModConfig();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'auto_mod_config')
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const next = saveAutoModConfig({
        enabled: (data.value as any).enabled !== false,
        autoEnforceCritical: Boolean((data.value as any).autoEnforceCritical),
      });
      return next;
    }
  } catch {}
  return local;
}

export async function saveAutoModConfigToSupabase(
  supabase: any,
  patch: Partial<AutoModConfig>
): Promise<{ savedToSupabase: boolean; config: AutoModConfig }> {
  const next = saveAutoModConfig(patch);
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: 'auto_mod_config',
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return { savedToSupabase: !error, config: next };
  } catch {
    return { savedToSupabase: false, config: next };
  }
}

export function getIgnoredViolationIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(AUTO_MOD_IGNORED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ignoreViolationId(violationId: string) {
  if (typeof window === 'undefined') return;
  try {
    const existing = getIgnoredViolationIds();
    if (!existing.includes(violationId)) {
      localStorage.setItem(AUTO_MOD_IGNORED_KEY, JSON.stringify([...existing, violationId].slice(-200)));
      window.dispatchEvent(new CustomEvent('mich-auto-check-updated'));
    }
  } catch {}
}

export async function syncIgnoredViolationsFromSupabase(supabase: any): Promise<string[]> {
  const local = getIgnoredViolationIds();
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'auto_mod_ignored')
      .maybeSingle();
    if (!error && Array.isArray(data?.value)) {
      const ids = data.value.filter((x: any) => typeof x === 'string');
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTO_MOD_IGNORED_KEY, JSON.stringify(ids));
      }
      return ids;
    }
  } catch {}
  return local;
}

export async function saveIgnoredViolationsToSupabase(
  supabase: any,
  ids: string[]
): Promise<boolean> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(AUTO_MOD_IGNORED_KEY, JSON.stringify(ids.slice(-200)));
      window.dispatchEvent(new CustomEvent('mich-auto-check-updated'));
    } catch {}
  }
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: 'auto_mod_ignored',
        value: ids.slice(-200),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export function clearIgnoredViolations() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(AUTO_MOD_IGNORED_KEY);
    window.dispatchEvent(new CustomEvent('mich-auto-check-updated'));
  } catch {}
}

export async function fetchAllGameReports(supabase: any): Promise<GameReport[]> {
  const local = getLocalGameReports();
  try {
    const { data, error } = await supabase
      .from('game_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error && Array.isArray(data)) {
      const seen = new Set(data.map((r: any) => r.id));
      return [...(data as GameReport[]), ...local.filter((l) => !seen.has(l.id))];
    }
  } catch {}
  return local;
}

export async function markGameReportReviewed(supabase: any, reportId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('game_reports')
      .update({ status: 'reviewed' })
      .eq('id', reportId);
    return !error;
  } catch {
    return false;
  }
}

export function getLastAutoModReport(): AutoModScanSummary | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTO_MOD_REPORT_KEY);
    return raw ? (JSON.parse(raw) as AutoModScanSummary) : null;
  } catch {
    return null;
  }
}

export function getAutoModHistory(): AutoModHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(AUTO_MOD_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function hasAcceptedPlatformRules(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(localStorage.getItem(RULES_ACCEPTED_KEY));
  } catch {
    return false;
  }
}

export function acceptPlatformRules(): string {
  const iso = new Date().toISOString();
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(RULES_ACCEPTED_KEY, iso);
      window.dispatchEvent(new CustomEvent('mich-rules-accepted'));
    } catch {}
  }
  return iso;
}

function collectAllLocalReviews(): GameReview[] {
  if (typeof window === 'undefined') return [];
  const all: GameReview[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('mich_game_reviews_v1_')) {
        const raw = localStorage.getItem(k);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) all.push(...parsed);
      }
    }
  } catch {}
  return all;
}

export async function runAutoModerationScan(
  supabase: any,
  options: { allowAutoEnforce?: boolean } = {}
): Promise<AutoModScanSummary> {
  const startedAt = Date.now();
  const cfg = getAutoModConfig();
  const ignored = new Set(getIgnoredViolationIds());
  const localReports = getLocalGameReports();
  let remoteReports: GameReport[] = [];
  let games: Game[] = [];
  let profiles: Profile[] = [];
  let reviews: GameReview[] = collectAllLocalReviews();

  try {
    const [gamesRes, profilesRes, reportsRes, reviewsRes] = await Promise.allSettled([
      supabase
        .from('games')
        .select('*, files:game_files(*)')
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('profiles')
        .select('id, username, display_name, bio, website, twitter_url, github_url, discord_url')
        .limit(100),
      supabase.from('game_reports').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('game_reviews').select('*').order('created_at', { ascending: false }).limit(100),
    ]);

    if (gamesRes.status === 'fulfilled' && Array.isArray(gamesRes.value?.data)) {
      games = gamesRes.value.data as Game[];
    }
    if (profilesRes.status === 'fulfilled' && Array.isArray(profilesRes.value?.data)) {
      profiles = profilesRes.value.data as Profile[];
    }
    if (reportsRes.status === 'fulfilled' && Array.isArray(reportsRes.value?.data)) {
      remoteReports = reportsRes.value.data as GameReport[];
    }
    if (reviewsRes.status === 'fulfilled' && Array.isArray(reviewsRes.value?.data)) {
      const seen = new Set(reviews.map((r) => r.id));
      for (const r of reviewsRes.value.data as GameReview[]) {
        if (!seen.has(r.id)) reviews.push(r);
      }
    }
  } catch {}

  const allReports = [...remoteReports, ...localReports];
  const rawViolations: RuleViolation[] = [];

  for (const g of games) {
    if (g.is_banned) continue;
    rawViolations.push(...evaluateGameAgainstRules(g, allReports));
  }
  for (const p of profiles) {
    rawViolations.push(...evaluateProfileAgainstRules(p));
  }
  for (const r of reviews) {
    rawViolations.push(...evaluateReviewAgainstRules(r));
  }

  const violations = rawViolations.filter((v) => !ignored.has(v.id));
  const autoActionsTaken: string[] = [];

  // Optional auto-enforcement for critical game violations (only when explicitly allowed e.g. Admin mode)
  if (options.allowAutoEnforce && cfg.autoEnforceCritical) {
    const criticalByGame = new Map<string, RuleViolation[]>();
    for (const v of violations) {
      if (v.targetType === 'game' && v.severity === 'critical') {
        const list = criticalByGame.get(v.targetId) || [];
        list.push(v);
        criticalByGame.set(v.targetId, list);
      }
    }
    for (const [gameId, list] of criticalByGame.entries()) {
      const targetGame = games.find((g) => g.id === gameId);
      if (!targetGame || targetGame.warning_message || targetGame.is_banned) continue;
      const reasonText = `[Auto-Check ${list[0].ruleCode}] ${list[0].message}`;
      try {
        const { error } = await supabase
          .from('games')
          .update({ warning_message: reasonText })
          .eq('id', gameId);
        if (!error) {
          autoActionsTaken.push(`Verwarnung für "${targetGame.title}" gesetzt (${list[0].ruleCode})`);
        }
      } catch {}
    }
  }

  const summary: AutoModScanSummary = {
    scannedAt: new Date().toISOString(),
    durationMs: Math.max(1, Date.now() - startedAt),
    gamesChecked: games.length,
    profilesChecked: profiles.length,
    reviewsChecked: reviews.length,
    reportsChecked: allReports.length,
    violations,
    criticalCount: violations.filter((v) => v.severity === 'critical').length,
    warningCount: violations.filter((v) => v.severity === 'warning').length,
    infoCount: violations.filter((v) => v.severity === 'info').length,
    autoActionsTaken,
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(AUTO_MOD_REPORT_KEY, JSON.stringify(summary));
      const hist = getAutoModHistory();
      const entry: AutoModHistoryEntry = {
        scannedAt: summary.scannedAt,
        gamesChecked: summary.gamesChecked,
        violationsCount: summary.violations.length,
        criticalCount: summary.criticalCount,
        autoActionsCount: summary.autoActionsTaken.length,
      };
      localStorage.setItem(AUTO_MOD_HISTORY_KEY, JSON.stringify([entry, ...hist].slice(0, 20)));
      window.dispatchEvent(new CustomEvent('mich-auto-check-updated', { detail: summary }));
    } catch {}
  }

  return summary;
}
