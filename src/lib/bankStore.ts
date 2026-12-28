'use client';

import { addCoins, playCoinSound, spendCoins } from '@/lib/coinsStore';
import { isPremiumUser } from '@/lib/premiumStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import {
  SILVESTER_BANK_WEEKLY_RATE,
  isSilvesterShopActive,
} from '@/lib/silvesterEventStore';
import { isOfficialMichTeam } from '@/lib/officialAccounts';

export type BankTxType = 'deposit' | 'withdraw' | 'interest' | 'transfer_out' | 'transfer_in';

export interface BankTx {
  id: string;
  type: BankTxType;
  amount: number;
  balanceAfter: number;
  createdAt: string;
  note: string;
}

export interface BankState {
  vaultBalance: number;
  lastInterestAt: string;
  totalInterestEarned: number;
  transactions: BankTx[];
}

export const BANK_BASE_WEEKLY_RATE = 0.03; // 3% pro Woche (Standard)
export const BANK_PRO_WEEKLY_RATE = 0.05; // 5% pro Woche mit PRO (Standard)
export const BANK_FLASH_WEEKLY_RATE = 3.0; // 300% pro Woche (60-Minuten-Flash!)
export const BANK_FLASH_START_ISO = '2026-12-27T19:04:00+01:00';
export const BANK_FLASH_END_ISO = '2026-12-27T20:04:00+01:00';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'mich_coins_bank_v1';

export function isBankFlashPromoActive(nowMs: number = Date.now()): boolean {
  const start = new Date(BANK_FLASH_START_ISO).getTime();
  const end = new Date(BANK_FLASH_END_ISO).getTime();
  return nowMs >= start && nowMs <= end;
}

export type BankVipTierId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'black';

export interface BankVipTier {
  id: BankVipTierId;
  name: string;
  minVault: number;
  bonusLabel: string;
  cardGradient: string;
  borderClass: string;
  accentColor: string;
  chipColor: string;
}

export const BANK_VIP_TIERS: BankVipTier[] = [
  {
    id: 'bronze',
    name: 'Bronze Card',
    minVault: 0,
    bonusLabel: 'Basis-Tresor',
    cardGradient: 'linear-gradient(135deg, #432818 0%, #7f4f24 48%, #2b1a10 100%)',
    borderClass: 'border-[#b08968]/70',
    accentColor: '#ddb892',
    chipColor: '#ddb892',
  },
  {
    id: 'silver',
    name: 'Silber Card',
    minVault: 5000,
    bonusLabel: 'VIP-Stufe II',
    cardGradient: 'linear-gradient(135deg, #2b3440 0%, #64748b 50%, #1e293b 100%)',
    borderClass: 'border-slate-300/70',
    accentColor: '#e2e8f0',
    chipColor: '#cbd5e1',
  },
  {
    id: 'gold',
    name: 'Gold Card',
    minVault: 25000,
    bonusLabel: 'VIP-Stufe III',
    cardGradient: 'linear-gradient(135deg, #5c3d08 0%, #d4af37 52%, #3d2805 100%)',
    borderClass: 'border-amber-300/80',
    accentColor: '#fde68a',
    chipColor: '#fbbf24',
  },
  {
    id: 'platinum',
    name: 'Platin Card',
    minVault: 75000,
    bonusLabel: 'VIP-Stufe IV',
    cardGradient: 'linear-gradient(135deg, #0f293a 0%, #3b7da6 45%, #16202d 100%)',
    borderClass: 'border-[#66c0f4]/80',
    accentColor: '#bae6fd',
    chipColor: '#66c0f4',
  },
  {
    id: 'black',
    name: 'Black Card',
    minVault: 200000,
    bonusLabel: 'Obsidian Elite',
    cardGradient: 'linear-gradient(135deg, #050507 0%, #1c1f26 50%, #090b10 100%)',
    borderClass: 'border-[#beee11]/70',
    accentColor: '#beee11',
    chipColor: '#fbbf24',
  },
];

