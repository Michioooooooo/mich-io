export interface GiftPayload {
  v: 1;
  giftType: 'game' | 'pro';
  gameId?: string;
  gameSlug?: string;
  gameTitle?: string;
  sessionId: string;
}

const REDEEMED_KEY = 'mich_redeemed_gifts_v1';

export function encodeGiftCode(payload: Omit<GiftPayload, 'v'>): string {
  const full: GiftPayload = { v: 1, ...payload };
  const json = JSON.stringify(full);
  const b64 =
    typeof window !== 'undefined'
      ? window.btoa(unescape(encodeURIComponent(json)))
      : Buffer.from(json, 'utf8').toString('base64');
  return 'MICHGIFT-' + b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeGiftCode(code: string): GiftPayload | null {
  try {
    const clean = code.trim();
    if (!clean.startsWith('MICHGIFT-')) return null;
    let b64 = clean.slice('MICHGIFT-'.length).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const json =
      typeof window !== 'undefined'
        ? decodeURIComponent(escape(window.atob(b64)))
        : Buffer.from(b64, 'base64').toString('utf8');
    const parsed = JSON.parse(json) as GiftPayload;
    if (parsed.v !== 1 || !parsed.sessionId || !parsed.giftType) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isGiftRedeemed(sessionId: string): boolean {
  if (typeof window === 'undefined' || !sessionId) return false;
  try {
    const raw = localStorage.getItem(REDEEMED_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    return list.includes(sessionId);
  } catch {
    return false;
  }
}

export function markGiftRedeemed(sessionId: string): void {
  if (typeof window === 'undefined' || !sessionId) return;
  try {
    const raw = localStorage.getItem(REDEEMED_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(sessionId)) {
      localStorage.setItem(REDEEMED_KEY, JSON.stringify([...list, sessionId]));
    }
  } catch {}
}
