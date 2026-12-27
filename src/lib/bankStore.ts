'use client';

import { addCoins, playCoinSound, spendCoins } from '@/lib/coinsStore';
import { isPremiumUser } from '@/lib/premiumStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';

export type BankTxType = 'deposit' | 'withdraw' | 'interest';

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

export const BANK_BASE_WEEKLY_RATE = 0.03; // 3% pro Woche
export const BANK_PRO_WEEKLY_RATE = 0.05; // 5% pro Woche mit PRO
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'mich_coins_bank_v1';

export function getWeeklyInterestRate(): number {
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
  const rate = getWeeklyInterestRate();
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