export function getBankVipTier(vaultBalance: number): {
  current: BankVipTier;
  next: BankVipTier | null;
  progressPct: number;
  remaining: number;
} {
  let idx = 0;
  for (let i = 0; i < BANK_VIP_TIERS.length; i++) {
    if (vaultBalance >= BANK_VIP_TIERS[i].minVault) idx = i;
  }
  const current = BANK_VIP_TIERS[idx];
  const next = BANK_VIP_TIERS[idx + 1] || null;
  if (!next) {
    return { current, next: null, progressPct: 100, remaining: 0 };
  }
  const span = Math.max(1, next.minVault - current.minVault);
  const done = Math.max(0, vaultBalance - current.minVault);
  return {
    current,
    next,
    progressPct: Math.min(100, Math.round((done / span) * 100)),
    remaining: Math.max(0, next.minVault - vaultBalance),
  };
}

export function getWeeklyInterestRate(nowMs: number = Date.now()): number {
  if (isSilvesterShopActive(nowMs)) return SILVESTER_BANK_WEEKLY_RATE;
  if (isBankFlashPromoActive(nowMs)) return BANK_FLASH_WEEKLY_RATE;
  return isPremiumUser() ? BANK_PRO_WEEKLY_RATE : BANK_BASE_WEEKLY_RATE;
}

export function getBankState(): BankState {
  const fallback: BankState = {
    vaultBalance: 0,
    lastInterestAt: new Date().toISOString(),
    totalInterestEarned: 0,
    transactions: [],
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<BankState>;
    return {
      vaultBalance: Math.max(0, Math.floor(Number(p.vaultBalance) || 0)),
      lastInterestAt:
        typeof p.lastInterestAt === 'string' && p.lastInterestAt
          ? p.lastInterestAt
          : fallback.lastInterestAt,
      totalInterestEarned: Math.max(0, Math.floor(Number(p.totalInterestEarned) || 0)),
      transactions: Array.isArray(p.transactions) ? p.transactions.slice(0, 40) : [],
    };
  } catch {
    return fallback;
  }
}

function saveBankState(state: BankState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('mich-bank-updated'));
    syncStateToSupabaseAccount().catch(() => {});
  } catch {}
}

export function calculateAccruedInterest(
  state: BankState,
  nowMs: number = Date.now()
): { exact: number; claimable: number; rate: number; elapsedMs: number } {
  const rate = getWeeklyInterestRate(nowMs);
  if (state.vaultBalance <= 0) {
    return { exact: 0, claimable: 0, rate, elapsedMs: 0 };
  }
  const lastMs = new Date(state.lastInterestAt).getTime();
  const elapsedMs = Math.max(0, nowMs - (Number.isFinite(lastMs) ? lastMs : nowMs));
  const exact = state.vaultBalance * rate * (elapsedMs / WEEK_MS);
  return {
    exact,
    claimable: Math.floor(exact),
    rate,
    elapsedMs,
  };
}

export function depositToBank(amountInput: number): { ok: boolean; error?: string; state: BankState } {
  const amount = Math.floor(Number(amountInput));
  const state = getBankState();
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Bitte einen gültigen Betrag eingeben.', state };
  }
  const ok = spendCoins(amount);
  if (!ok) {
    return { ok: false, error: 'Nicht genug MichCoins im Wallet.', state };
  }
  playCoinSound();
  const nextBalance = state.vaultBalance + amount;
  const nowIso = new Date().toISOString();
  const next: BankState = {
    vaultBalance: nextBalance,
    // Start interest clock fresh only if vault was empty before
    lastInterestAt: state.vaultBalance === 0 ? nowIso : state.lastInterestAt,
    totalInterestEarned: state.totalInterestEarned,
    transactions: [
      {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'deposit',
        amount,
        balanceAfter: nextBalance,
        createdAt: nowIso,
        note: 'Einzahlung in den Tresor',
      },
      ...state.transactions,
    ].slice(0, 40),
  };
  saveBankState(next);
  return { ok: true, state: next };
}

export function withdrawFromBank(amountInput: number): { ok: boolean; error?: string; state: BankState } {
  const amount = Math.floor(Number(amountInput));
  const state = getBankState();
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Bitte einen gültigen Betrag eingeben.', state };
  }
  if (amount > state.vaultBalance) {
    return { ok: false, error: 'So viele MichCoins liegen nicht im Tresor.', state };
  }
  addCoins(amount);
  playCoinSound();
  const nextBalance = state.vaultBalance - amount;
  const nowIso = new Date().toISOString();
  const next: BankState = {
    vaultBalance: nextBalance,
    lastInterestAt: nextBalance === 0 ? nowIso : state.lastInterestAt,
    totalInterestEarned: state.totalInterestEarned,
    transactions: [
      {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'withdraw',
        amount,
        balanceAfter: nextBalance,
        createdAt: nowIso,
        note: 'Auszahlung ins Wallet',
      },
      ...state.transactions,
    ].slice(0, 40),
  };
  saveBankState(next);
  return { ok: true, state: next };
}

export function claimBankInterest(): { ok: boolean; earned: number; error?: string; state: BankState } {
  const state = getBankState();
  const { claimable, rate } = calculateAccruedInterest(state);
  if (claimable < 1) {
    return {
      ok: false,
      earned: 0,
      error: 'Es ist noch kein ganzer MichCoin Zinsen angefallen.',
      state,
    };
  }
  playCoinSound();
  const nextBalance = state.vaultBalance + claimable;
  const nowIso = new Date().toISOString();
  const pct = Math.round(rate * 100);
  const next: BankState = {
    vaultBalance: nextBalance,
    lastInterestAt: nowIso,
    totalInterestEarned: state.totalInterestEarned + claimable,
    transactions: [
      {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'interest',
        amount: claimable,
        balanceAfter: nextBalance,
        createdAt: nowIso,
        note: `Zinsgutschrift (+${pct} % / Woche)`,
      },
      ...state.transactions,
    ].slice(0, 40),
  };
  saveBankState(next);
  return { ok: true, earned: claimable, state: next };
}

export interface PublicBankCardRecord {
  profileId: string;
  username: string;
  tierId: BankVipTierId;
  tierName: string;
  vaultBalance: number;
  updatedAt: string;
}

const PUBLIC_CARDS_SETTINGS_KEY = 'bank_public_cards_v1';

export async function fetchAllPublicBankCards(
  supabase: any
): Promise<PublicBankCardRecord[]> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', PUBLIC_CARDS_SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      const map = data.value as Record<string, PublicBankCardRecord>;
      return Object.values(map)
        .filter((r) => r && r.profileId && r.username)
        .sort((a, b) => (b.vaultBalance || 0) - (a.vaultBalance || 0));
    }
  } catch {}
  return [];
}

export async function fetchPublicBankCardByProfile(
  supabase: any,
  profileId: string
): Promise<PublicBankCardRecord | null> {
  if (!profileId) return null;
  const all = await fetchAllPublicBankCards(supabase);
  return all.find((r) => r.profileId === profileId) || null;
}

export async function syncPublicBankCard(
  supabase: any,
  profileId: string,
  username: string,
  vaultBalance: number
): Promise<PublicBankCardRecord | null> {
  if (!profileId || !username) return null;
  const { current } = getBankVipTier(vaultBalance);
  const record: PublicBankCardRecord = {
    profileId,
    username,
    tierId: current.id,
    tierName: current.name,
    vaultBalance: Math.max(0, Math.floor(vaultBalance)),
    updatedAt: new Date().toISOString(),
  };
  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', PUBLIC_CARDS_SETTINGS_KEY)
      .maybeSingle();
    const map: Record<string, PublicBankCardRecord> =
      data?.value && typeof data.value === 'object'
        ? { ...(data.value as Record<string, PublicBankCardRecord>) }
        : {};
    map[profileId] = record;
    await supabase.from('platform_settings').upsert(
      {
        key: PUBLIC_CARDS_SETTINGS_KEY,
        value: map,
        updated_at: record.updatedAt,
      },
      { onConflict: 'key' }
    );
  } catch {}
  return record;
}

export interface BankTransferRecord {
  id: string;
  fromUsername: string;
  fromProfileId?: string;
  toUsername: string;
  amount: number;
  note: string;
  createdAt: string;
  claimed: boolean;
}

const TRANSFERS_SETTINGS_KEY = 'bank_transfers_v1';

async function fetchAllTransfers(supabase: any): Promise<BankTransferRecord[]> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', TRANSFERS_SETTINGS_KEY)
      .maybeSingle();
    if (!error && Array.isArray(data?.value)) {
      return data.value as BankTransferRecord[];
    }
  } catch {}
  return [];
}

async function saveAllTransfers(supabase: any, list: BankTransferRecord[]): Promise<boolean> {
  try {
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: TRANSFERS_SETTINGS_KEY,
        value: list.slice(0, 200),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function sendInstantTransfer(
  supabase: any,
  input: {
    fromUsername: string;
    fromProfileId?: string;
    toUsername: string;
    amount: number;
    note?: string;
  }
): Promise<{ ok: boolean; error?: string; state: BankState; transfer?: BankTransferRecord }> {
  const state = getBankState();
  const cleanTo = input.toUsername.replace(/^@+/, '').trim();
  const cleanFrom = input.fromUsername.replace(/^@+/, '').trim() || 'mich.io User';
  const amount = Math.floor(Number(input.amount));

  if (!cleanTo) {
    return { ok: false, error: 'Bitte einen Empfänger (@Username) angeben.', state };
  }
  if (isOfficialMichTeam(cleanTo)) {
    return {
      ok: false,
      error: 'An den offiziellen mich.io Team Account können keine Coins überwiesen werden.',
      state,
    };
  }
  if (cleanTo.toLowerCase() === cleanFrom.toLowerCase()) {
    return { ok: false, error: 'Du kannst dir nicht selbst überweisen.', state };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Bitte einen gültigen Betrag eingeben.', state };
  }
  const ok = spendCoins(amount);
  if (!ok) {
    return { ok: false, error: 'Nicht genug MichCoins im Wallet.', state };
  }

  playCoinSound();
  const nowIso = new Date().toISOString();
  const note = (input.note || '').trim().slice(0, 80);
  const transfer: BankTransferRecord = {
    id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    fromUsername: cleanFrom,
    fromProfileId: input.fromProfileId,
    toUsername: cleanTo,
    amount,
    note,
    createdAt: nowIso,
    claimed: false,
  };

  const nextState: BankState = {
    ...state,
    transactions: [
      {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'transfer_out',
        amount,
        balanceAfter: state.vaultBalance,
        createdAt: nowIso,
        note: `Überweisung an @${cleanTo}${note ? ` — „${note}“` : ''}`,
      },
      ...state.transactions,
    ].slice(0, 40),
  };
  saveBankState(nextState);

  const list = await fetchAllTransfers(supabase);
  await saveAllTransfers(supabase, [transfer, ...list]);

  return { ok: true, state: nextState, transfer };
}

export async function claimIncomingTransfers(
  supabase: any,
  myUsername: string
): Promise<{ claimedCount: number; totalCoins: number; items: BankTransferRecord[]; state: BankState }> {
  const state = getBankState();
  const me = myUsername.replace(/^@+/, '').trim().toLowerCase();
  if (!me) return { claimedCount: 0, totalCoins: 0, items: [], state };

  const list = await fetchAllTransfers(supabase);
  const incoming = list.filter(
    (t) => !t.claimed && t.toUsername.toLowerCase() === me && t.amount > 0
  );
  if (incoming.length === 0) {
    return { claimedCount: 0, totalCoins: 0, items: [], state };
  }

  const incomingIds = new Set(incoming.map((t) => t.id));
  const updatedList = list.map((t) => (incomingIds.has(t.id) ? { ...t, claimed: true } : t));
  await saveAllTransfers(supabase, updatedList);

  const totalCoins = incoming.reduce((sum, t) => sum + t.amount, 0);
  addCoins(totalCoins);
  playCoinSound();

  const nowIso = new Date().toISOString();
  const newTxs: BankTx[] = incoming.map((t) => ({
    id: `tx_in_${t.id}`,
    type: 'transfer_in',
    amount: t.amount,
    balanceAfter: state.vaultBalance,
    createdAt: nowIso,
    note: `Überweisung von @${t.fromUsername}${t.note ? ` — „${t.note}“` : ''}`,
  }));

  const nextState: BankState = {
    ...state,
    transactions: [...newTxs, ...state.transactions].slice(0, 40),
  };
  saveBankState(nextState);

  return { claimedCount: incoming.length, totalCoins, items: incoming, state: nextState };
}
